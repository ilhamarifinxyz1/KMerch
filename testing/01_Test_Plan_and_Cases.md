# Test Plan & Test Cases — KMerch MVP (v1.0)

| Atribut | Detail |
| :--- | :--- |
| **Versi Dokumen** | 1.0 |
| **Tanggal** | 2026-12-09 |
| **Lingkup Uji** | Frontend React + Backend Go (`chi` + `pgx/v5`) + PostgreSQL/Storage Supabase + Midtrans Snap Sandbox |

---

## 1. Strategi Pengujian

1. **Automated Unit & Integration Testing (Backend Go — `go test -v ./...`)**:
   - Verifikasi *signature* webhook **SHA-512** Midtrans (`MIDTRANS_SIGNATURE_KEY` & fallback `MIDTRANS_SERVER_KEY`).
   - Validasi jadwal pengambilan (*Store Pickup*): batas hari ini s.d. 7 hari ke depan, jam bulat `09:00–18:00 WIB`, penolakan format rentang waktu & tanggal kedaluwarsa.
   - Pemetaan status transaksi Midtrans (`settlement`, `capture`, `expire`, `cancel`, `deny`, `pending`).
   - Validasi batas nominal maksimum Midtrans (`<= Rp 99.999.999.999`).
   - Keamanan middleware **JWT Admin** (tolak tanpa token, tolak secret salah, terima token valid & injeksi `admin_id`).
   - **Concurrency Integration Test** (`TestConcurrentCheckoutAntiDoubleBooking`): 2 goroutine checkout bersamaan untuk 1 kucing yang sama → wajib menghasilkan tepat **1 berhasil** dan **1 `409 Conflict` (`CatUnavailableError`)**.
2. **Automated Frontend Testing (Vitest & Build Verification — `npm test && npm run build`)**:
   - Unit test helper pemformatan harga Rupiah (hingga Rp 99 miliar) dan usia kucing.
   - Type-checking ketat TypeScript (`tsc -b`) dan production bundle (`vite build`).
3. **End-to-End Manual QA & UAT (User Acceptance Testing)**:
   - Pengujian alur nyata bersama klien di browser lokal terhubung ke Supabase & Midtrans Sandbox.

---

## 2. Matriks Kasus Uji (Test Cases)

| ID | Modul / User Story | Skenario Uji | Ekspektasi Hasil | Jenis |
| :--- | :--- | :--- | :--- | :--- |
| **TC-01** | Katalog (US-01) | Buka `/` dengan data awal Caca, Cici, Adi | Kartu kucing tampil dengan foto WebP, ras, usia, harga Rupiah, dan badge status (`Tersedia`/`Terjual`) | Manual / UAT |
| **TC-02** | Search & Filter (US-02) | Cari `"Persia"`, filter harga/usia, toggle "Hanya Tersedia", lalu refresh browser | Hasil tersaring real-time (debounce 300ms), parameter tersimpan di URL query string, tombol Reset mengembalikan semua data | Manual / UAT |
| **TC-03** | Profil Kucing (US-03) | Buka `/cats/caca-persia` | Foto, ras, usia, gender, warna bulu, temperamen, riwayat vaksinasi, dan info Store Pickup tampil lengkap | Manual / UAT |
| **TC-04** | Keranjang Unik (US-04) | Tambahkan Caca ke keranjang lalu reload halaman | Badge `Keranjang (1)` persisten di `localStorage`; satu kucing tidak bisa ditambahkan 2 kali | Manual / UAT |
| **TC-05** | Validasi Jadwal Pickup (US-05) | Submit tanggal kemarin, H+8, jam `08:00 WIB`, atau format rentang `13:00 - 15:00 WIB` | Ditolak dengan `400 Bad Request` (`INVALID_PICKUP_SCHEDULE`) | Automated (Go) |
| **TC-06** | Anti Double-Booking (US-05) | 2 request checkout bersamaan untuk 1 kucing `AVAILABLE` | Tepat 1 order berhasil (`201 Created`, kucing → `RESERVED` 30 menit) & 1 ditolak (`409 Conflict`) | Automated (Go DB Concurrency) |
| **TC-07** | Midtrans Snap & Limit (US-05) | Checkout nominal Rp 350.000 (Adi), Rp 99 Miliar (Midas), dan Rp 1 Triliun (over-limit) | Rp 350rb & Rp 99M membuka Midtrans Snap Sandbox; Rp 1T ditolak & *compensating rollback* mengembalikan kucing ke `AVAILABLE` | UAT + Automated |
| **TC-08** | Webhook SHA-512 & Auto-Sync (US-05/06) | Verifikasi signature valid/tampered + pembayaran QRIS di Midtrans Simulator lalu refresh `/orders/:code` | Signature palsu ditolak (`403`); pembayaran valid otomatis mengubah status order → `PAID_READY_FOR_PICKUP` & kucing → `SOLD` | Automated + UAT |
| **TC-09** | Lacak Pesanan & Nota PDF (US-06) | Buka `/track`, klik riwayat lokal / ketik `KM-20261207-QKML`, klik Cetak/PDF | Status terkini, timeline 3 langkah, dan Nota bersih tampil rapi (`@media print` menyembunyikan Navbar/Footer/tombol) | Manual / UAT |
| **TC-10** | Keamanan Admin JWT (US-07) | Akses `/api/v1/admin/dashboard` tanpa token atau token invalid | Ditolak `401 Unauthorized`; login valid menghasilkan JWT 24 jam | Automated + UAT |
| **TC-11** | Admin CRUD & Pickup (US-08/09) | Login `/admin/login`, lihat daftar pesanan, klik "Konfirmasi Sudah Diambil", tambah/edit kucing | Status pesanan berubah menjadi `COMPLETED` dengan timestamp `picked_up_at`; kucing dengan transaksi tidak bisa dihapus permanen (`409`) | Manual / UAT |

---

## 3. Cara Menjalankan Automated Tests

### Backend Go
```powershell
cd development/backend
# Unit tests (tanpa koneksi DB)
go test -v ./...

# Termasuk Concurrency Integration Test ke Supabase (membutuhkan DATABASE_URL di .env)
$env:RUN_DB_INTEGRATION_TESTS="1"
go test -v ./...
```

### Frontend React
```powershell
cd development/frontend
npm test
npm run build
```
