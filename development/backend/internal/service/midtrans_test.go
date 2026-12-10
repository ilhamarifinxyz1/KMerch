package service

import (
	"context"
	"crypto/sha512"
	"encoding/hex"
	"testing"

	"github.com/ilhamarifinxyz1/kmerch-backend/internal/config"
	"github.com/ilhamarifinxyz1/kmerch-backend/internal/model"
)

func computeSHA512(s string) string {
	sum := sha512.Sum512([]byte(s))
	return hex.EncodeToString(sum[:])
}

func TestMidtransVerifySignature(t *testing.T) {
	cfg := &config.Config{
		PaymentMode:          "midtrans",
		MidtransServerKey:    "Mid-server-api-key",
		MidtransSignatureKey: "Mid-server-sig-secret",
	}
	svc := NewMidtransService(cfg)

	validSig := computeSHA512("KM-20261209-ABCD" + "200" + "350000.00" + "Mid-server-sig-secret")

	tests := []struct {
		name  string
		notif model.MidtransNotification
		want  bool
	}{
		{
			name: "valid SHA-512 signature using dedicated signature key",
			notif: model.MidtransNotification{
				OrderID:      "KM-20261209-ABCD",
				StatusCode:   "200",
				GrossAmount:  "350000.00",
				SignatureKey: validSig,
			},
			want: true,
		},
		{
			name: "tampered gross_amount must fail verification",
			notif: model.MidtransNotification{
				OrderID:      "KM-20261209-ABCD",
				StatusCode:   "200",
				GrossAmount:  "1000.00",
				SignatureKey: validSig,
			},
			want: false,
		},
		{
			name: "wrong signature key must fail verification",
			notif: model.MidtransNotification{
				OrderID:      "KM-20261209-ABCD",
				StatusCode:   "200",
				GrossAmount:  "350000.00",
				SignatureKey: "deadbeef",
			},
			want: false,
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			if got := svc.VerifySignature(tc.notif); got != tc.want {
				t.Errorf("VerifySignature() = %v, want %v", got, tc.want)
			}
		})
	}
}

func TestMidtransFallbackSignatureKey(t *testing.T) {
	cfg := &config.Config{
		PaymentMode:       "midtrans",
		MidtransServerKey: "Mid-server-fallback-only",
	}
	svc := NewMidtransService(cfg)
	sig := computeSHA512("KM-20261209-XYZ1" + "200" + "2500000.00" + "Mid-server-fallback-only")

	ok := svc.VerifySignature(model.MidtransNotification{
		OrderID:      "KM-20261209-XYZ1",
		StatusCode:   "200",
		GrossAmount:  "2500000.00",
		SignatureKey: sig,
	})
	if !ok {
		t.Fatal("expected fallback to MIDTRANS_SERVER_KEY to succeed")
	}
}

func TestMidtransMockSnapMode(t *testing.T) {
	svc := NewMidtransService(&config.Config{PaymentMode: "mock"})
	res, err := svc.CreateSnapTransaction(context.Background(), &model.Order{
		OrderCode:      "KM-20261209-TEST",
		TotalAmountIDR: 350000,
	})
	if err != nil {
		t.Fatalf("unexpected error in mock mode: %v", err)
	}
	if res.Mode != "mock" || res.Token != "MOCK-SNAP-KM-20261209-TEST" {
		t.Fatalf("unexpected mock snap result: %+v", res)
	}
}
