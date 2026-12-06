# User Stories & Alur Pengguna (User Flows) — KMerch

Dokumen ini menjabarkan kebutuhan fungsional dari sudut pandang **Pembeli (Guest)** dan **Admin Toko**, lengkap dengan *Acceptance Criteria* untuk memandu tahap Design, Development, dan Testing.

---

## 1. User Stories — Pembeli (Guest Customer)

### US-01: Menjelajahi Katalog Kucing
- **Sebagai** pembeli, **saya ingin** melihat daftar semua kucing yang tersedia beserta foto, nama, ras, usia, harga, dan label statusnya, **agar** saya bisa langsung memilih kucing yang menarik perhatian.
- **Acceptance Criteria**:
  - Menampilkan kartu kucing dengan foto utama, nama, ras, usia, jenis kelamin, harga (format Rupiah), dan badge status (`Tersedia`, `Sedang Dipesan`, `Terjual`).
  - Kucing berstatus `Available` ditampilkan paling atas (atau mudah dibedakan dari yang `Reserved`/`Sold`).

### US-02: Mencari & Menyaring Kucing
- **Sebagai** pembeli, **saya ingin** mencari kucing berdasarkan nama/ras dan menyaringnya berdasarkan ras, rentang harga, usia, serta ketersediaan, **agar** saya cepat menemukan kucing yang cocok dengan preferensi dan anggaran saya.
- **Acceptance Criteria**:
  - Input pencarian memfilter berdasarkan nama kucing atau ras.
  - Filter ras (misal: Persia, Anggora, Domestik), rentang harga (min–max), kategori usia, dan toggle "Hanya yang Tersedia" bekerja secara akurat dan bisa digabungkan.
  - Tombol "Reset Filter" mengembalikan daftar ke kondisi awal.

### US-03: Melihat Profil Lengkap Kucing
- **Sebagai** pembeli, **saya ingin** membuka halaman detail satu kucing untuk melihat informasi lengkapnya, **agar** saya yakin sebelum membeli.
- **Acceptance Criteria**:
  - Menampilkan foto (beresolusi jelas), nama, ras, usia, jenis kelamin, warna bulu, karakter/temperamen, riwayat vaksinasi & kesehatan, deskripsi tambahan, harga, dan info lokasi pengambilan toko.
  - Tombol **"Tambah ke Keranjang"** aktif jika status `Available`, dan nonaktif dengan keterangan jelas jika status `Reserved` atau `Sold`.

### US-04: Mengelola Keranjang Belanja (Multi-Kucing)
- **Sebagai** pembeli, **saya ingin** memasukkan satu atau lebih kucing ke keranjang serta menghapusnya jika berubah pikiran, **agar** saya bisa membeli beberapa kucing dalam satu transaksi.
- **Acceptance Criteria**:
  - Satu kucing yang sama tidak bisa ditambahkan lebih dari 1 kali (stok unik).
  - Keranjang menampilkan daftar kucing terpilih, harga masing-masing, dan total pembayaran.
  - Isi keranjang tetap tersimpan saat halaman di-refresh (`localStorage`).

### US-05: Guest Checkout & Pembayaran Midtrans
- **Sebagai** pembeli tanpa akun, **saya ingin** mengisi data diri, memilih rencana jadwal ambil di toko, dan membayar langsung lewat Midtrans, **agar** transaksi cepat dan aman.
- **Acceptance Criteria**:
  - Form checkout meminta: Nama Lengkap (wajib), No. WhatsApp (wajib), Email (opsional), dan Rencana Tanggal & Jam Pengambilan di Toko (wajib, dalam jam operasional toko).
  - Saat submit, backend mengunci kucing (`Reserved` selama 30 menit) secara atomik; jika kucing sudah tidak `Available`, muncul notifikasi error yang jelas.
  - Popup/redirect **Midtrans Snap** terbuka dan pembeli dapat menyelesaikan pembayaran (Sandbox).
  - Setelah order terbuat, keranjang dikosongkan dan pembeli diarahkan ke halaman Detail/Nota Pesanan dengan **Kode Pesanan unik**.

