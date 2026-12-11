# Runbook Operasional & Troubleshooting — KMerch

Panduan teknis bagi developer atau operator untuk menjaga layanan **KMerch** tetap berjalan lancar, mengaktifkan ulang backend lokal/tunnel, serta menangani insiden umum.

---

## 1. Mengaktifkan Kembali Backend Go + Cloudflare Quick Tunnel (Mode Demo/Lokal)

Setiap kali komputer dimatikan atau terminal ditutup, jalankan 4 langkah berikut agar situs live **`https://kmerch.ia3001148.workers.dev/`** kembali terhubung penuh:

1. **Terminal 1 — Nyalakan Backend Go**:
   ```powershell
   cd d:\User\mini_project\KMerch\development\backend
   go run ./cmd/server
   ```
   *(Pastikan `FRONTEND_URL=https://kmerch.ia3001148.workers.dev` terisi di `development/backend/.env`.)*

2. **Terminal 2 — Nyalakan Cloudflare Quick Tunnel**:
   ```powershell
   cloudflared tunnel --url http://localhost:8080
   ```
   Salin URL publik baru yang muncul (contoh: `https://kata-acak-baru.trycloudflare.com`).

3. **Perbarui URL Tunnel di Frontend & Midtrans**:
   - Ubah `VITE_API_BASE_URL` di `development/frontend/.env` menjadi `https://kata-acak-baru.trycloudflare.com/api/v1`, lalu jalankan di Terminal 3:
     ```powershell
     cd d:\User\mini_project\KMerch\development\frontend
     npm run build
     npx wrangler deploy
     ```
   - *(Untuk webhook real-time)* Buka `https://dashboard.sandbox.midtrans.com/settings/payment/notification` → perbarui **Payment notification URL** menjadi `https://kata-acak-baru.trycloudflare.com/api/v1/webhooks/midtrans` → klik **Save**.

4. **Verifikasi Cepat**:
   - `GET https://kata-acak-baru.trycloudflare.com/api/v1/health` → `"status": "ok"`, `"db": "connected"`.
   - Buka `https://kmerch.ia3001148.workers.dev/` → katalog kucing tampil normal.

---

## 2. Troubleshooting Insiden Umum

| Gejala | Kemungkinan Penyebab | Langkah Penanganan |
| :--- | :--- | :--- |
| **Katalog menampilkan "Gagal Memuat Katalog" / CORS Error** | Backend mati, URL tunnel berubah, atau `FRONTEND_URL` di backend tidak cocok dengan domain Cloudflare. | Pastikan `go run ./cmd/server` & `cloudflared` aktif, samakan `FRONTEND_URL` (tanpa trailing slash), lalu rebuild & `npx wrangler deploy`. |
| **Status pesanan tetap `Menunggu Pembayaran` setelah bayar** | Webhook Midtrans belum mencapai server atau *Notification URL* belum diperbarui. | Klik tombol **"Cek / Refresh Status"** di halaman `/orders/:orderCode` (memicu *Auto-Sync Midtrans Status API* server-to-server) dan cek URL di *Midtrans → Settings → Payment → Notification*. |
| **Kucing tertahan di status `RESERVED` > 30 menit** | Server Go sempat mati sebelum *Expiry Worker* (interval 1 menit) berjalan. | Nyalakan kembali server Go — dalam maks. 1 menit `ReleaseExpiredOrders` otomatis melepas kucing ke `AVAILABLE`. |
| **Midtrans menolak checkout (`400 gross_amount`)** | Total keranjang melebihi batas resmi Midtrans Snap (`Rp 99.999.999.999`). | Backend otomatis melakukan *compensating rollback* (kucing kembali `AVAILABLE`). Pastikan harga kucing tidak melebihi batas Midtrans. |
| **Upload foto Admin gagal (`502` / `SUPABASE_SERVICE_ROLE_KEY`)** | `SUPABASE_SERVICE_ROLE_KEY` belum diisi di backend `.env` atau bucket `cat-photos` terhapus. | Cek key di *Supabase Dashboard → Settings → API Keys* dan pastikan bucket publik `cat-photos` ada di *Supabase Storage*. |

---

## 3. Rotasi Kredensial & Keamanan

Lakukan rotasi berkala (atau segera jika terjadi kebocoran secret):
1. **`JWT_SECRET`**: Generate string acak baru (`python -c "import secrets; print(secrets.token_hex(32))"`), ganti di `.env` / hosting backend, lalu restart server (semua sesi Admin lama otomatis logout).
2. **`MIDTRANS_SERVER_KEY` & `MIDTRANS_SIGNATURE_KEY`**: Regenerate di *Midtrans Dashboard → Settings → Access Keys*, perbarui di `.env` backend, lalu restart server.
3. **`SUPABASE_SERVICE_ROLE_KEY`**: Rotate di *Supabase Dashboard → Settings → API Keys*, perbarui di `.env` backend.
4. **Reset Password Admin**: Ubah `ADMIN_INITIAL_PASSWORD` di `development/backend/.env`, jalankan `go run ./cmd/seed`, lalu hapus/kosongkan kembali nilai password plaintext tersebut jika sudah tidak diperlukan.

---

## 4. Backup & Pemulihan Database (Supabase)
- **Otomatis**: Supabase mengelola *daily backups* untuk database PostgreSQL `ycgyuffoiggihuwyklra`.
- **Manual Snapshot**: Gunakan `pg_dump "$DATABASE_URL" > backup_kmerch_YYYYMMDD.sql` secara berkala sebelum melakukan perubahan skema besar.
- **Replikasi Skema Baru**: File DDL resmi selalu tersimpan di [000001_init_schema.sql](../development/backend/migrations/000001_init_schema.sql) dan data awal di [000002_seed_initial_data.sql](../development/backend/migrations/000002_seed_initial_data.sql).
