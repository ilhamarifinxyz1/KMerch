# REST API Contract — KMerch Backend (Go + Chi)

| Atribut | Detail |
| :--- | :--- |
| **Base URL (Lokal)** | `http://localhost:8080/api/v1` |
| **Format** | `application/json` (kecuali upload gambar `multipart/form-data`) |
| **Autentikasi Admin** | `Authorization: Bearer <JWT_TOKEN>` |
| **Versi** | 1.0 (MVP) |

---

## 1. Standar Format Respons

**Sukses (`200 OK` / `201 Created`)**:
```json
{
  "success": true,
  "data": { }
}
```

**Error (`400` / `401` / `404` / `409` / `500`)**:
```json
{
  "success": false,
  "error": {
    "code": "CAT_NOT_AVAILABLE",
    "message": "Kucing Caca sedang dipesan atau sudah terjual."
  }
}
```

---

## 2. Public Endpoints (Pembeli / Guest)

### 2.1 Health Check
- **`GET /api/v1/health`** → `200 OK` (`{ "status": "ok", "db": "connected" }`)

### 2.2 Info Toko (Store Pickup)
- **`GET /api/v1/store-info`** → `200 OK`
  Mengembalikan `store_name`, `address`, `operating_hours`, `whatsapp_number`, `pickup_instructions`, dan daftar pilihan jam pengambilan spesifik (`09:00 WIB`, `10:00 WIB`, ..., `18:00 WIB`).

### 2.3 Katalog Kucing (Pencarian & Filter)
- **`GET /api/v1/cats`**
  - **Query Params (opsional)**:
    - `q` (string): pencarian nama atau ras
    - `breed` (string): filter ras (`Persia`, `Anggora`, `Domestik`, dll.)
    - `status` (string): `AVAILABLE` | `RESERVED` | `SOLD` | `ALL` (default `ALL`, urutan `AVAILABLE` paling atas)
    - `min_price` / `max_price` (integer IDR)
    - `min_age` / `max_age` (integer bulan)
  - **Response `200 OK`**: Array objek ringkasan & profil kucing.

### 2.4 Detail Profil Kucing
- **`GET /api/v1/cats/{idOrSlug}`**
  - **Response `200 OK`**: Objek detail lengkap kucing (termasuk `primary_photo_url`, `gallery_urls`, `temperament`, `health_vaccination`, `status`, `reserved_until`).
  - **Response `404 Not Found`**: Kucing tidak ditemukan.

### 2.5 Guest Checkout & Pembuatan Transaksi Midtrans Snap
- **`POST /api/v1/orders`**
  - **Request Body**:
    ```json
    {
      "cat_ids": ["uuid-caca", "uuid-adi"],
      "customer_name": "Ilham Arifin",
      "customer_whatsapp": "081298765432",
      "customer_email": "ilham@example.com",
      "pickup_date": "2026-12-07",
      "pickup_time": "14:00 WIB",
      "notes": "Bawa pet carrier ukuran M"
    }
    ```
  - **Validasi**:
    - `cat_ids` minimal 1, tidak boleh duplikat.
    - `pickup_date` harus mulai hari ini hingga 7 hari ke depan.
    - `pickup_time` harus salah satu jam bulat (`09:00 WIB` s.d. `18:00 WIB`); jika `pickup_date` adalah hari ini, jam yang dipilih minimal 1 jam setelah waktu sekarang.
    - Semua kucing dikunci via `SELECT ... FOR UPDATE`; jika ada yang bukan `AVAILABLE`, kembalikan **`409 Conflict`**.
  - **Response `201 Created`**:
    ```json
    {
      "success": true,
      "data": {
        "order_code": "KM-20261206-A7K2",
        "status": "PENDING_PAYMENT",
        "total_amount_idr": 2850000,
        "expires_at": "2026-12-06T16:20:00+08:00",
        "midtrans_snap_token": "snap-token-xxx",
        "midtrans_redirect_url": "https://app.sandbox.midtrans.com/snap/v4/redirection/..."
      }
    }
    ```

