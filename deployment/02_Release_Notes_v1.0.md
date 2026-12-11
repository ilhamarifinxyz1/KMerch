# Release Notes — KMerch v1.0.0 (MVP)

| Atribut | Detail |
| :--- | :--- |
| **Versi Rilis** | `v1.0.0` (MVP) |
| **Tanggal Rilis** | 2026-12-11 |
| **Repository** | `https://github.com/ilhamarifinxyz1/KMerch.git` |
| **Figma Design** | [KMerch — UI Design System & MVP Screens](https://www.figma.com/design/LDceDPSGpnFJJndKAe252O) |

---

## Ringkasan Rilis

Rilis perdana **KMerch v1.0.0 (MVP)** menghadirkan platform web e-commerce khusus kucing peliharaan dengan identitas visual resmi 60-30-10 (*Pearl*, *Charcoal Blue*, *Merah Terakota*), profil kesehatan & vaksinasi transparan, pembayaran terintegrasi Midtrans Snap, Nota Pembayaran cetak/PDF, serta Dashboard Admin untuk operasional *Store Pickup*.

---

## Fitur Utama yang Dirilis

1. **Katalog, Pencarian, Filter & Profil Lengkap Kucing**
   - Katalog responsif Desktop & Mobile dengan foto teroptimasi `.webp` (Caca, Cici, Adi).
   - Pencarian real-time (*debounce* 300ms) + sinkronisasi URL query string, filter Ras, preset Harga & Usia, toggle *Hanya Tersedia*, dan pengurutan (*Sort*).
   - Halaman detail profil dengan dukungan galeri multi-foto, spesifikasi lengkap (ras, usia, gender, warna bulu, karakter/temperamen, riwayat vaksinasi), dan info lokasi *Store Pickup*.
2. **Keranjang Multi-Kucing, Checkout & Anti Double-Booking**
   - Keranjang tersimpan di `localStorage` dengan aturan stok unik (1 kucing = 1 ekor).
   - Form **Checkout** ramah pengguna (tanpa akun / *guest checkout*) dengan *date picker* otomatis 7 hari ke depan dan pilihan **Jam Pengambilan** spesifik per 1 jam (`09:00–18:00 WIB`, buffer minimal 1 jam untuk hari ini).
   - Transaksi PostgreSQL atomik (`SELECT ... FOR UPDATE`) + **Booking Lock 30 menit** + *background expiry worker* setiap 1 menit.
3. **Integrasi Midtrans Snap & Auto-Sync**
   - Pembayaran via **Midtrans Snap** (QRIS, VA, e-Wallet, Kartu) + opsi `PAYMENT_MODE=mock` untuk simulasi lokal.
   - Verifikasi webhook **SHA-512** (mendukung `MIDTRANS_SIGNATURE_KEY` terpisah maupun fallback `MIDTRANS_SERVER_KEY`) + *server-to-server Auto-Sync Status API*.
   - Validasi batas maksimum nominal Midtrans (`<= Rp 99.999.999.999`) + *compensating rollback* otomatis jika gateway gagal.
4. **Lacak Pesanan & Nota Pembayaran Resmi**
   - Halaman `/track` dengan pencarian Kode Pesanan (`KM-YYYYMMDD-XXXX`) dan daftar otomatis **Pesanan Terakhir di Perangkat Ini**.
   - Halaman `/orders/:orderCode` dengan *countdown* real-time `MM:SS`, tombol *Cek/Refresh Status*, *Timeline Progres 3 Langkah*, tombol *Salin Kode*, dan layout `@media print` bersih untuk **Cetak / Simpan PDF**.
5. **Halaman Admin (`/admin`)**
   - Login aman berbasis **JWT + bcrypt**.
   - Dashboard KPI ringkasan, CRUD Katalog Kucing + upload foto langsung ke **Supabase Storage** (`cat-photos`), Manajemen Pesanan & konfirmasi **Sudah Diambil di Toko**, serta Pengaturan Info Toko.
6. **Kualitas, QA & CI/CD**
   - Automated test suite Go (unit + live concurrency anti *double-booking* ke Supabase) & Frontend Vitest.
   - GitHub Actions CI (`.github/workflows/ci.yml`), Render Blueprint (`render.yaml`), dan Cloudflare Workers Static Assets (`wrangler.jsonc`).