### US-06: Melihat Nota Pembayaran & Melacak Status Pesanan
- **Sebagai** pembeli, **saya ingin** melihat nota pembayaran yang bisa dicetak/disimpan PDF serta melacak status pesanan menggunakan Kode Pesanan, **agar** saya punya bukti resmi saat menjemput kucing di toko.
- **Acceptance Criteria**:
  - Halaman **Lacak Pesanan** menerima Kode Pesanan (misal `KM-20261206-A1B2`) dan menampilkan status terbaru (`Menunggu Pembayaran`, `Dibayar / Siap Diambil`, `Selesai`, atau `Kedaluwarsa/Dibatalkan`).
  - Jika status `Menunggu Pembayaran`, tampilkan sisa waktu (countdown 30 menit) dan tombol **"Lanjutkan Pembayaran"** ke Midtrans Snap.
  - Jika status `Dibayar / Siap Diambil` atau `Selesai`, tampilkan **Nota Pembayaran Resmi** (logo KMerch, Kode Pesanan, data pembeli, daftar kucing, total bayar, jadwal & alamat ambil di toko) beserta tombol **Cetak / Simpan PDF**.

---

## 2. User Stories — Admin Toko

### US-07: Login & Keamanan Halaman Admin
- **Sebagai** Admin, **saya ingin** masuk ke dashboard admin dengan email/username dan password, **agar** hanya pengelola toko yang dapat mengubah data kucing dan status pesanan.
- **Acceptance Criteria**:
  - Halaman `/admin/login` memverifikasi kredensial ke backend Go dan menyimpan JWT secara aman.
  - Akses langsung ke route `/admin/*` tanpa token valid diarahkan kembali ke halaman login.

### US-08: Mengelola Katalog Kucing (CRUD + Upload Foto)
- **Sebagai** Admin, **saya ingin** menambah kucing baru, mengedit profil/vaksinasi/harga, mengunggah foto, dan menghapus kucing, **agar** katalog toko selalu akurat.
- **Acceptance Criteria**:
  - Admin dapat menambah kucing baru lengkap dengan semua atribut profil dan unggah foto (tersimpan di Supabase Storage).
  - Admin dapat mengedit detail kucing kapan saja.
  - Kucing yang sudah terikat pada pesanan `Paid`/`Completed` tidak dapat dihapus permanen (untuk menjaga integritas riwayat transaksi), melainkan ditandai `Sold` / diarsipkan.

### US-09: Mengelola Pesanan & Konfirmasi Pengambilan di Toko
- **Sebagai** Admin, **saya ingin** melihat daftar pesanan masuk, mencari berdasarkan Kode Pesanan, dan mengonfirmasi saat kucing sudah diambil pembeli, **agar** operasional serah terima di toko tercatat rapi.
- **Acceptance Criteria**:
  - Dashboard menampilkan ringkasan (jumlah kucing tersedia, pesanan menunggu bayar, pesanan siap diambil, pesanan selesai).
  - Admin dapat mencari pesanan berdasarkan Kode Pesanan atau nama pembeli.
  - Pada pesanan berstatus `PAID_READY_FOR_PICKUP`, Admin memiliki tombol **"Konfirmasi Sudah Diambil"** yang mengubah status menjadi `COMPLETED` dan mencatat waktu serah terima (`picked_up_at`).

---

## 3. Diagram Alur Utama (User Flows)

### 3.1 Alur Pembelian & Booking Lock (Pembeli)

```mermaid
flowchart TD
    A["Buka Web KMerch"] --> B["Eksplorasi, Cari & Filter Katalog"]
    B --> C["Lihat Profil Lengkap Kucing"]
    C --> D{"Status Available?"}
    D -- Tidak --> B
    D -- Ya --> E["Tambah ke Keranjang"]
    E --> F{"Tambah Kucing Lain?"}
    F -- Ya --> B
    F -- Tidak --> G["Form Checkout (Nama, WA, Jadwal Ambil)"]
    G --> H["Backend Lock Kucing 30 Menit (Reserved)"]
    H --> I["Midtrans Snap Payment"]
    I --> J{"Dibayar dalam 30 Menit?"}
    J -- Ya (Webhook Settlement) --> K["Status: PAID_READY_FOR_PICKUP & Kucing: Sold"]
    K --> L["Tampil Nota Pembayaran (Cetak/PDF) + Kode Pesanan"]
    L --> M["Pembeli Datang ke Toko & Tunjukkan Kode Pesanan"]
    M --> N["Admin Verifikasi -> Status: COMPLETED"]
    J -- Tidak (Timeout / Expire) --> O["Status: EXPIRED & Kucing Kembali Available"]
```

### 3.2 Alur Pengelolaan Toko (Admin)

```mermaid
flowchart LR
    A["Login Admin (/admin/login)"] --> B["Dashboard Ringkasan"]
    B --> C["Kelola Katalog Kucing (Tambah/Edit/Upload Foto)"]
    B --> D["Kelola Pesanan"]
    D --> E["Cari Kode Pesanan saat Pembeli Datang"]
    E --> F["Verifikasi Nota & Klik 'Konfirmasi Sudah Diambil'"]
    F --> G["Status Pesanan -> COMPLETED"]
```
