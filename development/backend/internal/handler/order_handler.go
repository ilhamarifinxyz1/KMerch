package handler

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"

	"github.com/ilhamarifinxyz1/kmerch-backend/internal/model"
	"github.com/ilhamarifinxyz1/kmerch-backend/internal/repository"
	"github.com/ilhamarifinxyz1/kmerch-backend/internal/service"
)

type OrderHandler struct {
	repo     *repository.OrderRepository
	midtrans *service.MidtransService
}

func NewOrderHandler(repo *repository.OrderRepository, midtrans *service.MidtransService) *OrderHandler {
	return &OrderHandler{repo: repo, midtrans: midtrans}
}

func wibLocation() *time.Location {
	loc, err := time.LoadLocation("Asia/Jakarta")
	if err != nil {
		return time.FixedZone("WIB", 7*3600)
	}
	return loc
}

func validatePickupSchedule(pickupDateStr, pickupTime string) error {
	loc := wibLocation()
	nowWIB := time.Now().In(loc)
	today := time.Date(nowWIB.Year(), nowWIB.Month(), nowWIB.Day(), 0, 0, 0, 0, loc)
	maxDate := today.AddDate(0, 0, 7)

	parsedDate, err := time.ParseInLocation("2006-01-02", strings.TrimSpace(pickupDateStr), loc)
	if err != nil {
		return errors.New("format tanggal pengambilan tidak valid (YYYY-MM-DD)")
	}
	if parsedDate.Before(today) || parsedDate.After(maxDate) {
		return errors.New("tanggal pengambilan harus antara hari ini hingga 7 hari ke depan")
	}

	validTimes := model.DefaultPickupTimes()
	matched := false
	for _, t := range validTimes {
		if t == pickupTime {
			matched = true
			break
		}
	}
	if !matched {
		return errors.New("jam pengambilan harus dipilih dari jam operasional 09:00 WIB hingga 18:00 WIB")
	}

	// If pickup date is today, enforce at least 1-hour buffer from current WIB time
	if parsedDate.Equal(today) {
		hourPart := strings.Split(pickupTime, ":")[0]
		hourInt, err := strconv.Atoi(hourPart)
		if err != nil {
			return errors.New("format jam pengambilan tidak valid")
		}
		pickupDT := time.Date(nowWIB.Year(), nowWIB.Month(), nowWIB.Day(), hourInt, 0, 0, 0, loc)
		if pickupDT.Before(nowWIB.Add(1 * time.Hour)) {
			return errors.New("untuk pengambilan hari ini, pilih jam minimal 1 jam dari sekarang atau pilih besok")
		}
	}
	return nil
}

