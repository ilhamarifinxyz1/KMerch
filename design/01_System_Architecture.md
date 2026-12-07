# System Architecture — KMerch

| Atribut | Detail |
| :--- | :--- |
| **Versi Dokumen** | 1.0 (MVP) |
| **Tanggal** | 2026-12-06 |
| **Status** | Draft — Menunggu Review Klien |

---

## 1. Ringkasan Arsitektur

KMerch menggunakan arsitektur **Decoupled SPA + REST API** yang dioptimalkan untuk dua kebutuhan utama:
1. **Dapat dijalankan sepenuhnya di lokal (*localhost*)** dengan setup minimal (Frontend Vite + Backend Go + koneksi Supabase).
2. **Siap produksi di Cloud** dengan memanfaatkan **Cloudflare** untuk distribusi frontend cepat dan reverse proxy, **Container Hosting** (Render / Fly.io / Railway) untuk menjalankan binary **Go**, **Supabase** untuk database PostgreSQL & penyimpanan gambar, serta **Midtrans Snap** untuk pembayaran.

```mermaid
flowchart TB
    subgraph Client["Browser Pengguna (Pembeli & Admin)"]
        FE["React SPA (Vite + TypeScript + Tailwind CSS)\nHosted on Cloudflare Pages / Workers Static Assets"]
    end

    subgraph Edge["Cloudflare Edge"]
        CF["Cloudflare DNS, SSL & Reverse Proxy"]
    end

    subgraph Backend["Backend Service (Container: Render / Fly.io / Railway)"]
        API["Go REST API (go-chi/chi + pgx/v5)\n- Catalog & Filter\n- Atomic Booking Lock (30m)\n- Midtrans Snap & Webhook Verifier\n- Admin JWT Auth & CRUD\n- Expiry Cleanup Worker"]
    end

    subgraph Data["Supabase Platform"]
        PG[("PostgreSQL Database\ncats, orders, order_items,\nadmins, store_settings")]
        ST[("Supabase Storage\nBucket: cat-photos")]
    end

    subgraph Payment["Payment Gateway"]
        MT["Midtrans Snap API (Sandbox)\n& Payment Notification Webhook"]
    end

    FE <-->|"HTTPS / JSON"| CF
    CF <-->|"HTTPS / Proxy"| API
    API <-->|"pgx/v5 (Pooled / Direct)"| PG
    API -->|"Upload / Delete Photo"| ST
    FE -->|"Load Cat Photos (Public CDN)"| ST
    API -->|"Create Snap Transaction"| MT
    FE <-->|"Snap.js Popup Payment"| MT
    MT -->|"POST /api/webhooks/midtrans\n(SHA-512 Signature)"| API
```

---

## 2. Pemilihan Tech Stack & Justifikasi

| Lapisan | Teknologi | Alasan Pemilihan |
| :--- | :--- | :--- |
| **Frontend** | React.js + Vite + TypeScript + Tailwind CSS | Cepat dibangun, *type-safe*, bundle kecil, mudah di-deploy ke Cloudflare Pages/Workers Static Assets, dan Tailwind memudahkan pemetaan *Design Tokens* KMerch (60-30-10). |
| **State & Routing** | React Router v6 + Context API (`localStorage` untuk keranjang) | Ringan untuk skala MVP tanpa boilerplate berlebihan. |
| **Backend Router** | Go + `go-chi/chi/v5` | Idiomatis Go, kompatibel penuh dengan `net/http`, middleware bersih (CORS, Logger, Recoverer, JWT Auth). |
| **Database Driver** | `jackc/pgx/v5` (`pgxpool`) + SQL Migrations | Performa tinggi ke PostgreSQL Supabase, kontrol eksplisit atas transaksi `SELECT ... FOR UPDATE` untuk mencegah *double-booking*. |
| **Autentikasi Admin** | `golang-jwt/jwt/v5` + `golang.org/x/crypto/bcrypt` | Mandiri di backend Go, aman, tidak menambah ketergantungan layanan eksternal. |
| **Payment Gateway** | `midtrans/midtrans-go` (Snap API) | SDK resmi Midtrans untuk Go; frontend memakai Snap.js popup. |
| **Database & Storage** | Supabase (PostgreSQL + Storage Bucket) | Satu ekosistem: PostgreSQL terkelola + object storage dengan URL publik CDN untuk foto kucing. |

---

## 3. Struktur Modul Backend Go (`development/backend/`)

