package repository

import (
	"context"
	"errors"
	"fmt"
	"regexp"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/ilhamarifinxyz1/kmerch-backend/internal/model"
)

var (
	ErrConflict = errors.New("conflict")
	nonAlphaNum = regexp.MustCompile(`[^a-z0-9]+`)
)

type AdminRepository struct {
	db *pgxpool.Pool
}

func NewAdminRepository(db *pgxpool.Pool) *AdminRepository {
	return &AdminRepository{db: db}
}

func makeSlug(name, breed string) string {
	base := strings.ToLower(strings.TrimSpace(name + "-" + breed))
	base = nonAlphaNum.ReplaceAllString(base, "-")
	base = strings.Trim(base, "-")
	if base == "" {
		base = "cat"
	}
	return fmt.Sprintf("%s-%d", base, time.Now().Unix()%10000)
}

func (r *AdminRepository) FindAdminByEmail(ctx context.Context, email string) (*model.Admin, error) {
	var a model.Admin
	err := r.db.QueryRow(ctx, `
		SELECT id::text, email, full_name, password_hash, created_at
		FROM admins
		WHERE LOWER(email) = LOWER($1)
		LIMIT 1
	`, strings.TrimSpace(email)).Scan(&a.ID, &a.Email, &a.FullName, &a.PasswordHash, &a.CreatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	return &a, nil
}

func (r *AdminRepository) GetDashboardStats(ctx context.Context) (*model.AdminDashboardStats, error) {
	var s model.AdminDashboardStats
	err := r.db.QueryRow(ctx, `
		SELECT
			(SELECT COUNT(*) FROM cats WHERE status = 'AVAILABLE'),
			(SELECT COUNT(*) FROM cats WHERE status = 'RESERVED'),
			(SELECT COUNT(*) FROM cats WHERE status = 'SOLD'),
			(SELECT COUNT(*) FROM orders WHERE status = 'PENDING_PAYMENT'),
			(SELECT COUNT(*) FROM orders WHERE status = 'PAID_READY_FOR_PICKUP'),
			(SELECT COUNT(*) FROM orders WHERE status = 'COMPLETED'),
			(SELECT COALESCE(SUM(total_amount_idr), 0) FROM orders WHERE status IN ('PAID_READY_FOR_PICKUP', 'COMPLETED'))
	`).Scan(
		&s.AvailableCats,
		&s.ReservedCats,
		&s.SoldCats,
		&s.PendingOrders,
		&s.ReadyPickupOrders,
		&s.CompletedOrders,
		&s.TotalRevenueIDR,
	)
	if err != nil {
		return nil, err
	}
	return &s, nil
}

func (r *AdminRepository) CreateCat(ctx context.Context, req model.UpsertCatRequest) (*model.Cat, error) {
	slug := makeSlug(req.Name, req.Breed)
	status := strings.ToUpper(strings.TrimSpace(req.Status))
	if status == "" {
		status = "AVAILABLE"
	}
	gallery := req.GalleryURLs
	if gallery == nil {
		gallery = []string{}
	}

	var c model.Cat
	err := r.db.QueryRow(ctx, `
		INSERT INTO cats (
			name, slug, breed, age_months, gender, fur_color,
			temperament, health_vaccination, description, price_idr,
			status, primary_photo_url, gallery_urls
		)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
		RETURNING
			id::text, name, slug, breed, age_months, gender, fur_color,
			temperament, health_vaccination, description, price_idr,
			status, reserved_until, primary_photo_url, COALESCE(gallery_urls, '{}'),
			created_at, updated_at
	`,
		strings.TrimSpace(req.Name), slug, strings.TrimSpace(req.Breed),
		req.AgeMonths, req.Gender, strings.TrimSpace(req.FurColor),
		strings.TrimSpace(req.Temperament), strings.TrimSpace(req.HealthVaccination),
		strings.TrimSpace(req.Description), req.PriceIDR, status,
		strings.TrimSpace(req.PrimaryPhotoURL), gallery,
	).Scan(
		&c.ID, &c.Name, &c.Slug, &c.Breed, &c.AgeMonths, &c.Gender, &c.FurColor,
		&c.Temperament, &c.HealthVaccination, &c.Description, &c.PriceIDR,
		&c.Status, &c.ReservedUntil, &c.PrimaryPhotoURL, &c.GalleryURLs,
		&c.CreatedAt, &c.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}
	return &c, nil
}

func (r *AdminRepository) UpdateCat(ctx context.Context, catID string, req model.UpsertCatRequest) (*model.Cat, error) {
	status := strings.ToUpper(strings.TrimSpace(req.Status))
	if status == "" {
		status = "AVAILABLE"
	}
	gallery := req.GalleryURLs
	if gallery == nil {
		gallery = []string{}
	}

	var c model.Cat
	err := r.db.QueryRow(ctx, `
		UPDATE cats
		SET name = $1, breed = $2, age_months = $3, gender = $4, fur_color = $5,
		    temperament = $6, health_vaccination = $7, description = $8,
		    price_idr = $9, status = $10, primary_photo_url = $11, gallery_urls = $12
		WHERE id = $13::uuid
		RETURNING
			id::text, name, slug, breed, age_months, gender, fur_color,
			temperament, health_vaccination, description, price_idr,
			status, reserved_until, primary_photo_url, COALESCE(gallery_urls, '{}'),
			created_at, updated_at
	`,
		strings.TrimSpace(req.Name), strings.TrimSpace(req.Breed),
		req.AgeMonths, req.Gender, strings.TrimSpace(req.FurColor),
		strings.TrimSpace(req.Temperament), strings.TrimSpace(req.HealthVaccination),
		strings.TrimSpace(req.Description), req.PriceIDR, status,
		strings.TrimSpace(req.PrimaryPhotoURL), gallery, catID,
	).Scan(
		&c.ID, &c.Name, &c.Slug, &c.Breed, &c.AgeMonths, &c.Gender, &c.FurColor,
		&c.Temperament, &c.HealthVaccination, &c.Description, &c.PriceIDR,
		&c.Status, &c.ReservedUntil, &c.PrimaryPhotoURL, &c.GalleryURLs,
		&c.CreatedAt, &c.UpdatedAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	return &c, nil
}

func (r *AdminRepository) DeleteCat(ctx context.Context, catID string) error {
	var linked int
	if err := r.db.QueryRow(ctx, `
		SELECT COUNT(*) FROM order_items WHERE cat_id = $1::uuid
	`, catID).Scan(&linked); err != nil {
		return err
	}
	if linked > 0 {
		return ErrConflict
	}

	tag, err := r.db.Exec(ctx, `DELETE FROM cats WHERE id = $1::uuid`, catID)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

func (r *AdminRepository) ListOrders(ctx context.Context, statusFilter, queryStr string) ([]model.Order, error) {
	var conds []string
	var args []any
	idx := 1

	if s := strings.ToUpper(strings.TrimSpace(statusFilter)); s != "" && s != "ALL" {
		conds = append(conds, fmt.Sprintf("status = $%d", idx))
		args = append(args, s)
		idx++
	}
	if q := strings.TrimSpace(queryStr); q != "" {
		conds = append(conds, fmt.Sprintf("(order_code ILIKE $%d OR customer_name ILIKE $%d OR customer_whatsapp ILIKE $%d)", idx, idx, idx))
		args = append(args, "%"+q+"%")
		idx++
	}

	where := ""
	if len(conds) > 0 {
		where = "WHERE " + strings.Join(conds, " AND ")
	}

	sqlQuery := fmt.Sprintf(`
		SELECT
			id::text, order_code, customer_name, customer_whatsapp, customer_email,
			to_char(pickup_date, 'YYYY-MM-DD'), pickup_time, total_amount_idr, status,
			midtrans_transaction_id, midtrans_payment_type,
			expires_at, paid_at, picked_up_at, notes, created_at
		FROM orders
		%s
		ORDER BY created_at DESC
		LIMIT 100
	`, where)

	rows, err := r.db.Query(ctx, sqlQuery, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	orders := make([]model.Order, 0)
	orderMap := make(map[string]int)
	orderIDs := make([]string, 0)

	for rows.Next() {
		var o model.Order
		var email, txID, paymentType *string
		if err := rows.Scan(
			&o.ID, &o.OrderCode, &o.CustomerName, &o.CustomerWhatsApp, &email,
			&o.PickupDate, &o.PickupTime, &o.TotalAmountIDR, &o.Status,
			&txID, &paymentType,
			&o.ExpiresAt, &o.PaidAt, &o.PickedUpAt, &o.Notes, &o.CreatedAt,
		); err != nil {
			return nil, err
		}
		if email != nil {
			o.CustomerEmail = *email
		}
		if txID != nil {
			o.MidtransTransactionID = *txID
		}
		if paymentType != nil {
			o.MidtransPaymentType = *paymentType
		}
		o.Items = []model.OrderItem{}
		orderMap[o.ID] = len(orders)
		orderIDs = append(orderIDs, o.ID)
		orders = append(orders, o)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	if len(orderIDs) > 0 {
		itemRows, err := r.db.Query(ctx, `
			SELECT id::text, order_id::text, cat_id::text, cat_name_snapshot, cat_breed_snapshot, price_idr_snapshot
			FROM order_items
			WHERE order_id::text = ANY($1)
			ORDER BY created_at ASC
		`, orderIDs)
		if err != nil {
			return nil, err
		}
		defer itemRows.Close()

		for itemRows.Next() {
			var it model.OrderItem
			var oID string
			if err := itemRows.Scan(&it.ID, &oID, &it.CatID, &it.CatNameSnapshot, &it.CatBreedSnapshot, &it.PriceIDRSnapshot); err != nil {
				return nil, err
			}
			if pos, ok := orderMap[oID]; ok {
				orders[pos].Items = append(orders[pos].Items, it)
			}
		}
	}

	return orders, nil
}

func (r *AdminRepository) ConfirmOrderPickup(ctx context.Context, orderID, adminID string) error {
	tag, err := r.db.Exec(ctx, `
		UPDATE orders
		SET status = 'COMPLETED', picked_up_at = NOW(), confirmed_by_admin_id = $1::uuid
		WHERE id = $2::uuid AND status = 'PAID_READY_FOR_PICKUP'
	`, adminID, orderID)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrConflict
	}
	return nil
}

func (r *AdminRepository) CancelOrderByAdmin(ctx context.Context, orderID string) error {
	tx, err := r.db.BeginTx(ctx, pgx.TxOptions{})
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	tag, err := tx.Exec(ctx, `
		UPDATE orders
		SET status = 'CANCELLED'
		WHERE id = $1::uuid AND status IN ('PENDING_PAYMENT', 'PAID_READY_FOR_PICKUP')
	`, orderID)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrConflict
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

func (r *AdminRepository) UpdateStoreInfo(ctx context.Context, req model.UpdateStoreInfoRequest) (*model.StoreInfo, error) {
	var s model.StoreInfo
	err := r.db.QueryRow(ctx, `
		UPDATE store_settings
		SET store_name = $1, address = $2, operating_hours = $3,
		    whatsapp_number = $4, pickup_instructions = $5
		WHERE id = 1
		RETURNING store_name, address, operating_hours, whatsapp_number, pickup_instructions
	`,
		strings.TrimSpace(req.StoreName),
		strings.TrimSpace(req.Address),
		strings.TrimSpace(req.OperatingHours),
		strings.TrimSpace(req.WhatsAppNumber),
		strings.TrimSpace(req.PickupInstructions),
	).Scan(&s.StoreName, &s.Address, &s.OperatingHours, &s.WhatsAppNumber, &s.PickupInstructions)
	if err != nil {
		return nil, err
	}
	s.PickupTimes = model.DefaultPickupTimes()
	return &s, nil
}
