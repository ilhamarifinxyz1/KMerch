package handler

import (
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"strings"

	"github.com/go-chi/chi/v5"
	"golang.org/x/crypto/bcrypt"

	"github.com/ilhamarifinxyz1/kmerch-backend/internal/middleware"
	"github.com/ilhamarifinxyz1/kmerch-backend/internal/model"
	"github.com/ilhamarifinxyz1/kmerch-backend/internal/repository"
	"github.com/ilhamarifinxyz1/kmerch-backend/internal/service"
)

const maxMidtransGrossAmount int64 = 99999999999

type AdminHandler struct {
	adminRepo *repository.AdminRepository
	catRepo   *repository.CatRepository
	storage   *service.StorageService
	jwtSecret string
}

func NewAdminHandler(
	adminRepo *repository.AdminRepository,
	catRepo *repository.CatRepository,
	storage *service.StorageService,
	jwtSecret string,
) *AdminHandler {
	return &AdminHandler{
		adminRepo: adminRepo,
		catRepo:   catRepo,
		storage:   storage,
		jwtSecret: jwtSecret,
	}
}

func (h *AdminHandler) Login(w http.ResponseWriter, r *http.Request) {
	if h.adminRepo == nil {
		WriteError(w, http.StatusServiceUnavailable, "DB_NOT_CONFIGURED", "Database belum dikonfigurasi.")
		return
	}

	var req model.AdminLoginRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		WriteError(w, http.StatusBadRequest, "INVALID_JSON", "Format login tidak valid.")
		return
	}

	admin, err := h.adminRepo.FindAdminByEmail(r.Context(), req.Email)
	if errors.Is(err, repository.ErrNotFound) {
		WriteError(w, http.StatusUnauthorized, "INVALID_CREDENTIALS", "Email atau password Admin salah.")
		return
	}
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "DB_ERROR", "Gagal memverifikasi akun Admin.")
		return
	}

	if err := bcrypt.CompareHashAndPassword([]byte(admin.PasswordHash), []byte(req.Password)); err != nil {
		WriteError(w, http.StatusUnauthorized, "INVALID_CREDENTIALS", "Email atau password Admin salah.")
		return
	}

	token, expiresIn, err := middleware.GenerateAdminToken(h.jwtSecret, admin.ID, admin.Email)
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "TOKEN_ERROR", "Gagal membuat sesi login.")
		return
	}

	WriteJSON(w, http.StatusOK, map[string]any{
		"token":      token,
		"expires_in": expiresIn,
		"admin": map[string]string{
			"id":        admin.ID,
			"email":     admin.Email,
			"full_name": admin.FullName,
		},
	})
}

func (h *AdminHandler) Dashboard(w http.ResponseWriter, r *http.Request) {
	stats, err := h.adminRepo.GetDashboardStats(r.Context())
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "DB_ERROR", "Gagal memuat statistik dashboard.")
		return
	}
	WriteJSON(w, http.StatusOK, stats)
}

func (h *AdminHandler) ListCats(w http.ResponseWriter, r *http.Request) {
	cats, err := h.catRepo.List(r.Context(), model.CatFilter{Status: "ALL"})
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "DB_ERROR", "Gagal memuat daftar kucing.")
		return
	}
	WriteJSON(w, http.StatusOK, cats)
}

func validateUpsertCat(req model.UpsertCatRequest) error {
	if strings.TrimSpace(req.Name) == "" {
		return errors.New("nama kucing wajib diisi")
	}
	if strings.TrimSpace(req.Breed) == "" {
		return errors.New("ras kucing wajib diisi")
	}
	if req.AgeMonths < 1 {
		return errors.New("usia kucing minimal 1 bulan")
	}
	if req.Gender != "Jantan" && req.Gender != "Betina" {
		return errors.New("jenis kelamin harus Jantan atau Betina")
	}
	if req.PriceIDR <= 0 || req.PriceIDR > maxMidtransGrossAmount {
		return errors.New("harga kucing harus antara Rp 1 hingga Rp 99.999.999.999 (batas maksimum Midtrans)")
	}
	if strings.TrimSpace(req.PrimaryPhotoURL) == "" {
		return errors.New("foto utama kucing wajib diisi")
	}
	return nil
}

func (h *AdminHandler) CreateCat(w http.ResponseWriter, r *http.Request) {
	var req model.UpsertCatRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		WriteError(w, http.StatusBadRequest, "INVALID_JSON", "Format data kucing tidak valid.")
		return
	}
	if err := validateUpsertCat(req); err != nil {
		WriteError(w, http.StatusBadRequest, "VALIDATION_ERROR", err.Error())
		return
	}

	cat, err := h.adminRepo.CreateCat(r.Context(), req)
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "CREATE_CAT_FAILED", "Gagal menambahkan kucing baru.")
		return
	}
	WriteJSON(w, http.StatusCreated, cat)
}