Mengikuti pola *Clean Layered Architecture* agar mudah dibaca dan dikembangkan oleh programmer berikutnya:

```text
development/backend/
├── cmd/
│   ├── server/main.go          # Entrypoint HTTP server & background worker
│   └── seed/main.go            # Script seeding 3 kucing awal, info toko, & admin
├── internal/
│   ├── config/                 # Loader environment variables (.env)
│   ├── database/               # Koneksi pgxpool & runner migrasi SQL
│   ├── middleware/             # CORS, RequestID, Admin JWT Auth
│   ├── model/                  # Struct domain & DTO request/response
│   ├── repository/             # Query SQL (cats, orders, admins, store)
│   ├── service/                # Logika bisnis (booking lock, Midtrans, storage)
│   ├── handler/                # HTTP handlers (public, webhook, admin)
│   └── worker/                 # Background ticker (lepas booking > 30 menit)
├── migrations/
│   └── 000001_init_schema.sql  # DDL tabel, index, & constraint
├── Dockerfile                  # Multi-stage build (Go alpine, image kecil)
├── .env.example                # Template variabel lingkungan
└── go.mod
```

---

## 4. Mekanisme Kritis: Anti Double-Booking & Expiry Worker

Karena 1 kucing = 1 ekor unik, sistem menerapkan **pertahanan berlapis**:

1. **Pessimistic Row Locking saat Checkout (`POST /api/orders`)**:
   - Semua ID kucing di keranjang diurutkan (*sorted*) untuk mencegah *deadlock*, lalu dikunci dengan `SELECT id, price, status FROM cats WHERE id = ANY($1) ORDER BY id FOR UPDATE`.
   - Jika ada minimal 1 kucing yang statusnya bukan `AVAILABLE`, transaksi langsung di-*rollback* dan API mengembalikan `409 Conflict` beserta nama kucing yang sudah dipesan.
   - Jika semua `AVAILABLE`, dalam transaksi yang sama: status kucing diubah menjadi `RESERVED`, `reserved_until = NOW() + INTERVAL '30 minutes'`, record `orders` & `order_items` dibuat, lalu transaksi di-commit sebelum memanggil Midtrans Snap (dengan `expiry: { unit: "minutes", duration: 30 }`).
   - Jika pemanggilan ke Midtrans gagal, backend melakukan *compensating rollback* (mengubah order menjadi `CANCELLED` dan kucing kembali `AVAILABLE`).
2. **Webhook Midtrans (`POST /api/webhooks/midtrans`)**:
   - Memverifikasi `signature_key = SHA512(order_id + status_code + gross_amount + MIDTRANS_SERVER_KEY)`.
   - Idempoten: jika status pesanan sudah `PAID_READY_FOR_PICKUP` atau `COMPLETED`, webhook duplikat diabaikan dengan respons `200 OK`.
   - Status `settlement` / `capture` (fraud `accept`) → Order `PAID_READY_FOR_PICKUP`, Kucing `SOLD`.
   - Status `expire` / `cancel` / `deny` → Order `EXPIRED`/`CANCELLED`, Kucing kembali `AVAILABLE`.
3. **Background Expiry Worker (Setiap 1 Menit)**:
   - Menangani kasus di mana pembeli menutup tab Midtrans atau webhook terlambat: mencari semua order `PENDING_PAYMENT` dengan `expires_at < NOW()`, lalu dalam transaksi mengubah order menjadi `EXPIRED` dan mengembalikan kucing terkait menjadi `AVAILABLE`.

---

## 5. Konfigurasi Lingkungan (Lokal vs Produksi)

| Variabel | Lokal (`localhost`) | Produksi (Cloud) |
| :--- | :--- | :--- |
| `FRONTEND_URL` | `http://localhost:5173` | `https://kmerch.pages.dev` (atau custom domain Cloudflare) |
| `BACKEND_URL` | `http://localhost:8080` | `https://api.kmerch...` (Render/Fly.io/Railway) |
| `DATABASE_URL` | Connection string Supabase PostgreSQL | Connection string Supabase PostgreSQL |
| `MIDTRANS_IS_PRODUCTION` | `false` (Sandbox) | `false` (MVP Sandbox) → `true` (saat Go-Live) |
| `WEBHOOK_URL` | Tunnel lokal (`cloudflared tunnel` / ngrok) saat uji Midtrans | `https://api.kmerch.../api/webhooks/midtrans` |
