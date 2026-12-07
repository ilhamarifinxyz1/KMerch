package repository

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/ilhamarifinxyz1/kmerch-backend/internal/model"
)

var ErrNotFound = errors.New("record not found")

type CatRepository struct {
	db *pgxpool.Pool
}

func NewCatRepository(db *pgxpool.Pool) *CatRepository {
	return &CatRepository{db: db}
}

func (r *CatRepository) List(ctx context.Context, f model.CatFilter) ([]model.Cat, error) {
	var conditions []string
	var args []any
	argIdx := 1

	if q := strings.TrimSpace(f.Query); q != "" {
		conditions = append(conditions, fmt.Sprintf("(name ILIKE $%d OR breed ILIKE $%d OR fur_color ILIKE $%d)", argIdx, argIdx, argIdx))
		args = append(args, "%"+q+"%")
		argIdx++
	}
	if b := strings.TrimSpace(f.Breed); b != "" && !strings.EqualFold(b, "ALL") {
		conditions = append(conditions, fmt.Sprintf("LOWER(breed) = LOWER($%d)", argIdx))
		args = append(args, b)
		argIdx++
	}
	if s := strings.ToUpper(strings.TrimSpace(f.Status)); s != "" && s != "ALL" {
		conditions = append(conditions, fmt.Sprintf("status = $%d", argIdx))
		args = append(args, s)
		argIdx++
	}
	if f.MinPrice != nil {
		conditions = append(conditions, fmt.Sprintf("price_idr >= $%d", argIdx))
		args = append(args, *f.MinPrice)
		argIdx++
	}
	if f.MaxPrice != nil {
		conditions = append(conditions, fmt.Sprintf("price_idr <= $%d", argIdx))
		args = append(args, *f.MaxPrice)
		argIdx++
	}
	if f.MinAge != nil {
		conditions = append(conditions, fmt.Sprintf("age_months >= $%d", argIdx))
		args = append(args, *f.MinAge)
		argIdx++
	}
	if f.MaxAge != nil {
		conditions = append(conditions, fmt.Sprintf("age_months <= $%d", argIdx))
		args = append(args, *f.MaxAge)
		argIdx++
	}

	whereClause := ""
	if len(conditions) > 0 {
		whereClause = "WHERE " + strings.Join(conditions, " AND ")
	}

	orderBy := `
		ORDER BY
			CASE status WHEN 'AVAILABLE' THEN 0 WHEN 'RESERVED' THEN 1 ELSE 2 END ASC,
			created_at ASC
	`
	switch f.Sort {
	case "price_asc":
		orderBy = "ORDER BY price_idr ASC, created_at ASC"
	case "price_desc":
		orderBy = "ORDER BY price_idr DESC, created_at ASC"
	case "age_asc":
		orderBy = "ORDER BY age_months ASC, created_at ASC"
	}

	query := fmt.Sprintf(`
		SELECT
			id::text, name, slug, breed, age_months, gender, fur_color,
			temperament, health_vaccination, description, price_idr,
			status, reserved_until, primary_photo_url, COALESCE(gallery_urls, '{}'),
			created_at, updated_at
		FROM cats
		%s
		%s
	`, whereClause, orderBy)

	rows, err := r.db.Query(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	cats := make([]model.Cat, 0)
	for rows.Next() {
		var c model.Cat
		if err := rows.Scan(
			&c.ID, &c.Name, &c.Slug, &c.Breed, &c.AgeMonths, &c.Gender, &c.FurColor,
			&c.Temperament, &c.HealthVaccination, &c.Description, &c.PriceIDR,
			&c.Status, &c.ReservedUntil, &c.PrimaryPhotoURL, &c.GalleryURLs,
			&c.CreatedAt, &c.UpdatedAt,
		); err != nil {
			return nil, err
		}
		if c.GalleryURLs == nil {
			c.GalleryURLs = []string{}
		}
		cats = append(cats, c)
	}
	return cats, rows.Err()
}

func (r *CatRepository) GetByIDOrSlug(ctx context.Context, idOrSlug string) (*model.Cat, error) {
	query := `
		SELECT
			id::text, name, slug, breed, age_months, gender, fur_color,
			temperament, health_vaccination, description, price_idr,
			status, reserved_until, primary_photo_url, COALESCE(gallery_urls, '{}'),
			created_at, updated_at
		FROM cats
		WHERE slug = $1 OR id::text = $1
		LIMIT 1
	`
	var c model.Cat
	err := r.db.QueryRow(ctx, query, idOrSlug).Scan(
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
	if c.GalleryURLs == nil {
		c.GalleryURLs = []string{}
	}
	return &c, nil
}

func (r *CatRepository) ListBreeds(ctx context.Context) ([]string, error) {
	rows, err := r.db.Query(ctx, `SELECT DISTINCT breed FROM cats ORDER BY breed ASC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	breeds := make([]string, 0)
	for rows.Next() {
		var b string
		if err := rows.Scan(&b); err != nil {
			return nil, err
		}
		breeds = append(breeds, b)
	}
	return breeds, rows.Err()
}

func (r *CatRepository) GetStoreInfo(ctx context.Context) (*model.StoreInfo, error) {
	var s model.StoreInfo
	err := r.db.QueryRow(ctx, `
		SELECT store_name, address, operating_hours, whatsapp_number, pickup_instructions
		FROM store_settings
		WHERE id = 1
	`).Scan(&s.StoreName, &s.Address, &s.OperatingHours, &s.WhatsAppNumber, &s.PickupInstructions)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	s.PickupTimes = model.DefaultPickupTimes()
	return &s, nil
}
