package config

import (
	"log"
	"os"

	"github.com/joho/godotenv"
)

type Config struct {
	Port                  string
	AppEnv                string
	FrontendURL           string
	DatabaseURL           string
	SupabaseURL           string
	SupabaseServiceKey    string
	SupabaseStorageBucket string
	JWTSecret             string
	AdminInitialEmail     string
	AdminInitialPassword  string
	PaymentMode           string
	MidtransIsProduction  bool
	MidtransServerKey     string
	MidtransSignatureKey  string
	MidtransClientKey     string
}

func Load() *Config {
	// Load .env if present (local development); ignore error in cloud containers
	if err := godotenv.Load(); err != nil {
		log.Println("[config] .env file not found, reading from process environment")
	}

	return &Config{
		Port:                  getEnv("PORT", "8080"),
		AppEnv:                getEnv("APP_ENV", "development"),
		FrontendURL:           getEnv("FRONTEND_URL", "http://localhost:5173"),
		DatabaseURL:           os.Getenv("DATABASE_URL"),
		SupabaseURL:           os.Getenv("SUPABASE_URL"),
		SupabaseServiceKey:    os.Getenv("SUPABASE_SERVICE_ROLE_KEY"),
		SupabaseStorageBucket: getEnv("SUPABASE_STORAGE_BUCKET", "cat-photos"),
		JWTSecret:             getEnv("JWT_SECRET", "dev-insecure-jwt-secret-change-in-prod"),
		AdminInitialEmail:     getEnv("ADMIN_INITIAL_EMAIL", "admin@kmerch.local"),
		AdminInitialPassword:  os.Getenv("ADMIN_INITIAL_PASSWORD"),
		PaymentMode:           getEnv("PAYMENT_MODE", "midtrans"),
		MidtransIsProduction:  getEnv("MIDTRANS_IS_PRODUCTION", "false") == "true",
		MidtransServerKey:     os.Getenv("MIDTRANS_SERVER_KEY"),
		MidtransSignatureKey:  os.Getenv("MIDTRANS_SIGNATURE_KEY"),
		MidtransClientKey:     os.Getenv("MIDTRANS_CLIENT_KEY"),
	}
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
