# Panduan Operasional Admin — KMerch

Dokumen ini ditujukan bagi pengelola toko **KMerch** untuk menjalankan operasional harian melalui **Halaman Admin** (`https://kmerch.ia3001148.workers.dev/admin/login` atau `http://localhost:5173/admin/login`).

---

## 1. Login ke Dashboard Admin
1. Buka halaman `/admin/login`.
2. Masukkan **Email Admin** dan **Password** yang sudah di-seed ke database.
3. Sesi login (JWT) aktif selama **24 jam**. Setelah 24 jam, sistem otomatis mengarahkan kembali ke halaman login demi keamanan.

---

## 2. Mengelola Katalog Kucing (Tab *Katalog Kucing*)

### Menambah Kucing Baru
1. Klik tombol **"+ Tambah Kucing Baru"** di pojok kanan atas.
2. Lengkapi data wajib: **Nama**, **Ras**, **Usia (Bulan)**, **Jenis Kelamin**, **Warna Bulu**, **Harga (IDR)**, **Karakter/Temperamen**, dan **Riwayat Vaksinasi & Kesehatan**.
3. **Upload Foto**: Klik area *"Pilih File (.webp/.jpg/.png)"* (maks. 5 MB) — foto otomatis diunggah ke **Supabase Storage** (`cat-photos`) dan URL-nya langsung terisi.
   - *Tips visual*: Gunakan foto terang beresolusi baik (atau PNG transparan *clipped*) agar tampil maksimal di kartu produk KMerch.
   - *Batas harga*: Maksimal `Rp 99.999.999.999` (sesuai batas Midtrans Snap API).
4. Klik **Simpan Kucing** — kucing langsung muncul di katalog publik.

### Mengedit atau Menghapus Kucing
- Klik **Edit** pada kartu kucing untuk memperbarui harga, vaksinasi, deskripsi, foto, atau status.
- Klik ikon **Hapus (tempat sampah)** untuk menghapus kucing.
  - *Catatan integritas data*: Kucing yang sudah memiliki riwayat pesanan tidak dapat dihapus permanen agar Nota Pembayaran pembeli tetap utuh. Ubah statusnya menjadi `SOLD` saja.

---

## 3. Memproses Pesanan & Serah Terima di Toko (Tab *Dashboard* / *Pesanan & Pickup*)

### Alur Serah Terima (Store Pickup)
1. Saat pembeli datang ke toko pada tanggal & jam pengambilan yang dipilih, minta pembeli menunjukkan **Kode Pesanan** (mis. `KM-20261211-XXXX`) atau **Nota Pembayaran**.
2. Di Dashboard Admin (atau menu **Pesanan & Pickup**), cari Kode Pesanan atau nama pembeli.
3. Pastikan status pesanan adalah **`PAID_READY_FOR_PICKUP`** (*Siap Diambil*) dan cocokkan nama pembeli serta kucing yang dibeli.
4. Serahkan kucing beserta buku vaksinasi kepada pembeli (pastikan pembeli membawa *pet carrier*).
5. Klik tombol **"Konfirmasi Sudah Diambil"** → status pesanan berubah menjadi **`COMPLETED`** dan waktu pengambilan tercatat otomatis.

### Membatalkan Pesanan Secara Manual
- Jika pembeli membatalkan sebelum pengambilan atau ada kendala khusus, klik **Batalkan** pada pesanan berstatus `PENDING_PAYMENT` atau `PAID_READY_FOR_PICKUP`.
- Status kucing terkait akan otomatis dikembalikan ke **`AVAILABLE`** agar dapat dibeli pelanggan lain.

---

## 4. Mengubah Info Toko (Tab *Pengaturan Toko*)
Gunakan tab **Pengaturan Toko** untuk memperbarui **Nama Toko**, **Alamat Pengambilan**, **Jam Operasional**, **Nomor WhatsApp Toko**, dan **Instruksi Pengambilan**. Perubahan langsung tampil di Beranda, Halaman Profil Kucing, Checkout, dan Nota Pembayaran.
