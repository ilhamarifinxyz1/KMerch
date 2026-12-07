package main

import (
	"context"
	"log"

	"golang.org/x/crypto/bcrypt"

	"github.com/ilhamarifinxyz1/kmerch-backend/internal/config"
	"github.com/ilhamarifinxyz1/kmerch-backend/internal/database"
)

// Seed creates or updates the initial Admin account using ADMIN_INITIAL_EMAIL
// and ADMIN_INITIAL_PASSWORD from .env so passwords are never hardcoded in Git.
func main() {
	cfg := config.Load()
	if cfg.DatabaseURL == "" {
		log.Fatal("[seed] DATABASE_URL is required")
	}
	if cfg.AdminInitialPassword == "" {
		log.Fatal("[seed] ADMIN_INITIAL_PASSWORD is required in .env")
	}

	ctx := context.Background()
	db, err := database.Connect(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("[seed] database connect failed: %v", err)
	}
	defer db.Close()

	hash, err := bcrypt.GenerateFromPassword([]byte(cfg.AdminInitialPassword), bcrypt.DefaultCost)
	if err != nil {
		log.Fatalf("[seed] bcrypt failed: %v", err)
	}

	_, err = db.Exec(ctx, `
		INSERT INTO admins (email, full_name, password_hash)
		VALUES ($1, $2, $3)
		ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash
	`, cfg.AdminInitialEmail, "Admin KMerch", string(hash))
	if err != nil {
		log.Fatalf("[seed] failed to upsert admin: %v", err)
	}

	log.Printf("[seed] Admin account ready: %s", cfg.AdminInitialEmail)
}
