package repository

import (
	"context"
	"crypto/rand"
	"errors"
	"fmt"
	"math/big"
	"sort"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/ilhamarifinxyz1/kmerch-backend/internal/model"
)

type CatUnavailableError struct {
	CatName string
	Status  string
}

func (e *CatUnavailableError) Error() string {
	return fmt.Sprintf("Kucing %s sedang dipesan atau sudah terjual (%s).", e.CatName, e.Status)
}

type OrderRepository struct {
	db      *pgxpool.Pool
	catRepo *CatRepository
}

func NewOrderRepository(db *pgxpool.Pool, catRepo *CatRepository) *OrderRepository {
	return &OrderRepository{db: db, catRepo: catRepo}
}

func generateOrderCode(now time.Time) (string, error) {
	const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
	suffix := make([]byte, 4)
	for i := range suffix {
		n, err := rand.Int(rand.Reader, big.NewInt(int64(len(alphabet))))
		if err != nil {
			return "", err
		}
		suffix[i] = alphabet[n.Int64()]
	}
	return fmt.Sprintf("KM-%s-%s", now.Format("20060102"), string(suffix)), nil
}

// CreateOrderWithLock atomically locks all requested cats with SELECT ... FOR UPDATE,
// verifies they are AVAILABLE, sets them to RESERVED for 30 minutes, and creates the order.
func (r *OrderRepository) CreateOrderWithLock(ctx context.Context, req model.CreateOrderRequest) (*model.Order, error) {
	// Deduplicate & sort cat IDs to prevent deadlocks across concurrent checkouts
	seen := make(map[string]struct{}, len(req.CatIDs))
	uniqueIDs := make([]string, 0, len(req.CatIDs))
	for _, id := range req.CatIDs {
		id = strings.TrimSpace(id)
		if id == "" {
			continue
		}
		if _, ok := seen[id]; !ok {
			seen[id] = struct{}{}
			uniqueIDs = append(uniqueIDs, id)
		}
	}
	if len(uniqueIDs) == 0 {
		return nil, errors.New("minimal 1 kucing harus dipilih")
	}
	sort.Strings(uniqueIDs)

	tx, err := r.db.BeginTx(ctx, pgx.TxOptions{})
	if err != nil {
		return nil, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	// Lock cat rows in deterministic order
	type lockedCat struct {
		ID       string
		Name     string
		Breed    string
		PriceIDR int64
		Status   string
	}
	rows, err := tx.Query(ctx, `
		SELECT id::text, name, breed, price_idr, status
		FROM cats
		WHERE id::text = ANY($1)
		ORDER BY id ASC
		FOR UPDATE
	`, uniqueIDs)
	if err != nil {
		return nil, err
	}

	cats := make([]lockedCat, 0, len(uniqueIDs))
	for rows.Next() {
		var c lockedCat
		if err := rows.Scan(&c.ID, &c.Name, &c.Breed, &c.PriceIDR, &c.Status); err != nil {
			rows.Close()
			return nil, err
		}
		cats = append(cats, c)
	}
	rows.Close()
	if err := rows.Err(); err != nil {
		return nil, err
	}

	if len(cats) != len(uniqueIDs) {
		return nil, ErrNotFound
	}

	var totalIDR int64
	for _, c := range cats {
		if c.Status != "AVAILABLE" {
			return nil, &CatUnavailableError{CatName: c.Name, Status: c.Status}
		}
		totalIDR += c.PriceIDR
	}

	now := time.Now()
	expiresAt := now.Add(30 * time.Minute)
	orderCode, err := generateOrderCode(now)
	if err != nil {
		return nil, err
	}

	var orderID string
	var createdAt time.Time
	var emailPtr *string
	if strings.TrimSpace(req.CustomerEmail) != "" {
		e := strings.TrimSpace(req.CustomerEmail)
		emailPtr = &e
	}

	err = tx.QueryRow(ctx, `
		INSERT INTO orders (
			order_code, customer_name, customer_whatsapp, customer_email,
			pickup_date, pickup_time, total_amount_idr, status, expires_at, notes
		)
		VALUES ($1, $2, $3, $4, $5::date, $6, $7, 'PENDING_PAYMENT', $8, $9)
		RETURNING id::text, created_at
	`,
		orderCode,
		strings.TrimSpace(req.CustomerName),
		strings.TrimSpace(req.CustomerWhatsApp),
		emailPtr,
		req.PickupDate,
		req.PickupTime,
		totalIDR,
		expiresAt,
		strings.TrimSpace(req.Notes),
	).Scan(&orderID, &createdAt)
	if err != nil {
		return nil, err
	}

	items := make([]model.OrderItem, 0, len(cats))
	for _, c := range cats {
		var itemID string
		err = tx.QueryRow(ctx, `
			INSERT INTO order_items (order_id, cat_id, cat_name_snapshot, cat_breed_snapshot, price_idr_snapshot)
			VALUES ($1::uuid, $2::uuid, $3, $4, $5)
			RETURNING id::text
		`, orderID, c.ID, c.Name, c.Breed, c.PriceIDR).Scan(&itemID)
		if err != nil {
			return nil, err
		}

		if _, err := tx.Exec(ctx, `
			UPDATE cats SET status = 'RESERVED', reserved_until = $1 WHERE id = $2::uuid
		`, expiresAt, c.ID); err != nil {
			return nil, err
		}

		items = append(items, model.OrderItem{
			ID:               itemID,
			CatID:            c.ID,
			CatNameSnapshot:  c.Name,
			CatBreedSnapshot: c.Breed,
			PriceIDRSnapshot: c.PriceIDR,
		})
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}

	return &model.Order{
		ID:               orderID,
		OrderCode:        orderCode,
		CustomerName:     strings.TrimSpace(req.CustomerName),
		CustomerWhatsApp: strings.TrimSpace(req.CustomerWhatsApp),
		CustomerEmail:    strings.TrimSpace(req.CustomerEmail),
		PickupDate:       req.PickupDate,
		PickupTime:       req.PickupTime,
		TotalAmountIDR:   totalIDR,
		Status:           "PENDING_PAYMENT",
		ExpiresAt:        expiresAt,
		Notes:            strings.TrimSpace(req.Notes),
		CreatedAt:        createdAt,
		Items:            items,
	}, nil
}

func (r *OrderRepository) SaveSnapDetails(ctx context.Context, orderID, snapToken, redirectURL string) error {
	_, err := r.db.Exec(ctx, `
		UPDATE orders
		SET midtrans_snap_token = $1, midtrans_redirect_url = $2
		WHERE id = $3::uuid
	`, snapToken, redirectURL, orderID)
	return err
}

// CancelOrderAndReleaseCats is used for compensating rollback if Midtrans creation fails.
func (r *OrderRepository) CancelOrderAndReleaseCats(ctx context.Context, orderID string) error {
	tx, err := r.db.BeginTx(ctx, pgx.TxOptions{})
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if _, err := tx.Exec(ctx, `UPDATE orders SET status = 'CANCELLED' WHERE id = $1::uuid`, orderID); err != nil {
		return err
	}
	if _, err := tx.Exec(ctx, `
		UPDATE cats
		SET status = 'AVAILABLE', reserved_until = NULL
		WHERE id IN (SELECT cat_id FROM order_items WHERE order_id = $1::uuid)
	`, orderID); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

func (r *OrderRepository) GetByOrderCode(ctx context.Context, orderCode, paymentMode string) (*model.Order, error) {
	var o model.Order
	var email, snapToken, redirectURL, txID, paymentType *string

	err := r.db.QueryRow(ctx, `
		SELECT
			id::text, order_code, customer_name, customer_whatsapp, customer_email,
			to_char(pickup_date, 'YYYY-MM-DD'), pickup_time, total_amount_idr, status,
			midtrans_snap_token, midtrans_redirect_url, midtrans_transaction_id, midtrans_payment_type,
			expires_at, paid_at, picked_up_at, notes, created_at
		FROM orders
		WHERE UPPER(order_code) = UPPER($1)
		LIMIT 1
	`, strings.TrimSpace(orderCode)).Scan(
		&o.ID, &o.OrderCode, &o.CustomerName, &o.CustomerWhatsApp, &email,
		&o.PickupDate, &o.PickupTime, &o.TotalAmountIDR, &o.Status,
		&snapToken, &redirectURL, &txID, &paymentType,
		&o.ExpiresAt, &o.PaidAt, &o.PickedUpAt, &o.Notes, &o.CreatedAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, err
	}

	if email != nil {
		o.CustomerEmail = *email
	}
	// Only expose snap token if order is still pending payment
	if o.Status == "PENDING_PAYMENT" {
		o.PaymentMode = paymentMode
		if snapToken != nil {
			o.MidtransSnapToken = *snapToken
		}
		if redirectURL != nil {
			o.MidtransRedirectURL = *redirectURL
		}
	}
	if txID != nil {
		o.MidtransTransactionID = *txID
	}
	if paymentType != nil {
		o.MidtransPaymentType = *paymentType
	}

	rows, err := r.db.Query(ctx, `
		SELECT id::text, cat_id::text, cat_name_snapshot, cat_breed_snapshot, price_idr_snapshot
		FROM order_items
		WHERE order_id = $1::uuid
		ORDER BY created_at ASC
	`, o.ID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	o.Items = make([]model.OrderItem, 0)
	for rows.Next() {
		var it model.OrderItem
		if err := rows.Scan(&it.ID, &it.CatID, &it.CatNameSnapshot, &it.CatBreedSnapshot, &it.PriceIDRSnapshot); err != nil {
			return nil, err
		}
		o.Items = append(o.Items, it)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	if r.catRepo != nil {
		if info, err := r.catRepo.GetStoreInfo(ctx); err == nil {
			o.StoreInfo = info
		}
	}

	return &o, nil
}

// ApplyPaymentStatus atomically & idempotently updates order + cat statuses from Midtrans webhook or mock pay.
func (r *OrderRepository) ApplyPaymentStatus(ctx context.Context, orderCode, txID, paymentType, newOrderStatus, newCatStatus string) error {
	tx, err := r.db.BeginTx(ctx, pgx.TxOptions{})
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	var orderID, currentStatus string
	err = tx.QueryRow(ctx, `
		SELECT id::text, status FROM orders WHERE UPPER(order_code) = UPPER($1) FOR UPDATE
	`, orderCode).Scan(&orderID, &currentStatus)
	if errors.Is(err, pgx.ErrNoRows) {
		return ErrNotFound
	}
	if err != nil {
		return err
	}

	// Idempotent guard: never downgrade an already paid/completed order
	if currentStatus == "PAID_READY_FOR_PICKUP" || currentStatus == "COMPLETED" {
		return tx.Commit(ctx)
	}

	if newOrderStatus == "PAID_READY_FOR_PICKUP" {
		_, err = tx.Exec(ctx, `
			UPDATE orders
			SET status = $1, midtrans_transaction_id = $2, midtrans_payment_type = $3, paid_at = NOW()
			WHERE id = $4::uuid
		`, newOrderStatus, txID, paymentType, orderID)
	} else {
		_, err = tx.Exec(ctx, `
			UPDATE orders
			SET status = $1, midtrans_transaction_id = COALESCE(NULLIF($2, ''), midtrans_transaction_id),
			    midtrans_payment_type = COALESCE(NULLIF($3, ''), midtrans_payment_type)
			WHERE id = $4::uuid
		`, newOrderStatus, txID, paymentType, orderID)
	}
	if err != nil {
		return err
	}

	if newCatStatus == "SOLD" {
		_, err = tx.Exec(ctx, `
			UPDATE cats SET status = 'SOLD', reserved_until = NULL
			WHERE id IN (SELECT cat_id FROM order_items WHERE order_id = $1::uuid)
		`, orderID)
	} else if newCatStatus == "AVAILABLE" {
		_, err = tx.Exec(ctx, `
			UPDATE cats SET status = 'AVAILABLE', reserved_until = NULL
			WHERE status = 'RESERVED' AND id IN (SELECT cat_id FROM order_items WHERE order_id = $1::uuid)
		`, orderID)
	}
	if err != nil {
		return err
	}

	return tx.Commit(ctx)
}

// ReleaseExpiredOrders expires PENDING_PAYMENT orders past expires_at and releases locked cats.
func (r *OrderRepository) ReleaseExpiredOrders(ctx context.Context) (int64, error) {
	tx, err := r.db.BeginTx(ctx, pgx.TxOptions{})
	if err != nil {
		return 0, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	rows, err := tx.Query(ctx, `
		UPDATE orders
		SET status = 'EXPIRED'
		WHERE status = 'PENDING_PAYMENT' AND expires_at < NOW()
		RETURNING id::text
	`)
	if err != nil {
		return 0, err
	}

	expiredIDs := make([]string, 0)
	for rows.Next() {
		var id string
		if err := rows.Scan(&id); err != nil {
			rows.Close()
			return 0, err
		}
		expiredIDs = append(expiredIDs, id)
	}
	rows.Close()

	if len(expiredIDs) > 0 {
		if _, err := tx.Exec(ctx, `
			UPDATE cats
			SET status = 'AVAILABLE', reserved_until = NULL
			WHERE status = 'RESERVED' AND id IN (
				SELECT cat_id FROM order_items WHERE order_id::text = ANY($1)
			)
		`, expiredIDs); err != nil {
			return 0, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return 0, err
	}
	return int64(len(expiredIDs)), nil
}
