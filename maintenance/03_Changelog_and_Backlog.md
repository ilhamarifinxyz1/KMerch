# Changelog & Post-MVP Backlog — KMerch

---

## 1. Changelog

### `v1.0.0` (2026-12-12) — Initial MVP Release
Rilis perdana **KMerch** yang menyelesaikan seluruh 6 tahap SDLC (*Planning → Design → Development → Testing → Deployment → Maintenance*):
- **Planning & Analysis**: PRD, 9 User Stories + Acceptance Criteria, Roadmap fitur-per-fitur, dan Spesifikasi Seed Data (Caca, Cici, Adi).
- **System & UI Design**: Arsitektur sistem, ERD PostgreSQL 5 tabel, REST API Contract, UI/UX Spec 60-30-10, dan **Figma Design System + 7 layar MVP** (`LDceDPSGpnFJJndKAe252O`).
- **Development (M3.1–M3.5)**:
  - Backend Go (`chi` + `pgx/v5`) + Supabase PostgreSQL 17 & Storage (`cat-photos`).
  - Frontend React + Vite + TypeScript + Tailwind CSS v4 dengan aset `.webp` teroptimasi.
  - Katalog, Search/Filter real-time (debounce 300ms + URL query sync), Profil multi-foto, Keranjang `localStorage` (stok unik).
  - Guest Checkout (Tanggal otomatis 7 hari + Jam bulat spesifik `09:00–18:00 WIB` dengan buffer 1 jam), *Booking Lock* 30 menit (`SELECT ... FOR UPDATE`), Midtrans Snap + Webhook SHA-512 + *Auto-Sync Status API* + *Expiry Worker*.
  - Halaman Lacak Pesanan (`/track`) + Nota Pembayaran Resmi cetak/PDF (`@media print`).
  - Dashboard Admin (`/admin`) dengan JWT + `bcrypt`, KPI cards, CRUD Kucing + Upload Foto, Verifikasi Pickup, dan Pengaturan Info Toko.
- **Testing & QA**: Go unit tests + Live Concurrency Test anti *double-booking* ke Supabase, Frontend Vitest + build check, Test Plan, dan UAT Report (semua *PASS*).
- **Deployment & Maintenance**: Live di Cloudflare Workers Static Assets (`https://kmerch.ia3001148.workers.dev/`), Cloudflare Tunnel untuk demo backend Go, Render Blueprint (`render.yaml`), GitHub Actions CI, Panduan Admin, dan Runbook.

---

## 2. Roadmap Pengembangan Lanjutan (Post-MVP Backlog)

Daftar prioritas fitur untuk iterasi **v1.1+** jika KMerch akan dikembangkan lebih lanjut ke skala produksi komersial:

| Prioritas | Fitur / Inisiatif | Nilai Bisnis & Catatan Teknis |
| :--- | :--- | :--- |
| **P0** | **Hosting Permanen Backend Go (24/7)** | Memindahkan Backend Go dari *Cloudflare Quick Tunnel* ke hosting container permanen (Render / Fly.io / VPS) dengan custom domain (mis. `api.kmerch.id`) agar online 24 jam tanpa menyalakan laptop. |
| **P0** | **Aktivasi Midtrans Production** | Verifikasi akun bisnis Midtrans, mengganti `MIDTRANS_IS_PRODUCTION=true`, dan mengganti `VITE_MIDTRANS_SNAP_URL` ke endpoint produksi Midtrans. |
| **P1** | **Notifikasi WhatsApp / Email Otomatis** | Mengirim Kode Pesanan, pengingat jadwal *pickup*, dan salinan Nota Pembayaran otomatis via WhatsApp API (Fonnte/Wablas) atau Email (Resend/SMTP). |
| **P1** | **Opsi Pengiriman Khusus Hewan (*Pet Delivery*)** | Menambahkan pilihan kurir khusus hewan (mis. kereta/mobil ber-AC khusus area Jabodetabek) beserta kalkulasi biaya kirim di halaman Checkout. |
| **P2** | **Akun Pembeli & Wishlist** | Fitur opsional login pembeli (Supabase Auth / Google OAuth) untuk menyimpan kucing favorit dan melihat riwayat transaksi lintas perangkat. |
| **P2** | **Laporan Penjualan & Ekspor CSV/Excel** | Menambahkan filter rentang tanggal omzet dan tombol unduh laporan transaksi bulanan di Dashboard Admin. |
