# Product Requirements Document (PRD) — KMerch

| Atribut | Detail |
| :--- | :--- |
| **Nama Produk** | KMerch (*Kitty Merch*) |
| **Versi Dokumen** | 1.0 (MVP) |
| **Tanggal** | 2026-12-06 |
| **Status** | Approved oleh Klien |
| **Sumber Brief** | `101/Deskripsi_Ide_KMerch.docx` + Hasil Diskusi Discovery |

---

## 1. Latar Belakang & Tujuan Produk

Transaksi jual beli kucing peliharaan secara daring selama ini banyak dilakukan secara manual lewat media sosial atau pesan singkat. Informasi kondisi kucing (ras, usia, vaksinasi, temperamen) sering tidak terstandar, dan status ketersediaan kucing rawan terjadi *double-booking*.

**KMerch** hadir sebagai aplikasi web e-commerce khusus kucing peliharaan yang menyajikan:
1. **Profil kucing yang terstandar dan transparan** (foto, ras, usia, jenis kelamin, warna bulu, karakter/temperamen, riwayat vaksinasi/kesehatan, dan harga pasti).
2. **Transaksi terintegrasi end-to-end** dengan **Midtrans Snap**, *guest checkout* berbasis Kode Pesanan, serta **Nota Pembayaran** yang dapat dicetak/diunduh.
3. **Alur pengambilan langsung di toko (*Store Pickup*)** dengan jadwal pengambilan dan verifikasi Admin.
4. **Halaman Admin** untuk mengelola katalog kucing dan memproses pesanan secara mandiri.

---

## 2. Ruang Lingkup (Scope)

### 2.1 In-Scope (MVP v1.0)
- **Katalog & Profil Kucing**: Daftar kucing dengan status ketersediaan (`Available`, `Reserved`, `Sold`), serta halaman detail profil lengkap.
- **Pencarian & Filter**: Pencarian nama/ras serta filter berdasarkan ras, rentang harga, rentang usia, dan status ketersediaan.
- **Keranjang Belanja (Multi-Kucing)**: Pembeli dapat memasukkan 1 atau lebih kucing yang berstatus `Available` ke dalam keranjang (disimpan lokal di browser sebelum checkout).
- **Guest Checkout + Store Pickup**: Pembeli mengisi data diri (Nama, No. WhatsApp, Email opsional) dan memilih Rencana Tanggal & Jam Ambil di toko tanpa harus membuat akun.
- **Booking Lock (Anti Double-Booking)**: Saat checkout dibuat, setiap kucing dalam pesanan otomatis dikunci (`Reserved`) selama **30 menit**. Jika pembayaran tidak diselesaikan dalam batas waktu tersebut, pesanan kedaluwarsa (`Expired`) dan kucing otomatis kembali `Available`.
- **Pembayaran Midtrans Snap (Sandbox)**: Integrasi pembayaran via Midtrans Snap + webhook backend untuk sinkronisasi status pembayaran secara otomatis dan aman.
- **Nota Pembayaran & Lacak Pesanan**: Pembeli mendapat Kode Pesanan unik (contoh: `KM-20261206-XXXX`) dan halaman Nota Pembayaran (dapat dicetak / disimpan sebagai PDF) yang bisa diakses kapan saja lewat menu **Lacak Pesanan**.
- **Halaman Admin**:
  - Login Admin aman (JWT di backend Go).
  - CRUD Katalog Kucing + upload foto ke **Supabase Storage**.
  - Manajemen Pesanan: melihat daftar pesanan, detail pembeli & jadwal pickup, serta tombol konfirmasi serah terima (`Selesai / Sudah Diambil`) dan pembatalan manual jika diperlukan.
  - Pengaturan info toko dasar (alamat & jam operasional pickup).

### 2.2 Out-of-Scope (Post-MVP / Pengembangan Lanjutan)
- Pengiriman khusus hewan (*pet delivery*) dengan kalkulasi ongkir jarak jauh.
- Akun pembeli (*Register/Login* pembeli & *wishlist* lintas perangkat).
- Notifikasi otomatis via WhatsApp API atau Email (SMTP/Resend).
- Multi-vendor / marketplace banyak peternak (MVP khusus 1 toko KMerch).
- Mode produksi Midtrans (akan diaktifkan setelah verifikasi akun bisnis Midtrans selesai).

---

## 3. Peran Pengguna (User Personas)

