package handler

import (
	"errors"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"

	"github.com/ilhamarifinxyz1/kmerch-backend/internal/model"
	"github.com/ilhamarifinxyz1/kmerch-backend/internal/repository"
)

type CatHandler struct {
	repo *repository.CatRepository
}

func NewCatHandler(repo *repository.CatRepository) *CatHandler {
	return &CatHandler{repo: repo}
}

func (h *CatHandler) ListCats(w http.ResponseWriter, r *http.Request) {
	if h.repo == nil {
		WriteError(w, http.StatusServiceUnavailable, "DB_NOT_CONFIGURED", "Database belum dikonfigurasi.")
		return
	}

	q := r.URL.Query()
	filter := model.CatFilter{
		Query:  q.Get("q"),
		Breed:  q.Get("breed"),
		Status: q.Get("status"),
		Sort:   q.Get("sort"),
	}

	if v := q.Get("min_price"); v != "" {
		if n, err := strconv.ParseInt(v, 10, 64); err == nil && n >= 0 {
			filter.MinPrice = &n
		}
	}
	if v := q.Get("max_price"); v != "" {
		if n, err := strconv.ParseInt(v, 10, 64); err == nil && n >= 0 {
			filter.MaxPrice = &n
		}
	}
	if v := q.Get("min_age"); v != "" {
		if n, err := strconv.Atoi(v); err == nil && n >= 0 {
			filter.MinAge = &n
		}
	}
	if v := q.Get("max_age"); v != "" {
		if n, err := strconv.Atoi(v); err == nil && n >= 0 {
			filter.MaxAge = &n
		}
	}

	cats, err := h.repo.List(r.Context(), filter)
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "DB_ERROR", "Gagal mengambil data katalog kucing.")
		return
	}

	breeds, _ := h.repo.ListBreeds(r.Context())

	WriteJSON(w, http.StatusOK, map[string]any{
		"cats":   cats,
		"breeds": breeds,
		"total":  len(cats),
	})
}

func (h *CatHandler) GetCatDetail(w http.ResponseWriter, r *http.Request) {
	if h.repo == nil {
		WriteError(w, http.StatusServiceUnavailable, "DB_NOT_CONFIGURED", "Database belum dikonfigurasi.")
		return
	}

	idOrSlug := chi.URLParam(r, "idOrSlug")
	cat, err := h.repo.GetByIDOrSlug(r.Context(), idOrSlug)
	if errors.Is(err, repository.ErrNotFound) {
		WriteError(w, http.StatusNotFound, "CAT_NOT_FOUND", "Profil kucing tidak ditemukan.")
		return
	}
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "DB_ERROR", "Gagal mengambil detail profil kucing.")
		return
	}

	WriteJSON(w, http.StatusOK, cat)
}

func (h *CatHandler) GetStoreInfo(w http.ResponseWriter, r *http.Request) {
	if h.repo == nil {
		WriteError(w, http.StatusServiceUnavailable, "DB_NOT_CONFIGURED", "Database belum dikonfigurasi.")
		return
	}

	info, err := h.repo.GetStoreInfo(r.Context())
	if errors.Is(err, repository.ErrNotFound) {
		WriteError(w, http.StatusNotFound, "STORE_INFO_NOT_FOUND", "Informasi toko belum tersedia.")
		return
	}
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "DB_ERROR", "Gagal mengambil informasi toko.")
		return
	}

	WriteJSON(w, http.StatusOK, info)
}
