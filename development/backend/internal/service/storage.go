package service

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"io"
	"net/http"
	"path/filepath"
	"strings"
	"time"

	"github.com/ilhamarifinxyz1/kmerch-backend/internal/config"
)

type StorageService struct {
	supabaseURL string
	serviceKey  string
	bucket      string
	httpClient  *http.Client
}

func NewStorageService(cfg *config.Config) *StorageService {
	return &StorageService{
		supabaseURL: strings.TrimRight(strings.TrimSpace(cfg.SupabaseURL), "/"),
		serviceKey:  strings.TrimSpace(cfg.SupabaseServiceKey),
		bucket:      cfg.SupabaseStorageBucket,
		httpClient:  &http.Client{Timeout: 20 * time.Second},
	}
}

func (s *StorageService) UploadCatPhoto(ctx context.Context, filename, contentType string, data []byte) (string, error) {
	if s.supabaseURL == "" || s.serviceKey == "" || strings.Contains(s.serviceKey, "your-supabase") {
		return "", errors.New("SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi di .env")
	}

	ext := strings.ToLower(filepath.Ext(filename))
	switch ext {
	case ".webp", ".jpg", ".jpeg", ".png":
	default:
		return "", errors.New("format gambar harus .webp, .jpg, .jpeg, atau .png")
	}

	if contentType == "" {
		switch ext {
		case ".webp":
			contentType = "image/webp"
		case ".png":
			contentType = "image/png"
		default:
			contentType = "image/jpeg"
		}
	}

	objectName := fmt.Sprintf("cat-%d%s", time.Now().UnixNano(), ext)
	uploadURL := fmt.Sprintf("%s/storage/v1/object/%s/%s", s.supabaseURL, s.bucket, objectName)

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, uploadURL, bytes.NewReader(data))
	if err != nil {
		return "", err
	}
	req.Header.Set("Authorization", "Bearer "+s.serviceKey)
	req.Header.Set("apikey", s.serviceKey)
	req.Header.Set("Content-Type", contentType)
	req.Header.Set("x-upsert", "true")

	resp, err := s.httpClient.Do(req)
	if err != nil {
		return "", fmt.Errorf("gagal mengunggah ke Supabase Storage: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		body, _ := io.ReadAll(resp.Body)
		return "", fmt.Errorf("supabase storage error (%d): %s", resp.StatusCode, string(body))
	}

	publicURL := fmt.Sprintf("%s/storage/v1/object/public/%s/%s", s.supabaseURL, s.bucket, objectName)
	return publicURL, nil
}
