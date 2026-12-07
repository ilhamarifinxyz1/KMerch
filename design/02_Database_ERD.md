# Database Design & ERD — KMerch (PostgreSQL / Supabase)

| Atribut | Detail |
| :--- | :--- |
| **Database Engine** | PostgreSQL 15+ (Supabase) |
| **Versi Skema** | 1.0 (MVP) |
| **Tanggal** | 2026-12-06 |

---

## 1. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    CATS ||--o{ ORDER_ITEMS : "included_in"
    ORDERS ||--|{ ORDER_ITEMS : "contains"
    ADMINS ||--o{ ORDERS : "confirms_pickup"

    CATS {
        uuid id PK
        varchar name
        varchar slug UK
        varchar breed
        int age_months
        varchar gender
        varchar fur_color
        text temperament
        text health_vaccination
        text description
        bigint price_idr
        varchar status
        timestamptz reserved_until
        text primary_photo_url
        text_arr gallery_urls
        timestamptz created_at
        timestamptz updated_at
    }

    ORDERS {
        uuid id PK
        varchar order_code UK
        varchar customer_name
        varchar customer_whatsapp
        varchar customer_email
        date pickup_date
        varchar pickup_time
        bigint total_amount_idr
        varchar status
        varchar midtrans_snap_token
        text midtrans_redirect_url
        varchar midtrans_transaction_id
        varchar midtrans_payment_type
        timestamptz expires_at
        timestamptz paid_at
        timestamptz picked_up_at
        uuid confirmed_by_admin_id FK
        text notes
        timestamptz created_at
        timestamptz updated_at
    }

    ORDER_ITEMS {
        uuid id PK
        uuid order_id FK
        uuid cat_id FK
        varchar cat_name_snapshot
        varchar cat_breed_snapshot
        bigint price_idr_snapshot
        timestamptz created_at
    }

    ADMINS {
        uuid id PK
        varchar email UK
        varchar full_name
        text password_hash
        timestamptz created_at
        timestamptz updated_at
    }

    STORE_SETTINGS {
        int id PK
        varchar store_name
        text address
        varchar operating_hours
        varchar whatsapp_number
        text pickup_instructions
        timestamptz updated_at
    }
```

---

## 2. Detail Tabel & Constraint

### 2.1 Tabel `cats`
Menyimpan seluruh profil kucing yang dijual di KMerch.

| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Identifier unik kucing |
| `name` | `VARCHAR(100)` | `NOT NULL` | Nama kucing (mis. `Caca`, `Cici`, `Adi`) |
| `slug` | `VARCHAR(120)` | `UNIQUE NOT NULL` | Slug URL ramah SEO (mis. `caca-persia`) |
| `breed` | `VARCHAR(80)` | `NOT NULL` | Ras (`Persia`, `Anggora`, `Domestik`, dll.) |
| `age_months` | `INT` | `NOT NULL CHECK (age_months >= 1)` | Usia dalam bulan (memudahkan filter & sorting) |
| `gender` | `VARCHAR(20)` | `NOT NULL CHECK (gender IN ('Jantan', 'Betina'))` | Jenis kelamin |
| `fur_color` | `VARCHAR(100)` | `NOT NULL` | Warna bulu |
| `temperament` | `TEXT` | `NOT NULL` | Karakter / temperamen |
| `health_vaccination` | `TEXT` | `NOT NULL` | Riwayat vaksinasi & kondisi kesehatan |
| `description` | `TEXT` | `NOT NULL DEFAULT ''` | Deskripsi tambahan |
| `price_idr` | `BIGINT` | `NOT NULL CHECK (price_idr > 0)` | Harga dalam Rupiah (bilangan bulat, tanpa desimal) |
| `status` | `VARCHAR(20)` | `NOT NULL DEFAULT 'AVAILABLE' CHECK (status IN ('AVAILABLE', 'RESERVED', 'SOLD'))` | Status ketersediaan |
| `reserved_until` | `TIMESTAMPTZ` | `NULL` | Batas waktu *booking lock* 30 menit saat `RESERVED` |
| `primary_photo_url` | `TEXT` | `NOT NULL` | URL foto utama (Supabase Storage / lokal) |
| `gallery_urls` | `TEXT[]` | `NOT NULL DEFAULT '{}'` | Array URL foto galeri tambahan (multi-foto opsional) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Waktu dibuat |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Waktu diperbarui |

**Indeks**:
- `idx_cats_status` pada `(status)`
- `idx_cats_breed` pada `(breed)`
- `idx_cats_price` pada `(price_idr)`

---

### 2.2 Tabel `orders`
Menyimpan transaksi *guest checkout*, jadwal *store pickup*, dan state integrasi Midtrans.

| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Identifier internal |
| `order_code` | `VARCHAR(30)` | `UNIQUE NOT NULL` | Kode Pesanan unik (`KM-YYYYMMDD-XXXX`), juga dikirim sebagai `order_id` ke Midtrans |
| `customer_name` | `VARCHAR(120)` | `NOT NULL` | Nama lengkap pembeli |
| `customer_whatsapp` | `VARCHAR(30)` | `NOT NULL` | Nomor WhatsApp pembeli |
| `customer_email` | `VARCHAR(150)` | `NULL` | Email pembeli (opsional) |
| `pickup_date` | `DATE` | `NOT NULL` | Tanggal pengambilan di toko (dibatasi otomatis mulai hari ini hingga 7 hari ke depan) |
| `pickup_time` | `VARCHAR(15)` | `NOT NULL` | Jam pengambilan spesifik per 1 jam (mis. `14:00 WIB`, dalam rentang `09:00`–`18:00 WIB`) |
| `total_amount_idr` | `BIGINT` | `NOT NULL CHECK (total_amount_idr > 0)` | Total tagihan |
| `status` | `VARCHAR(30)` | `NOT NULL DEFAULT 'PENDING_PAYMENT' CHECK (status IN ('PENDING_PAYMENT', 'PAID_READY_FOR_PICKUP', 'COMPLETED', 'EXPIRED', 'CANCELLED'))` | Siklus status pesanan |
| `midtrans_snap_token` | `VARCHAR(255)` | `NULL` | Token Snap untuk membuka popup pembayaran |
| `midtrans_redirect_url` | `TEXT` | `NULL` | URL fallback redirect Midtrans |
| `midtrans_transaction_id` | `VARCHAR(100)` | `NULL` | ID transaksi dari Midtrans webhook |
| `midtrans_payment_type` | `VARCHAR(50)` | `NULL` | Metode bayar (mis. `qris`, `bank_transfer`, `gopay`) |
| `expires_at` | `TIMESTAMPTZ` | `NOT NULL` | Batas pembayaran (`created_at + 30 menit`) |
| `paid_at` | `TIMESTAMPTZ` | `NULL` | Timestamp saat pembayaran *settlement* |
| `picked_up_at` | `TIMESTAMPTZ` | `NULL` | Timestamp saat Admin konfirmasi kucing diambil |
| `confirmed_by_admin_id` | `UUID` | `NULL REFERENCES admins(id)` | Admin yang mengonfirmasi serah terima |
| `notes` | `TEXT` | `NOT NULL DEFAULT ''` | Catatan tambahan pembeli / admin |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Waktu dibuat |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Waktu diperbarui |

**Indeks**:
- `idx_orders_status_expires` pada `(status, expires_at)` — mempercepat *Expiry Cleanup Worker*.
- `idx_orders_created_at` pada `(created_at DESC)` — untuk daftar pesanan terbaru di Admin.

---

### 2.3 Tabel `order_items`
Menyimpan daftar kucing dalam satu pesanan (mendukung keranjang multi-kucing) sekaligus *snapshot* nama, ras, dan harga saat transaksi terjadi agar **Nota Pembayaran** tetap akurat meskipun profil kucing diubah di kemudian hari.

| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Identifier item |
| `order_id` | `UUID` | `NOT NULL REFERENCES orders(id) ON DELETE CASCADE` | Relasi ke pesanan |
| `cat_id` | `UUID` | `NOT NULL REFERENCES cats(id) ON DELETE RESTRICT` | Mencegah penghapusan permanen kucing yang sudah pernah terjual |
| `cat_name_snapshot` | `VARCHAR(100)` | `NOT NULL` | Snapshot nama kucing saat checkout |
| `cat_breed_snapshot` | `VARCHAR(80)` | `NOT NULL` | Snapshot ras kucing |
| `price_idr_snapshot` | `BIGINT` | `NOT NULL` | Snapshot harga saat checkout |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Waktu dibuat |

**Constraint**:
- `UNIQUE (order_id, cat_id)` — satu kucing tidak dapat muncul dua kali pada pesanan yang sama.

---

### 2.4 Tabel `admins`
Menyimpan akun pengelola toko KMerch untuk login dashboard Admin.

| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Identifier admin |
| `email` | `VARCHAR(150)` | `UNIQUE NOT NULL` | Email login admin |
| `full_name` | `VARCHAR(100)` | `NOT NULL` | Nama admin |
| `password_hash` | `TEXT` | `NOT NULL` | Hash password (`bcrypt`, cost >= 10) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Waktu dibuat |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Waktu diperbarui |

---

### 2.5 Tabel `store_settings`
Tabel baris tunggal (`id = 1`) untuk menyimpan profil toko *Store Pickup* agar Admin bisa mengubah alamat dan jam buka tanpa menyentuh kode.

| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `INT` | `PRIMARY KEY CHECK (id = 1)` | Single-row lock |
| `store_name` | `VARCHAR(120)` | `NOT NULL` | Nama toko (`KMerch Kitty House`) |
| `address` | `TEXT` | `NOT NULL` | Alamat lengkap pengambilan |
| `operating_hours` | `VARCHAR(120)` | `NOT NULL` | Jam operasional (`Senin – Minggu, 09.00 – 19.00 WIB`) |
| `whatsapp_number` | `VARCHAR(30)` | `NOT NULL` | Nomor WhatsApp toko |
| `pickup_instructions` | `TEXT` | `NOT NULL` | Instruksi membawa *pet carrier* & Nota |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Waktu diperbarui |

---

## 3. Supabase Storage Bucket

- **Nama Bucket**: `cat-photos`
- **Visibilitas**: Public Read (agar katalog frontend memuat gambar langsung via CDN Supabase), Write/Delete hanya dari Backend Go menggunakan `SUPABASE_SERVICE_ROLE_KEY`.
- **Format & Batas File**: `.webp`, `.jpg`, `.jpeg`, `.png` (maksimal `5 MB` per file).
