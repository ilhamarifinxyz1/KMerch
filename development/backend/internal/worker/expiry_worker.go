package worker

import (
	"context"
	"log"
	"time"

	"github.com/ilhamarifinxyz1/kmerch-backend/internal/repository"
)

// StartExpiryWorker checks every 1 minute for unpaid orders past their 30-minute lock
// and releases the reserved cats back to AVAILABLE.
func StartExpiryWorker(ctx context.Context, orderRepo *repository.OrderRepository) {
	if orderRepo == nil {
		return
	}
	ticker := time.NewTicker(1 * time.Minute)
	go func() {
		defer ticker.Stop()
		log.Println("[worker] booking expiry worker started (interval=1m)")
		for {
			select {
			case <-ctx.Done():
				log.Println("[worker] booking expiry worker stopped")
				return
			case <-ticker.C:
				runCtx, cancel := context.WithTimeout(ctx, 10*time.Second)
				count, err := orderRepo.ReleaseExpiredOrders(runCtx)
				cancel()
				if err != nil {
					log.Printf("[worker] release expired orders error: %v", err)
				} else if count > 0 {
					log.Printf("[worker] released %d expired order(s) back to AVAILABLE", count)
				}
			}
		}
	}()
}
