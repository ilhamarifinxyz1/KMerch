package handler

import (
	"testing"
	"time"

	"github.com/ilhamarifinxyz1/kmerch-backend/internal/model"
)

func TestValidatePickupSchedule(t *testing.T) {
	loc := wibLocation()
	nowWIB := time.Now().In(loc)
	tomorrow := nowWIB.AddDate(0, 0, 1).Format("2006-01-02")
	day7 := nowWIB.AddDate(0, 0, 7).Format("2006-01-02")
	yesterday := nowWIB.AddDate(0, 0, -1).Format("2006-01-02")
	day8 := nowWIB.AddDate(0, 0, 8).Format("2006-01-02")

	tests := []struct {
		name    string
		date    string
		timeStr string
		wantErr bool
	}{
		{"valid tomorrow 14:00 WIB", tomorrow, "14:00 WIB", false},
		{"valid 7 days ahead 09:00 WIB", day7, "09:00 WIB", false},
		{"rejects yesterday", yesterday, "14:00 WIB", true},
		{"rejects 8 days ahead", day8, "14:00 WIB", true},
		{"rejects out-of-hours 08:00 WIB", tomorrow, "08:00 WIB", true},
		{"rejects out-of-hours 19:00 WIB", tomorrow, "19:00 WIB", true},
		{"rejects time range instead of specific hour", tomorrow, "13:00 - 15:00 WIB", true},
		{"rejects bad date format", "09-12-2026", "14:00 WIB", true},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			err := validatePickupSchedule(tc.date, tc.timeStr)
			if (err != nil) != tc.wantErr {
				t.Errorf("validatePickupSchedule(%q, %q) err=%v, wantErr=%v", tc.date, tc.timeStr, err, tc.wantErr)
			}
		})
	}
}

func TestMapMidtransStatus(t *testing.T) {
	tests := []struct {
		txStatus    string
		fraudStatus string
		wantOrder   string
		wantCat     string
	}{
		{"settlement", "", "PAID_READY_FOR_PICKUP", "SOLD"},
		{"capture", "accept", "PAID_READY_FOR_PICKUP", "SOLD"},
		{"capture", "challenge", "", ""},
		{"expire", "", "EXPIRED", "AVAILABLE"},
		{"cancel", "", "CANCELLED", "AVAILABLE"},
		{"deny", "", "CANCELLED", "AVAILABLE"},
		{"pending", "", "", ""},
	}

	for _, tc := range tests {
		gotOrder, gotCat := mapMidtransStatus(tc.txStatus, tc.fraudStatus)
		if gotOrder != tc.wantOrder || gotCat != tc.wantCat {
			t.Errorf("mapMidtransStatus(%q,%q) = (%q,%q), want (%q,%q)",
				tc.txStatus, tc.fraudStatus, gotOrder, gotCat, tc.wantOrder, tc.wantCat)
		}
	}
}

func TestValidateUpsertCatPriceLimit(t *testing.T) {
	base := model.UpsertCatRequest{
		Name:            "Midas",
		Breed:           "Royal Ashera",
		AgeMonths:       10,
		Gender:          "Jantan",
		PriceIDR:        99000000000,
		PrimaryPhotoURL: "/images/midas.webp",
	}

	if err := validateUpsertCat(base); err != nil {
		t.Fatalf("expected Rp 99B to pass validation, got: %v", err)
	}

	overLimit := base
	overLimit.PriceIDR = 1000000000000 // Rp 1 Triliun (exceeds Midtrans 99,999,999,999 limit)
	if err := validateUpsertCat(overLimit); err == nil {
		t.Fatal("expected Rp 1T to fail validation against Midtrans max limit")
	}

	zeroPrice := base
	zeroPrice.PriceIDR = 0
	if err := validateUpsertCat(zeroPrice); err == nil {
		t.Fatal("expected zero price to fail validation")
	}
}
