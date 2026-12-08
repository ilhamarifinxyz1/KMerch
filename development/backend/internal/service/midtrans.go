package service

import (
	"bytes"
	"context"
	"crypto/sha512"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"github.com/ilhamarifinxyz1/kmerch-backend/internal/config"
	"github.com/ilhamarifinxyz1/kmerch-backend/internal/model"
)

type MidtransService struct {
	mode         string // "midtrans" | "mock"
	isProduction bool
	serverKey    string
	signatureKey string
	httpClient   *http.Client
}

type SnapResult struct {
	Token       string
	RedirectURL string
	Mode        string
}

func NewMidtransService(cfg *config.Config) *MidtransService {
	mode := strings.ToLower(strings.TrimSpace(cfg.PaymentMode))
	if mode != "mock" {
		mode = "midtrans"
	}
	sigKey := strings.TrimSpace(cfg.MidtransSignatureKey)
	if sigKey == "" {
		sigKey = cfg.MidtransServerKey
	}
	return &MidtransService{
		mode:         mode,
		isProduction: cfg.MidtransIsProduction,
		serverKey:    cfg.MidtransServerKey,
		signatureKey: sigKey,
		httpClient:   &http.Client{Timeout: 15 * time.Second},
	}
}

func (s *MidtransService) Mode() string {
	return s.mode
}

func (s *MidtransService) CreateSnapTransaction(ctx context.Context, order *model.Order) (*SnapResult, error) {
	if s.mode == "mock" {
		return &SnapResult{
			Token:       "MOCK-SNAP-" + order.OrderCode,
			RedirectURL: "",
			Mode:        "mock",
		}, nil
	}

	if strings.TrimSpace(s.serverKey) == "" || strings.Contains(s.serverKey, "xxxx") {
		return nil, errors.New("MIDTRANS_SERVER_KEY belum dikonfigurasi di .env (atau ubah PAYMENT_MODE=mock untuk simulasi lokal)")
	}

	endpoint := "https://app.sandbox.midtrans.com/snap/v1/transactions"
	if s.isProduction {
		endpoint = "https://app.midtrans.com/snap/v1/transactions"
	}

	items := make([]map[string]any, 0, len(order.Items))
	for _, it := range order.Items {
		name := fmt.Sprintf("%s (%s)", it.CatNameSnapshot, it.CatBreedSnapshot)
		if len(name) > 50 {
			name = name[:50]
		}
		items = append(items, map[string]any{
			"id":       it.CatID,
			"price":    it.PriceIDRSnapshot,
			"quantity": 1,
			"name":     name,
		})
	}

	customerDetails := map[string]any{
		"first_name": order.CustomerName,
		"phone":      order.CustomerWhatsApp,
	}
	if order.CustomerEmail != "" {
		customerDetails["email"] = order.CustomerEmail
	}

	payload := map[string]any{
		"transaction_details": map[string]any{
			"order_id":     order.OrderCode,
			"gross_amount": order.TotalAmountIDR,
		},
		"item_details":     items,
		"customer_details": customerDetails,
		"expiry": map[string]any{
			"unit":     "minutes",
			"duration": 30,
		},
	}

	bodyBytes, err := json.Marshal(payload)
	if err != nil {
		return nil, err
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, bytes.NewReader(bodyBytes))
	if err != nil {
		return nil, err
	}
	auth := base64.StdEncoding.EncodeToString([]byte(s.serverKey + ":"))
	req.Header.Set("Authorization", "Basic "+auth)
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Accept", "application/json")

	resp, err := s.httpClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("gagal menghubungi Midtrans: %w", err)
	}
	defer resp.Body.Close()

	respBytes, _ := io.ReadAll(resp.Body)
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return nil, fmt.Errorf("midtrans error (%d): %s", resp.StatusCode, string(respBytes))
	}

	var parsed struct {
		Token       string `json:"token"`
		RedirectURL string `json:"redirect_url"`
	}
	if err := json.Unmarshal(respBytes, &parsed); err != nil {
		return nil, err
	}
	if parsed.Token == "" {
		return nil, errors.New("midtrans tidak mengembalikan snap token")
	}

	return &SnapResult{
		Token:       parsed.Token,
		RedirectURL: parsed.RedirectURL,
		Mode:        "midtrans",
	}, nil
}

// VerifySignature validates Midtrans SHA-512 webhook signature_key.
func (s *MidtransService) VerifySignature(n model.MidtransNotification) bool {
	if s.signatureKey == "" {
		return false
	}
	raw := n.OrderID + n.StatusCode + n.GrossAmount + s.signatureKey
	sum := sha512.Sum512([]byte(raw))
	expected := hex.EncodeToString(sum[:])
	return strings.EqualFold(expected, strings.TrimSpace(n.SignatureKey))
}

// GetTransactionStatus queries Midtrans Status API directly (server-to-server) so
// status stays in sync even on localhost without a webhook tunnel or if a webhook is delayed.
func (s *MidtransService) GetTransactionStatus(ctx context.Context, orderCode string) (*model.MidtransNotification, error) {
	if s.mode != "midtrans" || strings.TrimSpace(s.serverKey) == "" {
		return nil, errors.New("midtrans status API unavailable")
	}

	baseURL := "https://api.sandbox.midtrans.com/v2"
	if s.isProduction {
		baseURL = "https://api.midtrans.com/v2"
	}
	endpoint := fmt.Sprintf("%s/%s/status", baseURL, orderCode)

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint, nil)
	if err != nil {
		return nil, err
	}
	auth := base64.StdEncoding.EncodeToString([]byte(s.serverKey + ":"))
	req.Header.Set("Authorization", "Basic "+auth)
	req.Header.Set("Accept", "application/json")

	resp, err := s.httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("midtrans status api returned %d", resp.StatusCode)
	}

	var status model.MidtransNotification
	if err := json.NewDecoder(resp.Body).Decode(&status); err != nil {
		return nil, err
	}
	return &status, nil
}