### 2.6 Lacak Pesanan & Nota Pembayaran
- **`GET /api/v1/orders/{orderCode}`**
  - **Response `200 OK`**: Detail pesanan lengkap untuk halaman Lacak Pesanan & Nota Pembayaran:
    - `order_code`, `status`, `customer_name`, `customer_whatsapp`, `pickup_date`, `pickup_time`, `total_amount_idr`, `midtrans_payment_type`, `paid_at`, `picked_up_at`, `expires_at`
    - `midtrans_snap_token` (hanya disertakan jika `status == PENDING_PAYMENT` agar pembeli bisa melanjutkan pembayaran)
    - `items[]`: snapshot nama, ras, harga tiap kucing
    - `store_info`: alamat & jam operasional toko

---

## 3. Webhook Endpoint (Midtrans)

### 3.1 Payment Notification Webhook
- **`POST /api/v1/webhooks/midtrans`**
  - Dipanggil langsung oleh server Midtrans.
  - **Verifikasi Keamanan**:
    `expected = SHA512(order_id + status_code + gross_amount + MIDTRANS_SERVER_KEY)`
    Jika tidak cocok dengan `signature_key` pada payload → kembalikan **`403 Forbidden`**.
  - **Mapping Status**:
    - `settlement` atau (`capture` & `fraud_status == accept`) → Order `PAID_READY_FOR_PICKUP`, Kucing `SOLD`.
    - `expire` → Order `EXPIRED`, Kucing kembali `AVAILABLE`.
    - `cancel` / `deny` → Order `CANCELLED`, Kucing kembali `AVAILABLE`.
    - `pending` → Tetap `PENDING_PAYMENT`.
  - **Response**: `200 OK` (idempoten).

---

## 4. Admin Endpoints (Dilindungi Middleware JWT)

### 4.1 Login Admin
- **`POST /api/v1/admin/login`** (Publik)
  - Body: `{ "email": "admin@kmerch.local", "password": "..." }`
  - Response `200 OK`: `{ "token": "<jwt>", "expires_in": 86400, "admin": { "id", "email", "full_name" } }`

### 4.2 Dashboard Ringkasan
- **`GET /api/v1/admin/dashboard`**
  - Response `200 OK`: Statistik `available_cats`, `reserved_cats`, `sold_cats`, `pending_orders`, `ready_pickup_orders`, `completed_orders`, `total_revenue_idr`.

### 4.3 Manajemen Katalog Kucing (CRUD)
- **`GET /api/v1/admin/cats`** — Semua kucing termasuk `SOLD` & `RESERVED`.
- **`POST /api/v1/admin/cats`** — Tambah kucing baru (validasi field profil + `primary_photo_url` + `gallery_urls`).
- **`PUT /api/v1/admin/cats/{id}`** — Edit detail/vaksinasi/harga/foto kucing.
- **`DELETE /api/v1/admin/cats/{id}`** — Hapus kucing (ditolak dengan `409 Conflict` jika sudah terikat pada pesanan `PAID_READY_FOR_PICKUP` atau `COMPLETED`).

### 4.4 Upload Foto Kucing (Supabase Storage)
- **`POST /api/v1/admin/upload`**
  - `Content-Type: multipart/form-data`, field `file` (`.webp`, `.jpg`, `.jpeg`, `.png`, maks. `5 MB`).
  - Backend mengunggah ke bucket Supabase Storage `cat-photos` dan mengembalikan `{ "url": "https://<project>.supabase.co/storage/v1/object/public/cat-photos/..." }`.

### 4.5 Manajemen Pesanan & Konfirmasi Pickup
- **`GET /api/v1/admin/orders`** — Daftar pesanan (filter `?status=` & pencarian `?q=` kode pesanan / nama pembeli).
- **`PATCH /api/v1/admin/orders/{id}/pickup`** — Konfirmasi pembeli sudah mengambil kucing di toko (`PAID_READY_FOR_PICKUP` → `COMPLETED`, mengisi `picked_up_at` & `confirmed_by_admin_id`).
- **`PATCH /api/v1/admin/orders/{id}/cancel`** — Pembatalan manual oleh Admin sebelum diambil (mengembalikan status kucing terkait menjadi `AVAILABLE`).

### 4.6 Pengaturan Info Toko
- **`PUT /api/v1/admin/store-info`** — Memperbarui alamat toko, jam buka pickup, nomor WA, dan instruksi pengambilan.
