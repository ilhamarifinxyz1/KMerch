# Deployment Guide — KMerch MVP (v1.0)

Panduan lengkap untuk men-deploy **KMerch** ke cloud secara end-to-end:
- **Database & Storage**: Supabase (`ycgyuffoiggihuwyklra`, region `ap-southeast-1`)
- **Backend Go API**: Render (`render.yaml` Blueprint — region `singapore`, Docker)
- **Frontend React SPA**: Cloudflare Pages / Workers Static Assets (`wrangler.jsonc`)
- **Payment Gateway**: Midtrans Snap (Sandbox → Production)
- **CI/CD**: GitHub Actions (`.github/workflows/ci.yml`)

---

## 1. Prasyarat
1. Akun **GitHub** yang terhubung ke repository `https://github.com/ilhamarifinxyz1/KMerch.git`.
2. Akun **Supabase** (`https://ycgyuffoiggihuwyklra.supabase.co`) — skema 5 tabel & bucket `cat-photos` sudah aktif.
3. Akun **Render** (`https://render.com`) untuk hosting Backend Go (Docker, tier gratis).
4. Akun **Cloudflare** (`https://dash.cloudflare.com`) untuk hosting Frontend React.
5. Akun **Midtrans** (Sandbox untuk uji publik, atau Production setelah verifikasi bisnis).

---

## 2. Langkah 1 — Deploy Backend Go ke Render

Repository ini sudah dilengkapi Blueprint [render.yaml](../render.yaml) di root project dan multi-stage [Dockerfile](../development/backend/Dockerfile).

1. Login ke [Render Dashboard](https://dashboard.render.com) → klik **New +** → **Blueprint**.
2. Pilih repository **`ilhamarifinxyz1/KMerch`** (branch `main`).
3. Render otomatis membaca `render.yaml` (`kmerch-api`, region `singapore`, `rootDir: development/backend`, health check `/api/v1/health`).
4. Isi variabel environment rahasia (`sync: false`) yang diminta Render:
   - `DATABASE_URL`: URI **Transaction Pooler (port 6543)** dari Supabase Dashboard → tombol **Connect**.
   - `SUPABASE_SERVICE_ROLE_KEY`: Secret key / `service_role` key dari Supabase Dashboard → *Settings → API Keys*.
   - `MIDTRANS_SERVER_KEY`: Server Key dari Midtrans Dashboard → *Settings → Access Keys*.
   - `MIDTRANS_SIGNATURE_KEY`: Signature Secret Key dari Midtrans Dashboard (jika terpisah dari Server Key).
   - `MIDTRANS_CLIENT_KEY`: Client Key dari Midtrans Dashboard.
   - `FRONTEND_URL`: sementara isi `http://localhost:5173`, lalu perbarui dengan URL Cloudflare setelah Langkah 2 selesai.
   *(Catatan: `JWT_SECRET` otomatis di-generate aman oleh Render melalui `generateValue: true`.)*
5. Klik **Apply** dan tunggu build Docker selesai.
6. Verifikasi backend aktif dengan membuka:
   `https://<nama-service>.onrender.com/api/v1/health`
   Pastikan responsnya: `{"success":true,"data":{"db":"connected","service":"kmerch-api","status":"ok"}}`.

---

## 3. Langkah 2 — Deploy Frontend React ke Cloudflare

### Opsi A: Auto-Deploy via Cloudflare Dashboard (Disarankan)
1. Login ke [Cloudflare Dashboard](https://dash.cloudflare.com) → **Workers & Pages** → **Create** → pilih **Pages** (atau **Workers** dengan Git integration) → **Connect to Git**.
2. Pilih repository **`ilhamarifinxyz1/KMerch`** (branch `main`).
3. Atur konfigurasi build:
   - **Root directory**: `development/frontend`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Tambahkan **Environment Variables** (Production & Preview):
   - `VITE_API_BASE_URL`: `https://<nama-service>.onrender.com/api/v1`
   - `VITE_MIDTRANS_CLIENT_KEY`: Client Key Midtrans (Sandbox/Production)
   - `VITE_MIDTRANS_SNAP_URL`: `https://app.sandbox.midtrans.com/snap/snap.js` *(ganti ke `https://app.midtrans.com/snap/snap.js` saat Production)*
5. Klik **Save and Deploy**.
6. Setelah mendapat URL Cloudflare (misal `https://kmerch-web.pages.dev` atau custom domain), kembali ke **Render → Environment** dan perbarui `FRONTEND_URL` menjadi URL Cloudflare tersebut (agar CORS mengizinkan domain produksi).

### Opsi B: Deploy Manual via Wrangler CLI (`wrangler.jsonc`)
Konfigurasi [development/frontend/wrangler.jsonc](../development/frontend/wrangler.jsonc) sudah mendukung SPA fallback (`single-page-application`).
```powershell
cd development/frontend
npm run build
npx wrangler login
npx wrangler deploy
```

---

## 4. Langkah 3 — Hubungkan Webhook Midtrans ke Backend Produksi

1. Buka **Midtrans Dashboard** (Sandbox/Production) → **Settings** → **Configuration**.
2. Pada kolom **Payment Notification URL**, masukkan:
   `https://<nama-service>.onrender.com/api/v1/webhooks/midtrans`
3. Klik **Update**. Mulai saat ini, setiap pembayaran (QRIS, Virtual Account, GoPay, Kartu) akan langsung mendorong status `settlement`/`expire` ke backend KMerch secara real-time (dengan verifikasi SHA-512), di samping mekanisme *Auto-Sync Status API* yang sudah aktif.

---

## 5. Checklist Verifikasi Pasca-Deploy (Smoke Test)
- [ ] `GET https://<api>/api/v1/health` mengembalikan `status: ok` & `db: connected`.
- [ ] Halaman utama Cloudflare menampilkan katalog **Caca**, **Cici**, dan **Adi** beserta foto `.webp`.
- [ ] Refresh langsung di `/cats/caca-persia` dan `/track` tidak mengembalikan `404` (SPA routing aktif).
- [ ] Login Admin di `/admin/login` berhasil dan KPI dashboard tampil.
- [ ] Uji 1 transaksi Midtrans Sandbox penuh dari Checkout → Bayar → Webhook → Nota PDF → Konfirmasi Pickup di Admin.
