package model

import "time"

type Cat struct {
	ID                string     `json:"id"`
	Name              string     `json:"name"`
	Slug              string     `json:"slug"`
	Breed             string     `json:"breed"`
	AgeMonths         int        `json:"age_months"`
	Gender            string     `json:"gender"`
	FurColor          string     `json:"fur_color"`
	Temperament       string     `json:"temperament"`
	HealthVaccination string     `json:"health_vaccination"`
	Description       string     `json:"description"`
	PriceIDR          int64      `json:"price_idr"`
	Status            string     `json:"status"`
	ReservedUntil     *time.Time `json:"reserved_until,omitempty"`
	PrimaryPhotoURL   string     `json:"primary_photo_url"`
	GalleryURLs       []string   `json:"gallery_urls"`
	CreatedAt         time.Time  `json:"created_at"`
	UpdatedAt         time.Time  `json:"updated_at"`
}

type CatFilter struct {
	Query    string
	Breed    string
	Status   string
	MinPrice *int64
	MaxPrice *int64
	MinAge   *int
	MaxAge   *int
	Sort     string // default | price_asc | price_desc | age_asc
}

type StoreInfo struct {
	StoreName          string   `json:"store_name"`
	Address            string   `json:"address"`
	OperatingHours     string   `json:"operating_hours"`
	WhatsAppNumber     string   `json:"whatsapp_number"`
	PickupInstructions string   `json:"pickup_instructions"`
	PickupTimes        []string `json:"pickup_times"`
}

// DefaultPickupTimes returns specific 1-hour pickup times (09:00–18:00 WIB).
func DefaultPickupTimes() []string {
	return []string{
		"09:00 WIB",
		"10:00 WIB",
		"11:00 WIB",
		"12:00 WIB",
		"13:00 WIB",
		"14:00 WIB",
		"15:00 WIB",
		"16:00 WIB",
		"17:00 WIB",
		"18:00 WIB",
	}
}
