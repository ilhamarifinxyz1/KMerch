# KMerch — Kitty E-Commerce Platform

> Platform web e-commerce khusus penjualan kucing peliharaan dengan profil lengkap, pembayaran terintegrasi Midtrans, dan alur pengambilan langsung di toko (*store pickup*).

Repository: https://github.com/ilhamarifinxyz1/KMerch.git  
Live Frontend (Cloudflare Workers): https://kmerch.ia3001148.workers.dev/  
Figma Design System: https://www.figma.com/design/LDceDPSGpnFJJndKAe252O

---

## Struktur Lingkungan Kerja (SDLC)

Project ini disusun mengikuti tahapan **Software Development Life Cycle (SDLC)** agar setiap keputusan bisnis, desain teknis, implementasi, pengujian, dan operasional terdokumentasi rapi untuk pengembangan jangka panjang maupun *handover* ke programmer berikutnya.

| Folder | Tahap SDLC | Isi & Tanggung Jawab | Status |
| :--- | :--- | :--- | :--- |
| `101/` | *Client Brief & Raw Assets* | Dokumen konsep awal klien (`Deskripsi_Ide_KMerch.docx`), panduan desain UI (`Panduan_Palet_Warna_&_Arahan_Desain_UI-KMerch.docx`), logo original, dan foto mentah kucing (Caca, Cici, Adi). **Arsip read-only.** | Selesai |
| `planning_and_analysis/` | **1. Planning & Analysis** | PRD, *User Stories*, *User Flows*, *Task Breakdown / Roadmap*, dan spesifikasi data awal. | Selesai |
| `design/` | **2. System & UI Design** | Arsitektur sistem, ERD database PostgreSQL, *API Contract*, *Wireframe* & spesifikasi UI + [File Figma Resmi](https://www.figma.com/design/LDceDPSGpnFJJndKAe252O). | Selesai |
| `development/` | **3. Development** | *Source code* aplikasi (`frontend/` React + Vite + TS, `backend/` Go API), migrasi DB, dan *automated tests*. | Selesai (M3.1–M3.5) |
| `testing/` | **4. Testing & QA** | *Test Plan*, *Manual QA Checklist*, laporan UAT, dan *Bug Log*. | Selesai (All Tests PASS) |
| `deployment/` | **5. Deployment** | Panduan deploy (Cloudflare Workers + Backend Go + Supabase), `render.yaml`, `wrangler.jsonc`, CI/CD, dan *Release Notes*. | Selesai (Live v1.0.0) |
| `maintenance/` | **6. Maintenance** | *Runbook* operasional, panduan Admin, *Changelog*, dan daftar pengembangan lanjutan (*Post-MVP*). | Selesai |

---

## Ringkasan Tech Stack (MVP)

- **Frontend**: React.js + Vite + TypeScript + Tailwind CSS (deploy ke **Cloudflare Pages / Workers Static Assets**)
- **Backend**: Go (`chi` / `gin`, `pgx` / `GORM`, `midtrans-go`, JWT auth) (deploy ke container hosting seperti Render/Fly.io/Railway di balik proxy Cloudflare)
- **Database & Storage**: PostgreSQL & Object Storage di **Supabase**
- **Payment Gateway**: **Midtrans Snap** (Sandbox untuk MVP)
- **Model Transaksi**: *Guest Checkout* dengan Kode Pesanan unik, *booking lock* 30 menit, nota pembayaran web (cetak/PDF), dan pengambilan langsung di toko (*Store Pickup*).

---

## Navigasi Cepat Dokumen

1. [Dokumen Konsep Awal Klien (`101/Deskripsi_Ide_KMerch.docx`)](101/Deskripsi_Ide_KMerch.docx)
2. [Panduan Palet Warna & Arahan Desain UI (`101/Panduan_Palet_Warna_&_Arahan_Desain_UI-KMerch.docx`)](101/Panduan_Palet_Warna_%26_Arahan_Desain_UI-KMerch.docx)
3. [Product Requirements Document (`planning_and_analysis/01_PRD.md`)](planning_and_analysis/01_PRD.md)
4. [User Stories & Flows (`planning_and_analysis/02_User_Stories_and_Flows.md`)](planning_and_analysis/02_User_Stories_and_Flows.md)
5. [Task Breakdown & Roadmap (`planning_and_analysis/03_Task_Breakdown_and_Roadmap.md`)](planning_and_analysis/03_Task_Breakdown_and_Roadmap.md)
6. [Spesifikasi Data Awal (`planning_and_analysis/04_Initial_Seed_Data_Spec.md`)](planning_and_analysis/04_Initial_Seed_Data_Spec.md)
7. [System Architecture (`design/01_System_Architecture.md`)](design/01_System_Architecture.md)
8. [Database ERD (`design/02_Database_ERD.md`)](design/02_Database_ERD.md)
9. [REST API Contract (`design/03_API_Contract.md`)](design/03_API_Contract.md)
10. [UI/UX Design System & Wireframe Spec (`design/04_UI_UX_Wireframe_Spec.md`)](design/04_UI_UX_Wireframe_Spec.md)
11. [Figma Design System & MVP Screens](https://www.figma.com/design/LDceDPSGpnFJJndKAe252O)
12. [Test Plan & Cases (`testing/01_Test_Plan_and_Cases.md`)](testing/01_Test_Plan_and_Cases.md)
13. [UAT Report & Bug Log (`testing/02_UAT_Report_and_Bug_Log.md`)](testing/02_UAT_Report_and_Bug_Log.md)
14. [Deployment Guide (`deployment/01_Deployment_Guide.md`)](deployment/01_Deployment_Guide.md)
15. [Release Notes v1.0.0 (`deployment/02_Release_Notes_v1.0.md`)](deployment/02_Release_Notes_v1.0.md)
16. [Panduan Operasional Admin (`maintenance/01_Admin_Operation_Guide.md`)](maintenance/01_Admin_Operation_Guide.md)
17. [Runbook & Troubleshooting (`maintenance/02_Runbook_and_Troubleshooting.md`)](maintenance/02_Runbook_and_Troubleshooting.md)
18. [Changelog & Post-MVP Backlog (`maintenance/03_Changelog_and_Backlog.md`)](maintenance/03_Changelog_and_Backlog.md)