func (h *AdminHandler) UpdateCat(w http.ResponseWriter, r *http.Request) {
	catID := chi.URLParam(r, "id")
	var req model.UpsertCatRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		WriteError(w, http.StatusBadRequest, "INVALID_JSON", "Format data kucing tidak valid.")
		return
	}
	if err := validateUpsertCat(req); err != nil {
		WriteError(w, http.StatusBadRequest, "VALIDATION_ERROR", err.Error())
		return
	}

	cat, err := h.adminRepo.UpdateCat(r.Context(), catID, req)
	if errors.Is(err, repository.ErrNotFound) {
		WriteError(w, http.StatusNotFound, "CAT_NOT_FOUND", "Kucing tidak ditemukan.")
		return
	}
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "UPDATE_CAT_FAILED", "Gagal memperbarui profil kucing.")
		return
	}
	WriteJSON(w, http.StatusOK, cat)
}

func (h *AdminHandler) DeleteCat(w http.ResponseWriter, r *http.Request) {
	catID := chi.URLParam(r, "id")
	err := h.adminRepo.DeleteCat(r.Context(), catID)
	if errors.Is(err, repository.ErrConflict) {
		WriteError(w, http.StatusConflict, "CAT_LINKED_TO_ORDER", "Kucing ini sudah memiliki riwayat pesanan sehingga tidak dapat dihapus permanen. Ubah statusnya saja.")
		return
	}
	if errors.Is(err, repository.ErrNotFound) {
		WriteError(w, http.StatusNotFound, "CAT_NOT_FOUND", "Kucing tidak ditemukan.")
		return
	}
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "DELETE_CAT_FAILED", "Gagal menghapus kucing.")
		return
	}
	WriteJSON(w, http.StatusOK, map[string]string{"deleted": catID})
}

func (h *AdminHandler) UploadPhoto(w http.ResponseWriter, r *http.Request) {
	if err := r.ParseMultipartForm(6 << 20); err != nil {
		WriteError(w, http.StatusBadRequest, "INVALID_UPLOAD", "Ukuran file maksimal 5 MB.")
		return
	}
	file, header, err := r.FormFile("file")
	if err != nil {
		WriteError(w, http.StatusBadRequest, "FILE_REQUIRED", "File gambar (field 'file') wajib disertakan.")
		return
	}
	defer file.Close()

	if header.Size > 5<<20 {
		WriteError(w, http.StatusBadRequest, "FILE_TOO_LARGE", "Ukuran file maksimal 5 MB.")
		return
	}

	data, err := io.ReadAll(io.LimitReader(file, (5<<20)+1))
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "READ_FAILED", "Gagal membaca file gambar.")
		return
	}

	url, err := h.storage.UploadCatPhoto(r.Context(), header.Filename, header.Header.Get("Content-Type"), data)
	if err != nil {
		WriteError(w, http.StatusBadGateway, "UPLOAD_FAILED", err.Error())
		return
	}

	WriteJSON(w, http.StatusCreated, map[string]string{"url": url})
}

func (h *AdminHandler) ListOrders(w http.ResponseWriter, r *http.Request) {
	status := r.URL.Query().Get("status")
	q := r.URL.Query().Get("q")
	orders, err := h.adminRepo.ListOrders(r.Context(), status, q)
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "DB_ERROR", "Gagal memuat daftar pesanan.")
		return
	}
	WriteJSON(w, http.StatusOK, orders)
}

func (h *AdminHandler) ConfirmPickup(w http.ResponseWriter, r *http.Request) {
	orderID := chi.URLParam(r, "id")
	adminID := middleware.AdminIDFromContext(r.Context())
	err := h.adminRepo.ConfirmOrderPickup(r.Context(), orderID, adminID)
	if errors.Is(err, repository.ErrConflict) {
		WriteError(w, http.StatusConflict, "INVALID_ORDER_STATE", "Hanya pesanan berstatus SIAP DIAMBIL yang dapat dikonfirmasi.")
		return
	}
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "PICKUP_CONFIRM_FAILED", "Gagal mengonfirmasi pengambilan.")
		return
	}
	WriteJSON(w, http.StatusOK, map[string]string{"status": "COMPLETED"})
}

func (h *AdminHandler) CancelOrder(w http.ResponseWriter, r *http.Request) {
	orderID := chi.URLParam(r, "id")
	err := h.adminRepo.CancelOrderByAdmin(r.Context(), orderID)
	if errors.Is(err, repository.ErrConflict) {
		WriteError(w, http.StatusConflict, "INVALID_ORDER_STATE", "Pesanan ini tidak dapat dibatalkan.")
		return
	}
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "CANCEL_FAILED", "Gagal membatalkan pesanan.")
		return
	}
	WriteJSON(w, http.StatusOK, map[string]string{"status": "CANCELLED"})
}

func (h *AdminHandler) UpdateStoreInfo(w http.ResponseWriter, r *http.Request) {
	var req model.UpdateStoreInfoRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		WriteError(w, http.StatusBadRequest, "INVALID_JSON", "Format info toko tidak valid.")
		return
	}
	if strings.TrimSpace(req.StoreName) == "" || strings.TrimSpace(req.Address) == "" {
		WriteError(w, http.StatusBadRequest, "VALIDATION_ERROR", "Nama toko dan alamat wajib diisi.")
		return
	}

	info, err := h.adminRepo.UpdateStoreInfo(r.Context(), req)
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "UPDATE_STORE_FAILED", "Gagal memperbarui info toko.")
		return
	}
	WriteJSON(w, http.StatusOK, info)
}
