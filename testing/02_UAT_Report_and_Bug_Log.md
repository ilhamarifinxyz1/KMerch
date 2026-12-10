# UAT Report & Bug Log — KMerch MVP (v1.0)

| Atribut | Detail |
| :--- | :--- |
| **Tanggal Eksekusi** | 2026-12-09 |
| **Lingkungan Uji** | Lokal (`localhost:5173` & `localhost:8080`) + Supabase (`ycgyuffoiggihuwyklra`, PostgreSQL 17) + Midtrans Sandbox |
| **Status Keseluruhan** | **PASS — Siap Lanjut ke Tahap 5 (Deployment)** |

---

## 1. Hasil Automated Testing (Terverifikasi 2026-12-09)

### 1.1 Backend Go (`go test -v ./...` dengan `RUN_DB_INTEGRATION_TESTS=1`)
| Paket | Test Suite | Hasil | Durasi |
| :--- | :--- | :--- | :--- |
| `internal/handler` | `TestValidatePickupSchedule` (8 subtest), `TestMapMidtransStatus`, `TestValidateUpsertCatPriceLimit` | **PASS** | 2.25s |
| `internal/middleware` | `TestRequireAdminJWT` (3 subtest: no header, wrong secret, valid token + context injection) | **PASS** | 1.85s |
| `internal/repository` | `TestConcurrentCheckoutAntiDoubleBooking` (uji live ke Supabase PostgreSQL 17: 2 checkout paralel → 1 sukses, 1 `CatUnavailableError`) | **PASS** | 3.67s |
| `internal/service` | `TestMidtransVerifySignature` (3 subtest SHA-512), `TestMidtransFallbackSignatureKey`, `TestMidtransMockSnapMode` | **PASS** | 2.16s |

### 1.2 Frontend React (`npm test && npm run build`)
| Pemeriksaan | Hasil | Detail |
| :--- | :--- | :--- |
| `vitest run` (`src/lib/format.test.ts`) | **PASS (4/4)** | Pemformatan Rupiah (termasuk nominal Rp 99 miliar) & pemformatan usia (`Bulan`, `Tahun`, `Thn Bln`). |
| `tsc -b` (TypeScript Strict) | **PASS** | 0 error. |
| `vite build` (Production Bundle) | **PASS** | `dist/assets/index-*.js` (102.81 kB gzip) + `index-*.css` (6.29 kB gzip), built in 11.46s. |

---

## 2. Ringkasan Hasil UAT (User Acceptance Testing) Bersama Klien

| Area Uji | Bukti / Catatan Pengujian Nyata | Status |
| :--- | :--- | :--- |
| **Katalog, Filter & Profil** | Caca, Cici, Adi, dan Midas tampil sesuai palet 60-30-10 Figma; filter real-time & URL query string berjalan mulus. | **PASS** |
| **Checkout & Midtrans Snap** | Pembelian **Adi** (`KM-20261207-QKML`, Rp 350.000) berhasil dibayar via QRIS di Midtrans Sandbox Simulator; status otomatis berubah `PAID_READY_FOR_PICKUP` & Adi menjadi `SOLD`. | **PASS** |
| **Uji Batas Nominal Midtrans** | Checkout **Midas** seharga Rp 1 triliun ditolak Midtrans (`gross_amount <= 99999999999`) dan *compensating rollback* mengembalikan Midas ke `AVAILABLE`; setelah diubah ke Rp 99 miliar, checkout berhasil. | **PASS** |
| **Lacak Pesanan & Nota PDF** | Halaman `/track` dan `/orders/:orderCode` menampilkan status terkini, riwayat lokal, timeline 3 langkah, dan cetak/PDF bersih. | **PASS** |
| **Halaman Admin** | Login JWT (`/admin/login`) berhasil, seluruh pesanan tercatat rapi di Dashboard Admin, CRUD kucing & pengaturan toko berfungsi. | **PASS** |

---

## 3. Bug & Temuan yang Ditemukan serta Diselesaikan (Bug Log)

| ID | Tanggal | Temuan / Masalah | Akar Masalah | Solusi & Verifikasi | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **BUG-01** | 2026-12-07 | Status pesanan di `localhost` tetap `Menunggu Pembayaran` setelah bayar di Midtrans Simulator | Server Midtrans tidak dapat mengirim HTTP webhook langsung ke `localhost:8080` tanpa tunnel | Ditambahkan **Auto-Sync Midtrans Status API** (*server-to-server* `GET /v2/{code}/status`) di `GetOrderByCode`. Diverifikasi langsung pada `KM-20261207-QKML` (berubah ke `PAID_READY_FOR_PICKUP`). | **Closed** |
| **BUG-02** | 2026-12-07 | Format kredensial Midtrans terbaru memisahkan *Server Key* dan *Signature Secret Key* | UI Midtrans baru menerbitkan key terpisah tanpa prefix `SB-` | Ditambahkan variabel opsional `MIDTRANS_SIGNATURE_KEY` di `config.go` & `midtrans.go` dengan fallback otomatis ke `MIDTRANS_SERVER_KEY`. Terverifikasi di unit test. | **Closed** |
| **BUG-03** | 2026-12-07 | Input harga > Rp 99,99 miliar memicu error 400 dari Midtrans | Limit resmi `gross_amount` Midtrans adalah `99.999.999.999` | Ditambahkan validasi batas maksimal harga di backend Admin (`validateUpsertCat`) & form input Admin (`max={99999999999}`), ditambah *compensating rollback* yang terverifikasi. | **Closed** |
| **SEC-01** | 2026-12-08 | File `101/payforKMerch_api_key.txt` sempat ter-commit pada M3.3 | File teks API key diletakkan di folder `101/` yang belum masuk `.gitignore` | Dihapus dari tracking Git (`89180e3`), pola `*api_key*.txt` & `*secret*.txt` ditambahkan ke `.gitignore`, dan klien diimbau rotasi key Sandbox. | **Closed** |

---

## 4. Keputusan Go / No-Go Menuju Tahap 5 (Deployment)

- **Keputusan**: **GO** (Seluruh automated test lulus 100%, tidak ada bug kritis terbuka).
- **Catatan Pra-Go-Live**: Data uji coba di Supabase (pesanan tes Adi & kucing Midas) dibiarkan sementara sebagai arsip UAT dan akan dibersihkan/reset saat proses *Go-Live* di Tahap 5 (Deployment).
