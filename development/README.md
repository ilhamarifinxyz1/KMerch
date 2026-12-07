# KMerch — Development Guide

Panduan menjalankan aplikasi **KMerch** secara lokal (Frontend React + Backend Go + Database PostgreSQL Supabase).

## Struktur Folder
- `backend/` — REST API Go (`go-chi/chi/v5`, `jackc/pgx/v5`), SQL migrations (`migrations/`), script seed admin (`cmd/seed`), dan `Dockerfile`.
- `frontend/` — SPA React + Vite + TypeScript + Tailwind CSS v4 dengan *Design Tokens* resmi KMerch (60-30-10) dan aset gambar teroptimasi (`public/images/*.webp`).

---

## 1. Menjalankan Backend Go (`http://localhost:8080`)

1. Masuk ke folder `development/backend`:
   ```powershell
   cd development/backend
   ```
2. Salin template environment dan isi nilai rahasia (`DATABASE_URL` dari Supabase Dashboard → *Project Settings → Database → Connection string URI*, serta kredensial Admin/Midtrans):
   ```powershell
   Copy-Item .env.example .env
   ```
3. *(Opsional — untuk membuat akun Admin awal setelah `ADMIN_INITIAL_PASSWORD` diisi di `.env`)*:
   ```powershell
   go run ./cmd/seed
   ```
4. Jalankan server API:
   ```powershell
   go run ./cmd/server
   ```
5. Uji endpoint kesehatan:
   `GET http://localhost:8080/api/v1/health`

---

## 2. Menjalankan Frontend React (`http://localhost:5173`)

1. Masuk ke folder `development/frontend`:
   ```powershell
   cd development/frontend
   ```
2. Salin template environment:
   ```powershell
   Copy-Item .env.example .env
   ```
3. Instal dependensi dan jalankan server lokal:
   ```powershell
   npm install
   npm run dev
   ```
4. Buka browser ke `http://localhost:5173`.
