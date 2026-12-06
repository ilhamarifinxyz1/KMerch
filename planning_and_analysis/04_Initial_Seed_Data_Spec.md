# Spesifikasi Data Awal (Initial Seed Data) — KMerch

Dokumen ini mendefinisikan data awal realistis (*seed data*) untuk 3 kucing pertama dan profil toko KMerch agar aplikasi dapat langsung diuji sejak awal pengembangan. Seluruh data ini nantinya dapat diubah kapan saja melalui **Halaman Admin**.

---

## 1. Data Awal Katalog Kucing (3 Ekor)

| Field | Kucing #1: Caca | Kucing #2: Cici | Kucing #3: Adi |
| :--- | :--- | :--- | :--- |
| **Nama** | Caca | Cici | Adi |
| **Ras** | Persia | Anggora | Domestik (Kampung) |
| **Usia** | 6 bulan | 8 bulan | 5 bulan |
| **Jenis Kelamin** | Betina | Betina | Jantan |
| **Warna Bulu** | Putih Krim (Bicolor) | Putih Bersih | Oranye Tabby |
| **Temperamen / Karakter** | Manja, tenang, suka digendong, cocok untuk keluarga dan lingkungan indoor. | Aktif, lincah, ramah dengan orang baru, suka bermain bulu ayam. | Ceria, mandiri, cerdas, mudah beradaptasi, nafsu makan sangat baik. |
| **Riwayat Vaksinasi & Kesehatan** | Vaksin F3 (dosis 1 & 2 lengkap), obat cacing rutin, bebas jamur & kutu. | Vaksin F3 lengkap, obat cacing rutin, sehat aktif, buku vaksin tersedia. | Vaksin F3 dosis 1, sudah obat cacing & vitamin rutin, sehat lincah. |
| **Harga (IDR)** | Rp 2.500.000 | Rp 1.850.000 | Rp 350.000 |
| **Status Awal** | `AVAILABLE` | `AVAILABLE` | `AVAILABLE` |
| **Sumber Foto Mentah** | `101/gambar-kucing/Caca.jfif` | `101/gambar-kucing/Cici.jfif` | `101/gambar-kucing/Adi.jfif` |

> **Catatan Aset**: Foto mentah `.jfif` di folder `101/` tetap disimpan sebagai arsip. Saat tahap *Development*, salinannya akan dioptimasi ke format `.webp` / `.jpg` dan diunggah ke **Supabase Storage** (serta disediakan fallback lokal saat berjalan di *localhost*).

---

## 2. Profil Toko Awal (Store Pickup Info)

Data ini ditampilkan di halaman detail kucing, form checkout, dan Nota Pembayaran:

- **Nama Toko**: KMerch Kitty House
- **Alamat Pengambilan**: Jl. Melati No. 28, Kec. Menteng, Jakarta Pusat 10310 *(placeholder — dapat diedit di Halaman Admin)*
- **Jam Operasional Pickup**: Senin – Minggu, 09.00 – 19.00 WIB
- **Nomor WhatsApp Toko**: `0812-3456-7890` *(placeholder)*
- **Catatan Pengambilan**: Harap membawa *pet carrier* (keranjang kucing) saat pengambilan dan menunjukkan Kode Pesanan / Nota Pembayaran kepada staf KMerch.

---

## 3. Akun Admin Awal (Development Seed)

- **Email**: `admin@kmerch.local`
- **Password Awal**: Diatur lewat environment variable `ADMIN_INITIAL_PASSWORD` pada script seed (tidak di-hardcode di repositori, wajib diganti saat produksi).