func (h *OrderHandler) CreateOrder(w http.ResponseWriter, r *http.Request) {
	if h.repo == nil {
		WriteError(w, http.StatusServiceUnavailable, "DB_NOT_CONFIGURED", "Database belum dikonfigurasi.")
		return
	}

	var req model.CreateOrderRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		WriteError(w, http.StatusBadRequest, "INVALID_JSON", "Format request tidak valid.")
		return
	}

	if len(req.CatIDs) == 0 {
		WriteError(w, http.StatusBadRequest, "EMPTY_CART", "Pilih minimal 1 kucing sebelum checkout.")
		return
	}
	if strings.TrimSpace(req.CustomerName) == "" {
		WriteError(w, http.StatusBadRequest, "INVALID_NAME", "Nama lengkap wajib diisi.")
		return
	}
	if strings.TrimSpace(req.CustomerWhatsApp) == "" {
		WriteError(w, http.StatusBadRequest, "INVALID_WHATSAPP", "Nomor WhatsApp aktif wajib diisi.")
		return
	}
	if err := validatePickupSchedule(req.PickupDate, req.PickupTime); err != nil {
		WriteError(w, http.StatusBadRequest, "INVALID_PICKUP_SCHEDULE", err.Error())
		return
	}

	order, err := h.repo.CreateOrderWithLock(r.Context(), req)
	if err != nil {
		var unavail *repository.CatUnavailableError
		if errors.As(err, &unavail) {
			WriteError(w, http.StatusConflict, "CAT_NOT_AVAILABLE", unavail.Error())
			return
		}
		if errors.Is(err, repository.ErrNotFound) {
			WriteError(w, http.StatusNotFound, "CAT_NOT_FOUND", "Salah satu kucing di keranjang tidak ditemukan.")
			return
		}
		WriteError(w, http.StatusInternalServerError, "ORDER_CREATE_FAILED", "Gagal membuat pesanan.")
		return
	}

	snap, err := h.midtrans.CreateSnapTransaction(r.Context(), order)
	if err != nil {
		// Compensating rollback: release cat locks if Midtrans failed
		_ = h.repo.CancelOrderAndReleaseCats(r.Context(), order.ID)
		WriteError(w, http.StatusBadGateway, "PAYMENT_GATEWAY_ERROR", err.Error())
		return
	}

	if err := h.repo.SaveSnapDetails(r.Context(), order.ID, snap.Token, snap.RedirectURL); err != nil {
		WriteError(w, http.StatusInternalServerError, "SAVE_SNAP_FAILED", "Gagal menyimpan token pembayaran.")
		return
	}

	order.PaymentMode = snap.Mode
	order.MidtransSnapToken = snap.Token
	order.MidtransRedirectURL = snap.RedirectURL

	WriteJSON(w, http.StatusCreated, order)
}

func (h *OrderHandler) GetOrderByCode(w http.ResponseWriter, r *http.Request) {
	if h.repo == nil {
		WriteError(w, http.StatusServiceUnavailable, "DB_NOT_CONFIGURED", "Database belum dikonfigurasi.")
		return
	}

	orderCode := chi.URLParam(r, "orderCode")
	order, err := h.repo.GetByOrderCode(r.Context(), orderCode, h.midtrans.Mode())
	if errors.Is(err, repository.ErrNotFound) {
		WriteError(w, http.StatusNotFound, "ORDER_NOT_FOUND", "Kode pesanan tidak ditemukan. Periksa kembali kode pesananmu.")
		return
	}
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "DB_ERROR", "Gagal mengambil detail pesanan.")
		return
	}

	// Auto-sync with Midtrans Status API (server-to-server) if still PENDING_PAYMENT
	if order.Status == "PENDING_PAYMENT" && h.midtrans.Mode() == "midtrans" {
		if st, err := h.midtrans.GetTransactionStatus(r.Context(), order.OrderCode); err == nil && st != nil {
			newOrderStatus, newCatStatus := mapMidtransStatus(st.TransactionStatus, st.FraudStatus)
			if newOrderStatus != "" {
				if err := h.repo.ApplyPaymentStatus(
					r.Context(),
					order.OrderCode,
					st.TransactionID,
					st.PaymentType,
					newOrderStatus,
					newCatStatus,
				); err == nil {
					if refreshed, err := h.repo.GetByOrderCode(r.Context(), order.OrderCode, h.midtrans.Mode()); err == nil {
						order = refreshed
					}
				}
			}
		}
	}

	WriteJSON(w, http.StatusOK, order)
}

func mapMidtransStatus(txStatus, fraudStatus string) (string, string) {
	switch txStatus {
	case "settlement":
		return "PAID_READY_FOR_PICKUP", "SOLD"
	case "capture":
		if fraudStatus == "accept" || fraudStatus == "" {
			return "PAID_READY_FOR_PICKUP", "SOLD"
		}
	case "expire":
		return "EXPIRED", "AVAILABLE"
	case "cancel", "deny":
		return "CANCELLED", "AVAILABLE"
	}
	return "", ""
}

