package model

import "time"

type Admin struct {
	ID           string    `json:"id"`
	Email        string    `json:"email"`
	FullName     string    `json:"full_name"`
	PasswordHash string    `json:"-"`
	CreatedAt    time.Time `json:"created_at"`
}

type AdminLoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type AdminDashboardStats struct {
	AvailableCats     int   `json:"available_cats"`
	ReservedCats      int   `json:"reserved_cats"`
	SoldCats          int   `json:"sold_cats"`
	PendingOrders     int   `json:"pending_orders"`
	ReadyPickupOrders int   `json:"ready_pickup_orders"`
	CompletedOrders   int   `json:"completed_orders"`
	TotalRevenueIDR   int64 `json:"total_revenue_idr"`
}

type UpsertCatRequest struct {
	Name              string   `json:"name"`
	Breed             string   `json:"breed"`
	AgeMonths         int      `json:"age_months"`
	Gender            string   `json:"gender"`
	FurColor          string   `json:"fur_color"`
	Temperament       string   `json:"temperament"`
	HealthVaccination string   `json:"health_vaccination"`
	Description       string   `json:"description"`
	PriceIDR          int64    `json:"price_idr"`
	Status            string   `json:"status"`
	PrimaryPhotoURL   string   `json:"primary_photo_url"`
	GalleryURLs       []string `json:"gallery_urls"`
}

type UpdateStoreInfoRequest struct {
	StoreName          string `json:"store_name"`
	Address            string `json:"address"`
	OperatingHours     string `json:"operating_hours"`
	WhatsAppNumber     string `json:"whatsapp_number"`
	PickupInstructions string `json:"pickup_instructions"`
}
