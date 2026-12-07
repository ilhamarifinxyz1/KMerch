package handler

import (
	"context"
	"net/http"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

type HealthHandler struct {
	db *pgxpool.Pool
}

func NewHealthHandler(db *pgxpool.Pool) *HealthHandler {
	return &HealthHandler{db: db}
}

func (h *HealthHandler) Check(w http.ResponseWriter, r *http.Request) {
	dbStatus := "not_configured"
	if h.db != nil {
		ctx, cancel := context.WithTimeout(r.Context(), 3*time.Second)
		defer cancel()
		if err := h.db.Ping(ctx); err != nil {
			WriteError(w, http.StatusServiceUnavailable, "DB_UNAVAILABLE", "Database connection failed")
			return
		}
		dbStatus = "connected"
	}

	WriteJSON(w, http.StatusOK, map[string]string{
		"status":  "ok",
		"service": "kmerch-api",
		"db":      dbStatus,
	})
}
