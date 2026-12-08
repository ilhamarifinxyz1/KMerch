package model

import "time"

type CreateOrderRequest struct {
	CatIDs           []string `json:"cat_ids"`
	CustomerName     string   `json:"customer_name"`
	CustomerWhatsApp string   `json:"customer_whatsapp"`
	CustomerEmail    string   `json:"customer_email"`
	PickupDate       string   `json:"pickup_date"` // YYYY-MM-DD
	PickupTime       string   `json:"pickup_time"` // e.g. "14:00 WIB"
	Notes            string   `json:"notes"`
}

type OrderItem struct {
	ID               string `json:"id"`
	CatID            string `json:"cat_id"`
	CatNameSnapshot  string `json:"cat_name_snapshot"`
	CatBreedSnapshot string `json:"cat_breed_snapshot"`
	PriceIDRSnapshot int64  `json:"price_idr_snapshot"`
}

type Order struct {
	ID                    string      `json:"id"`
	OrderCode             string      `json:"order_code"`
	CustomerName          string      `json:"customer_name"`
	CustomerWhatsApp      string      `json:"customer_whatsapp"`
	CustomerEmail         string      `json:"customer_email,omitempty"`
	PickupDate            string      `json:"pickup_date"`
	PickupTime            string      `json:"pickup_time"`
	TotalAmountIDR        int64       `json:"total_amount_idr"`
	Status                string      `json:"status"`
	PaymentMode           string      `json:"payment_mode,omitempty"`
	MidtransSnapToken     string      `json:"midtrans_snap_token,omitempty"`
	MidtransRedirectURL   string      `json:"midtrans_redirect_url,omitempty"`
	MidtransTransactionID string      `json:"midtrans_transaction_id,omitempty"`
	MidtransPaymentType   string      `json:"midtrans_payment_type,omitempty"`
	ExpiresAt             time.Time   `json:"expires_at"`
	PaidAt                *time.Time  `json:"paid_at,omitempty"`
	PickedUpAt            *time.Time  `json:"picked_up_at,omitempty"`
	Notes                 string      `json:"notes,omitempty"`
	CreatedAt             time.Time   `json:"created_at"`
	Items                 []OrderItem `json:"items"`
	StoreInfo             *StoreInfo  `json:"store_info,omitempty"`
}

type MidtransNotification struct {
	OrderID           string `json:"order_id"`
	StatusCode        string `json:"status_code"`
	GrossAmount       string `json:"gross_amount"`
	SignatureKey      string `json:"signature_key"`
	TransactionID     string `json:"transaction_id"`
	TransactionStatus string `json:"transaction_status"`
	FraudStatus       string `json:"fraud_status"`
	PaymentType       string `json:"payment_type"`
}
