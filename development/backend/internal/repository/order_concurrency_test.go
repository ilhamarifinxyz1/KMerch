package repository

import (
	"context"
	"errors"
	"os"
	"sync"
	"testing"
	"time"

	"github.com/ilhamarifinxyz1/kmerch-backend/internal/database"
	"github.com/ilhamarifinxyz1/kmerch-backend/internal/model"
)

// TestConcurrentCheckoutAntiDoubleBooking verifies that two simultaneous checkout requests
// for the exact same cat result in strictly 1 success and 1 CatUnavailableError (409 Conflict).
// Run with: RUN_DB_INTEGRATION_TESTS=1 DATABASE_URL=... go test -v ./internal/repository -run TestConcurrentCheckout
func TestConcurrentCheckoutAntiDoubleBooking(t *testing.T) {
	if os.Getenv("RUN_DB_INTEGRATION_TESTS") != "1" {
		t.Skip("skipping DB concurrency integration test (set RUN_DB_INTEGRATION_TESTS=1 to run)")
	}

	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		t.Skip("DATABASE_URL is not set")
	}

	ctx := context.Background()
	db, err := database.Connect(ctx, dbURL)
	if err != nil {
		t.Fatalf("failed to connect DB: %v", err)
	}
	defer db.Close()

	// Insert temporary test cat
	var catID string
	err = db.QueryRow(ctx, `
		INSERT INTO cats (name, slug, breed, age_months, gender, fur_color, temperament, health_vaccination, price_idr, status, primary_photo_url)
		VALUES ('QA-RaceCat', $1, 'Domestik', 4, 'Jantan', 'Abu', 'Aktif', 'Vaksin F3', 500000, 'AVAILABLE', '/images/adi.webp')
		RETURNING id::text
	`, "qa-racecat-"+time.Now().Format("20060102150405")).Scan(&catID)
	if err != nil {
		t.Fatalf("failed to insert temp cat: %v", err)
	}

	// Ensure cleanup even on failure
	t.Cleanup(func() {
		_, _ = db.Exec(ctx, `DELETE FROM orders WHERE id IN (SELECT order_id FROM order_items WHERE cat_id = $1::uuid)`, catID)
		_, _ = db.Exec(ctx, `DELETE FROM cats WHERE id = $1::uuid`, catID)
	})

	catRepo := NewCatRepository(db)
	orderRepo := NewOrderRepository(db, catRepo)

	pickupDate := time.Now().AddDate(0, 0, 1).Format("2006-01-02")
	req := model.CreateOrderRequest{
		CatIDs:           []string{catID},
		CustomerName:     "QA Concurrent Buyer",
		CustomerWhatsApp: "081200000000",
		PickupDate:       pickupDate,
		PickupTime:       "14:00 WIB",
	}

	var wg sync.WaitGroup
	results := make(chan error, 2)
	start := make(chan struct{})

	for i := 0; i < 2; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			<-start
			_, err := orderRepo.CreateOrderWithLock(ctx, req)
			results <- err
		}()
	}

	close(start) // Fire both checkouts simultaneously
	wg.Wait()
	close(results)

	successCount := 0
	conflictCount := 0
	for err := range results {
		if err == nil {
			successCount++
		} else {
			var unavail *CatUnavailableError
			if errors.As(err, &unavail) {
				conflictCount++
			} else {
				t.Errorf("unexpected error during concurrent checkout: %v", err)
			}
		}
	}

	if successCount != 1 || conflictCount != 1 {
		t.Fatalf("anti double-booking FAILED: got success=%d conflict=%d, want success=1 conflict=1", successCount, conflictCount)
	}
}