func (h *OrderHandler) MidtransWebhook(w http.ResponseWriter, r *http.Request) {
	if h.repo == nil {
		WriteError(w, http.StatusServiceUnavailable, "DB_NOT_CONFIGURED", "Database belum dikonfigurasi.")
		return
	}

	var notif model.MidtransNotification
	if err := json.NewDecoder(r.Body).Decode(&notif); err != nil {
		WriteError(w, http.StatusBadRequest, "INVALID_JSON", "Payload webhook tidak valid.")
		return
	}

	if !h.midtrans.VerifySignature(notif) {
		WriteError(w, http.StatusForbidden, "INVALID_SIGNATURE", "Signature Midtrans tidak valid.")
		return
	}

	var newOrderStatus, newCatStatus string
	switch notif.TransactionStatus {
	case "settlement":
		newOrderStatus, newCatStatus = "PAID_READY_FOR_PICKUP", "SOLD"
	case "capture":
		if notif.FraudStatus == "accept" || notif.FraudStatus == "" {
			newOrderStatus, newCatStatus = "PAID_READY_FOR_PICKUP", "SOLD"
		}
	case "expire":
		newOrderStatus, newCatStatus = "EXPIRED", "AVAILABLE"
	case "cancel", "deny":
		newOrderStatus, newCatStatus = "CANCELLED", "AVAILABLE"
	case "pending":
		WriteJSON(w, http.StatusOK, map[string]string{"status": "ignored_pending"})
		return
	default:
		WriteJSON(w, http.StatusOK, map[string]string{"status": "ignored"})
		return
	}

	if newOrderStatus != "" {
		if err := h.repo.ApplyPaymentStatus(
			r.Context(),
			notif.OrderID,
			notif.TransactionID,
			notif.PaymentType,
			newOrderStatus,
			newCatStatus,
		); err != nil && !errors.Is(err, repository.ErrNotFound) {
			WriteError(w, http.StatusInternalServerError, "WEBHOOK_UPDATE_FAILED", "Gagal memperbarui status pesanan.")
			return
		}
	}

	WriteJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

// MockPay allows simulating Midtrans settlement/expire locally ONLY when PAYMENT_MODE=mock.
func (h *OrderHandler) MockPay(w http.ResponseWriter, r *http.Request) {
	if h.midtrans.Mode() != "mock" {
		WriteError(w, http.StatusForbidden, "MOCK_DISABLED", "Simulasi pembayaran hanya tersedia saat PAYMENT_MODE=mock.")
		return
	}

	orderCode := chi.URLParam(r, "orderCode")
	var body struct {
		Action string `json:"action"` // "settle" | "expire" | "cancel"
	}
	_ = json.NewDecoder(r.Body).Decode(&body)
	if body.Action == "" {
		body.Action = "settle"
	}

	var newOrderStatus, newCatStatus string
	switch body.Action {
	case "settle":
		newOrderStatus, newCatStatus = "PAID_READY_FOR_PICKUP", "SOLD"
	case "expire":
		newOrderStatus, newCatStatus = "EXPIRED", "AVAILABLE"
	case "cancel":
		newOrderStatus, newCatStatus = "CANCELLED", "AVAILABLE"
	default:
		WriteError(w, http.StatusBadRequest, "INVALID_ACTION", "Action harus settle, expire, atau cancel.")
		return
	}

	txID := fmt.Sprintf("MOCK-TX-%d", time.Now().Unix())
	if err := h.repo.ApplyPaymentStatus(r.Context(), orderCode, txID, "mock_qris", newOrderStatus, newCatStatus); err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			WriteError(w, http.StatusNotFound, "ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
			return
		}
		WriteError(w, http.StatusInternalServerError, "MOCK_PAY_FAILED", "Gagal memproses simulasi pembayaran.")
		return
	}

	updated, err := h.repo.GetByOrderCode(r.Context(), orderCode, h.midtrans.Mode())
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "DB_ERROR", "Gagal mengambil data pesanan terbaru.")
		return
	}
	WriteJSON(w, http.StatusOK, updated)
}
