package middleware

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestRequireAdminJWT(t *testing.T) {
	secret := "super-secret-test-key-minimum-32-chars"
	token, ttl, err := GenerateAdminToken(secret, "admin-uuid-123", "admin@kmerch.local")
	if err != nil {
		t.Fatalf("GenerateAdminToken failed: %v", err)
	}
	if ttl != 86400 {
		t.Fatalf("expected 24h ttl (86400s), got %d", ttl)
	}

	var capturedAdminID string
	protected := RequireAdmin(secret)(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		capturedAdminID = AdminIDFromContext(r.Context())
		w.WriteHeader(http.StatusOK)
	}))

	t.Run("rejects request without Authorization header", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/api/v1/admin/dashboard", nil)
		rec := httptest.NewRecorder()
		protected.ServeHTTP(rec, req)
		if rec.Code != http.StatusUnauthorized {
			t.Fatalf("expected 401, got %d", rec.Code)
		}
	})

	t.Run("rejects token signed with wrong secret", func(t *testing.T) {
		badToken, _, _ := GenerateAdminToken("different-secret-key", "admin-uuid-123", "admin@kmerch.local")
		req := httptest.NewRequest(http.MethodGet, "/api/v1/admin/dashboard", nil)
		req.Header.Set("Authorization", "Bearer "+badToken)
		rec := httptest.NewRecorder()
		protected.ServeHTTP(rec, req)
		if rec.Code != http.StatusUnauthorized {
			t.Fatalf("expected 401, got %d", rec.Code)
		}
	})

	t.Run("accepts valid token and injects admin_id", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/api/v1/admin/dashboard", nil)
		req.Header.Set("Authorization", "Bearer "+token)
		rec := httptest.NewRecorder()
		protected.ServeHTTP(rec, req)
		if rec.Code != http.StatusOK {
			t.Fatalf("expected 200, got %d", rec.Code)
		}
		if capturedAdminID != "admin-uuid-123" {
			t.Fatalf("expected admin-uuid-123 in context, got %q", capturedAdminID)
		}
	})
}
