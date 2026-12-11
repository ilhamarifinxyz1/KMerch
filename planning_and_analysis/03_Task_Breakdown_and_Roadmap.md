# Task Breakdown & Roadmap SDLC — KMerch

Dokumen ini membagi pengerjaan KMerch secara bertahap (**step-by-step, fitur-by-fitur**) mengikuti alur SDLC agar mudah dipantau, diuji, dan didokumentasikan di setiap fase.

---

## Fase 1: Planning & Analysis (`planning_and_analysis/`)
- [x] Inisialisasi Git & koneksi ke repository GitHub (`ilhamarifinxyz1/KMerch`).
- [x] Pembuatan `README.md` root & `.gitignore`.
- [x] `01_PRD.md` — Product Requirements Document & Aturan Bisnis.
- [x] `02_User_Stories_and_Flows.md` — User Stories, Acceptance Criteria, & Mermaid Flows.
- [x] `03_Task_Breakdown_and_Roadmap.md` — Pembagian tugas fitur-per-fitur.
- [x] `04_Initial_Seed_Data_Spec.md` — Spesifikasi data awal 3 kucing (Caca, Cici, Adi) & profil toko.
- [x] **Sign-off Klien** untuk masuk ke Fase 2 (Design).

---

## Fase 2: System & UI Design (`design/`)
- [x] `01_System_Architecture.md` — Diagram arsitektur (React Cloudflare ↔ Go Backend Container ↔ Supabase PostgreSQL/Storage ↔ Midtrans Snap).
- [x] `02_Database_ERD.md` — Skema tabel (`cats`, `orders`, `order_items`, `admins`, `store_settings`), indeks, constraint stok unik, & relasi.
- [x] `03_API_Contract.md` — Daftar lengkap endpoint REST API publik, webhook Midtrans, dan endpoint Admin (method, path, payload, status code).
- [x] `04_UI_UX_Wireframe_Spec.md` — Struktur halaman, sistem desain (warna dari logo KMerch, tipografi, komponen kartu kucing, layout nota cetak/PDF).
- [x] **Desain UI di Figma** — [KMerch — UI Design System & MVP Screens](https://www.figma.com/design/LDceDPSGpnFJJndKAe252O) (Design System + 5 Desktop 1440px + 2 Mobile 390px).
- [x] **Sign-off Klien** untuk masuk ke Fase 3 (Development).

---

## Fase 3: Development (`development/`) — Fitur per Fitur

### Milestone 3.1: Pondasi Project & Database
- [x] Setup struktur `development/backend` (Go + Chi + pgx/v5 + `.env.example` + `Dockerfile`).
- [x] Setup struktur `development/frontend` (React + Vite + TypeScript + Tailwind CSS v4 + Design Tokens KMerch).
- [x] Konversi/optimasi aset awal dari `101/` (logo + foto Caca, Cici, Adi) ke `.webp` untuk kebutuhan web.
- [x] Migrasi schema PostgreSQL di Supabase + bucket Storage `cat-photos` + *seeding* data awal (Caca, Cici, Adi, info toko, dan script seed Admin).

### Milestone 3.2: Fitur Katalog, Pencarian, Filter & Profil Kucing
- [x] Backend: Endpoint `GET /api/v1/cats` (search, filter ras, preset harga/usia, status, sort) & `GET /api/v1/cats/{idOrSlug}`.
- [x] Backend: Endpoint `GET /api/v1/store-info` (alamat, jam operasional, dan daftar jam pickup spesifik).
- [x] Frontend: Halaman Beranda/Katalog Kucing dengan kartu responsif, search bar real-time (debounce 300ms + URL query sync), preset filter, dan sort.
- [x] Frontend: Halaman Detail Profil Kucing (galeri multi-foto, info lengkap vaksinasi/temperamen, status ketersediaan, dan tombol tambah ke keranjang `localStorage`).

### Milestone 3.3: Fitur Keranjang, Guest Checkout & Midtrans Snap
- [x] Backend: Endpoint `POST /api/v1/orders` dengan *database transaction* (`SELECT ... FOR UPDATE`), *booking lock* 30 menit (`RESERVED`), pembuatan Kode Pesanan unik (`KM-YYYYMMDD-XXXX`), validasi jadwal pickup, dan integrasi Midtrans Snap (+ `PAYMENT_MODE=mock`).
- [x] Backend: Endpoint webhook `POST /api/v1/webhooks/midtrans` (verifikasi SHA-512 `signature_key`, update status `PAID_READY_FOR_PICKUP`/`EXPIRED`/`CANCELLED`, dan sinkronisasi status kucing `SOLD`/`AVAILABLE`).
- [x] Backend: *Background worker* (`expiry_worker.go`) rilis otomatis kucing setiap 1 menit jika `expires_at` terlewati.
- [x] Frontend: Halaman **Checkout** (form Nama, WA, Email opsional, Tanggal Pengambilan otomatis 7 hari ke depan, Jam Pengambilan spesifik `09:00`–`18:00 WIB` + buffer 1 jam hari ini) + integrasi Midtrans Snap Popup & mode simulasi Mock.

### Milestone 3.4: Fitur Lacak Pesanan & Nota Pembayaran
- [x] Backend: Endpoint `GET /api/v1/orders/{orderCode}` (status real-time + auto-sync Midtrans Status API, token Snap untuk lanjut bayar, dan detail lengkap untuk Nota).
- [x] Frontend: Halaman **Lacak Pesanan** (`/track` dengan pencarian Kode Pesanan + riwayat lokal `localStorage`) & Halaman **Nota Pembayaran Resmi** (`/orders/:orderCode` dengan countdown real-time `MM:SS`, tombol Refresh Status, Timeline 3 langkah, Salin Kode, dan `@media print` bersih untuk **Cetak / Simpan PDF**).

### Milestone 3.5: Fitur Halaman Admin
- [x] Backend: Auth Admin (`POST /api/v1/admin/login` dengan JWT + `bcrypt`) & middleware otorisasi.
- [x] Backend: CRUD Kucing (`POST/PUT/DELETE /api/v1/admin/cats`) + validasi batas nominal Midtrans + endpoint upload foto ke Supabase Storage (`POST /api/v1/admin/upload`).
- [x] Backend: Manajemen Pesanan (`GET /api/v1/admin/orders`, `PATCH /api/v1/admin/orders/{id}/pickup` untuk konfirmasi sudah diambil, `PATCH /api/v1/admin/orders/{id}/cancel`).
- [x] Backend: Update Info Toko (`PUT /api/v1/admin/store-info`).
- [x] Frontend: Halaman Login Admin (`/admin/login`), Dashboard Ringkasan (`/admin`), Manajemen Katalog Kucing (form + upload gambar), Manajemen Pesanan (cari Kode Pesanan & tombol Konfirmasi Ambil), dan Pengaturan Info Toko.

---

## Fase 4: Testing & QA (`testing/`)
- [x] Unit & integration test di `development/backend` (validasi jadwal pickup, SHA-512 Midtrans, JWT middleware, batas nominal Rp 99,99M, & *concurrency test* live anti *double-booking*) serta Vitest di `development/frontend`.
- [x] `01_Test_Plan_and_Cases.md` — Skenario uji end-to-end (Katalog → Checkout → Simulasi Midtrans Sandbox → Nota → Pickup Admin).
- [x] `02_UAT_Report_and_Bug_Log.md` — Hasil pengujian bersama klien & pencatatan perbaikan bug.

---

## Fase 5: Deployment (`deployment/`)
- [x] `render.yaml`, `development/frontend/wrangler.jsonc`, & `.github/workflows/ci.yml` — Konfigurasi Render Blueprint, Cloudflare Workers Static Assets, dan GitHub Actions CI.
- [x] `01_Deployment_Guide.md` — Panduan setup Supabase, Midtrans, deploy Frontend React ke Cloudflare, dan deploy Backend Go ke Render.
- [x] `02_Release_Notes_v1.0.md` — Catatan rilis MVP v1.0.0.

---

## Fase 6: Maintenance (`maintenance/`)
- [x] `01_Admin_Operation_Guide.md` — Panduan penggunaan harian bagi pemilik toko KMerch.
- [x] `02_Runbook_and_Troubleshooting.md` — Panduan mengaktifkan ulang backend + tunnel, penanganan insiden umum, rotasi secret, dan backup DB.
- [x] `03_Changelog_and_Backlog.md` — Riwayat versi `v1.0.0` & daftar fitur Post-MVP (hosting permanen, Midtrans Production, notifikasi WA/Email, *pet delivery*, dll.).
