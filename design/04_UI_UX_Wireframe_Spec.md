# UI/UX Design System & Wireframe Specification — KMerch

| Atribut | Detail |
| :--- | :--- |
| **Acuan Brand** | `101/Panduan_Palet_Warna_&_Arahan_Desain_UI-KMerch.docx` |
| **File Figma Resmi** | [KMerch — UI Design System & MVP Screens](https://www.figma.com/design/LDceDPSGpnFJJndKAe252O) |
| **Versi** | 1.0 (MVP) |
| **Tanggal** | 2026-12-06 |

---

## 1. Struktur File Figma Resmi

Seluruh sistem desain dan layar MVP telah dibangun di Figma (`LDceDPSGpnFJJndKAe252O`) dengan 3 halaman terpisah:

1. **`01 — Design System`**: Palet warna 60-30-10 (terhubung dengan *Figma Variables* `KMerch Tokens`), skala tipografi, dan komponen *reusable* (`Button / Primary`, `Button / Secondary`, `Button / Outline`, `Badge / Available`, `Badge / Reserved`, `Badge / Sold`, dan `Card / Cat Product`).
2. **`02 — Desktop MVP (1440px)`**: 5 layar utama lengkap dengan logo dan foto asli Caca, Cici, dan Adi:
   - `01 — Beranda & Katalog Kucing`
   - `02 — Detail Profil Kucing (Caca)`
   - `03 — Keranjang & Guest Checkout`
   - `04 — Lacak Pesanan & Nota Pembayaran`
   - `05 — Admin Dashboard`
3. **`03 — Mobile MVP (390px)`**: 2 layar kunci responsif untuk pengalaman mobile:
   - `01 — Mobile Katalog Kucing`
   - `02 — Mobile Nota Pembayaran`

---

## 2. Design Tokens (Siap Dipetakan ke Tailwind CSS)

### 2.1 Palet Warna (Aturan 60-30-10)
| Token | HEX | Proporsi | Penggunaan |
| :--- | :--- | :--- | :--- |
| `--color-bg-pearl` | `#EAE0C8` | **60% Dominan** | Latar belakang utama halaman, *hero section*, spasi antar bagian |
| `--color-charcoal-blue` | `#202833` | **30% Sekunder** | Tipografi utama, heading, navbar, footer, sidebar admin, detail spesifikasi |
| `--color-terracotta` | `#C94A2F` | **10% Aksen** | Logo KMerch, tombol CTA utama (*Checkout*, *Tambah ke Keranjang*, *Cetak Nota*), harga, highlight aktif |
| `--color-terracotta-hover` | `#B03D25` | Aksen Interaktif | State hover/pressed tombol utama |
| `--color-pure-white` | `#FFFFFF` | Pendukung | Latar kartu produk (*product card*), form checkout, nota pembayaran, teks di atas Terakota/Charcoal Blue |
| `--color-surface-muted` | `#F5EFE0` | Pendukung | Latar input form, kotak ringkasan spesifikasi & info pickup |
| `--color-border-warm` | `#D8CCB0` | Pendukung | Garis tepi halus pada input & pemisah tabel |
| `--color-text-muted` | `#5A6577` | Pendukung | Teks deskripsi sekunder & caption |

### 2.2 Warna Status Ketersediaan & Pesanan
- **Available / Dibayar (`Tersedia`, `Siap Diambil`)**: Latar `#E6F4EC`, Teks `#1B6E43`
- **Reserved / Menunggu (`Sedang Dipesan 30m`, `Menunggu Pembayaran`)**: Latar `#FEF3DF`, Teks `#B4690E`
- **Sold / Selesai / Kedaluwarsa**: Latar `#E9EDF2`, Teks `#4B5563`

### 2.3 Tipografi (Google Fonts)
- **Heading & UI (`font-display`)**: `Plus Jakarta Sans` (`600 SemiBold`, `700 Bold`, `800 ExtraBold`)
- **Body, Spesifikasi & Nota (`font-sans`)**: `Inter` (`400 Regular`, `500 Medium`, `600 SemiBold`, `700 Bold`)

### 2.4 Radius & Elevasi Kartu Produk
- **Kontainer Kartu Kucing**: Latar `#FFFFFF` di atas kanvas `#EAE0C8`, `border-radius: 16px` (`rounded-2xl`), *soft ambient shadow* `0 8px 24px rgba(32, 40, 51, 0.08)`.
- **Foto Kucing**: `border-radius: 12px` (`rounded-xl`), `object-fit: cover` (serta mendukung *clipped PNG* transparan apabila Admin mengunggah foto berlatar transparan).

---

## 3. Spesifikasi Route & Layar Aplikasi Frontend

| Route | Layar | Fitur Utama UI |
| :--- | :--- | :--- |
| `/` | Beranda & Katalog Kucing | Navbar Charcoal Blue + Hero Pearl + Search & Filter Bar (Ras, Harga, Usia, Hanya Tersedia) + Grid Kartu Kucing 3 kolom (Desktop) / 1 kolom (Mobile) |
| `/cats/:slug` | Detail Profil Kucing | Galeri foto (foto utama + thumbnail opsional), tabel spesifikasi lengkap (Ras, Usia, Gender, Warna Bulu, Temperamen, Vaksinasi), kotak info *Store Pickup*, tombol CTA Merah Terakota |
| `/checkout` | Keranjang & Checkout | 2 kolom: Form **Checkout** (Nama, No. WA, Email opsional, **Tanggal Pengambilan** dibatasi otomatis di kalender mulai hari ini hingga 7 hari ke depan, **Jam Pengambilan** dropdown jam spesifik per 1 jam `09:00`–`18:00 WIB` dengan buffer minimal 1 jam jika memilih hari ini) + Ringkasan Keranjang multi-kucing, info *Booking Lock* 30 menit, tombol **Bayar via Midtrans Snap** |
| `/track` & `/orders/:orderCode` | Lacak Pesanan & Nota Pembayaran | Pencarian Kode Pesanan `KM-YYYYMMDD-XXXX`, status real-time + countdown 30 menit (jika pending), **Nota Pembayaran Resmi** lengkap dengan `@media print` bersih untuk **Cetak / Simpan PDF** |
| `/admin/login` | Login Admin | Form email & password dengan branding KMerch |
| `/admin` | Admin Dashboard | Sidebar Charcoal Blue (`Ringkasan`, `Katalog Kucing`, `Pesanan & Pickup`, `Pengaturan Toko`), 4 KPI card, CRUD Kucing + Upload Foto, tabel Pesanan dengan tombol **Konfirmasi Sudah Diambil** |

---

## 4. Aturan Khusus Layout Cetak Nota (`@media print`)

Saat pembeli menekan tombol **Cetak / Simpan PDF** di halaman Nota Pembayaran:
1. Navbar, Footer, kotak pencarian Kode Pesanan, dan tombol aksi disembunyikan (`print:hidden`).
2. Latar halaman berubah menjadi putih bersih (`#FFFFFF`) agar hemat tinta saat dicetak.
3. Yang tercetak hanya kontainer **Nota Pembayaran Resmi**: Logo KMerch, Kode Pesanan (`KM-YYYYMMDD-XXXX`), Status (`DIBAYAR • SIAP DIAMBIL` / `SELESAI`), Data Pembeli, Jadwal & Alamat Store Pickup, Rincian Kucing & Harga, serta Total Dibayar.