1. **Pembeli (Guest Customer)**
   - Pencinta kucing yang ingin melihat profil lengkap kucing, membandingkan berdasarkan ras/harga/usia, membeli secara aman tanpa ribet membuat akun, mendapatkan nota resmi, dan menjemput kucing di toko.
2. **Admin Toko (Pemilik KMerch)**
   - Mengelola stok kucing (menambah kucing baru selain Caca, Cici, Adi, memperbarui info vaksinasi/foto), memantau pesanan masuk, dan memverifikasi serah terima kucing saat pembeli datang ke toko.

---

## 4. Aturan Bisnis Penting (Business Rules)

1. **Stok Unik (1 Profil = 1 Ekor Kucing)**
   - Tidak ada kuantitas (`qty > 1`) untuk satu kucing yang sama.
   - Satu kucing hanya bisa dimiliki oleh **satu** pesanan aktif (`Pending` atau `Paid` atau `Completed`).
2. **Mekanisme Booking Lock 30 Menit**
   - Saat pembeli menekan tombol **Bayar Sekarang** (membuat order), backend Go menjalankan *database transaction* (`SELECT ... FOR UPDATE`) untuk memastikan semua kucing di keranjang masih `Available`.
   - Jika salah satu kucing sudah keburu dibooking orang lain, checkout ditolak dengan pesan yang jelas.
   - Jika lolos, status kucing berubah menjadi `Reserved` dengan `reserved_until = now + 30 menit`, dan Midtrans Snap transaction dibuat dengan `expiry: 30 minutes`.
   - *Background job* / pengecekan otomatis + *webhook* `expire`/`cancel`/`deny` dari Midtrans akan mengubah status pesanan menjadi `Expired`/`Cancelled` dan mengembalikan status kucing menjadi `Available`.
3. **Siklus Status Pesanan (Order Lifecycle)**
   - `PENDING_PAYMENT` → Pesanan dibuat, menunggu pembayaran di Midtrans (maks. 30 menit).
   - `PAID_READY_FOR_PICKUP` → Pembayaran terverifikasi Midtrans (*settlement/capture*), kucing berstatus `Sold`, siap diambil di toko sesuai jadwal.
   - `COMPLETED` → Pembeli datang ke toko menunjukkan Kode Pesanan/Nota, Admin mengonfirmasi serah terima.
   - `EXPIRED` → Pembayaran melewati 30 menit tanpa pelunasan (kucing kembali `Available`).
   - `CANCELLED` → Pembayaran gagal/ditolak di Midtrans atau dibatalkan oleh Admin sebelum diambil (kucing kembali `Available`).
4. **Verifikasi Webhook Midtrans**
   - Backend Go **wajib** memverifikasi `signature_key` SHA-512 dari Midtrans sebelum mengubah status pesanan. Status pembayaran di database tidak boleh hanya mengandalkan callback dari sisi frontend.

---

## 5. Kebutuhan Non-Fungsional (NFR)

- **Arsitektur & Tech Stack**:
  - Frontend: React.js + Vite + TypeScript + Tailwind CSS (deploy ke **Cloudflare Pages / Workers Static Assets**).
  - Backend: Go (`chi`/`gin`, `pgx`/`GORM`, `midtrans-go`, JWT + `bcrypt`) (deploy ke container hosting seperti Render/Fly.io/Railway di balik proxy Cloudflare).
  - Database & Storage: PostgreSQL & Storage di **Supabase**.
- **Dukungan Lokal & Cloud**: Aplikasi harus dapat dijalankan sepenuhnya di lingkungan lokal (*localhost*) dengan konfigurasi `.env` yang jelas, serta siap di-deploy ke cloud tanpa ubah kode.
- **Performa**: Gambar kucing dioptimasi (`.webp`/`.jpg` terkompresi) agar katalog cepat dimuat di perangkat mobile maupun desktop.
- **Keamanan**:
  - Password admin di-hash dengan `bcrypt`.
  - Endpoint Admin dilindungi middleware JWT.
  - Kunci rahasia (`MIDTRANS_SERVER_KEY`, `DATABASE_URL`, `JWT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`) hanya tersimpan di environment backend dan tidak pernah diekspos ke frontend.
- **Responsivitas UI**: Tampilan *mobile-first* & nyaman di desktop, termasuk layout cetak (*print stylesheet*) yang rapi untuk Nota Pembayaran.
