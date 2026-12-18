# Complete Implementation Draft — Sistem Arsip & Pendataan Kelurahan Manukan Kulon (SADEKA)

**Project Code:** PRJ-01  
**Client:** Kelurahan Manukan Kulon, Kecamatan Tandes, Kota Surabaya (Ibu Ika Septin Ayuningtyas, A.Md., S.A.P)  
**Project Manager:** Fawazurayhan  
**Developers:** Alfino Jauhar, Tri Rianto Utomo  
**Methodology:** Scrum (Adaptive / Agile) — 16-Week Semester Constraint  
**Target Stack:** Next.js (App Router, TypeScript) + Tailwind CSS + Prisma ORM + PostgreSQL  
**Deployment:** Free-tier Primary (Vercel + Supabase) & Optional Self-Host/VPS (Docker Compose)

---

## 1. Document Index

This implementation draft is split into modular technical specifications under `docs/`:

| Document | Contents | WBS Reference |
|---|---|---|
| **[IMPLEMENTATION_DRAFT.md](./IMPLEMENTATION_DRAFT.md)** (this file) | Reconciled scope, module specs, state machines, UI/routing blueprint, & sprint execution plan | 1.1–1.6 |
| **[architecture.md](./architecture.md)** | Full-stack architecture, folder layout, auth/session security, `StorageAdapter` (Supabase + Local), Docker & Vercel deployment, scheduled backups | 1.3.3, 1.4.1, 1.4.6, 1.6.1 |
| **[database-schema.md](./database-schema.md)** | Mermaid ERD, complete `prisma/schema.prisma`, unique/FK integrity rules, & seed data | 1.3.2, 1.4.6 (A72) |
| **[api-spec.md](./api-spec.md)** | Complete REST Route Handler contract, query filters, error codes, & private file endpoints | 1.4.1–1.4.6 |
| **[testing-plan.md](./testing-plan.md)** | Unit/integration/E2E strategy & RTM-mapped test matrix (`TC-01`–`TC-11`) for >=95% UAT pass | 1.5.1–1.5.3 |

---

## 2. Source-of-Truth Reconciliation (SRS vs. Project Charter)

During document review, several discrepancies were identified between `Dokumen SRS.pdf` and `Manajemen Proyek_revisi.pdf` (including leftover *E-Pusklaster / Puskesmas Sedati* template sections in SRS Bab 1.2, 1.4, 4.6, 5.2–5.4, 6.2, 6.4, and Bab 8). The decisions below establish the **authoritative implementation baseline**:

| Topic | Discrepancy in Docs | Approved Implementation Decision |
|---|---|---|
| **Domain Baseline** | SRS contains leftover Puskesmas/Bidan sections | Strictly implement **Kelurahan Manukan Kulon** specs only (`Manajemen Proyek_revisi.pdf` + SRS Bab 1.1, 1.3, 2, 3, 4.1–4.5, 5.1, 6.1, 6.3, 7). |
| **Account Registration** | WBS 1.4.1 says accounts created inside app (no roles); SRS 5.1.1 shows public `/register` needing admin approval | **Internal account creation only** (`/akun`) by any logged-in pegawai, strictly **no roles**, plus CLI seed script for initial bootstrap account. Login accepts email kedinasan or username + password (`bcrypt`). |
| **OCR / Smart Document** | SRS Sequence Diagrams 3.14 & 3.20 and ERD mention `Smart Document` / `hasil_OCR` | **Excluded (Out of Scope)** per Charter 1.7. Manual PDF/photo upload only (max `10 MB`). |
| **SKAW Tracking Stages** | Activity Diagram 3.11 has 6 kelurahan–kecamatan stages; SRS 5.1.7 mockup has 4 generic statuses | Implement the **6 real stages** from Activity Diagram 3.11 + optional **`PERLU_REVISI`** status, with timestamped tracking logs & multi-heir support. |
| **Privacy Masking & Dashboard** | SRS 5.1 shows Dashboard charts & masked NIK/NIP/initials in list tables | **Included**: Dashboard summary + monthly letter chart + list-view masking (full values visible on Detail/Edit pages). |
| **Out-of-Scope Items** | Mentioned in interviews or templates | Explicitly excluded: native mobile apps, citizen/public portal, Beasiswa/Taspen/Asabri/STNK-BPKB records, payment gateway, WhatsApp API/external integrations, RBAC/roles, bulk hardcopy scanning. |

---

## 3. UI/UX & Routing Blueprint (Matching SRS Bab 5.1)

### 3.1 Visual & Navigation System
- **Layout:** Fixed dark-slate left sidebar (`#111827` / `#18181B`) with Kelurahan Manukan Kulon header + grouped navigation matching the 4 organizational units, paired with a clean light workspace (`#F9FAFB` / `#FFFFFF`), top breadcrumb bar, logged-in user badge, and bottom Logout action.
- **Usability Standards (`NFR-03.1`, `NFR-03.2`):**
  - Consistent table structure: Search input + Filter dropdowns + total record badge + Paginated table + `Detail | Edit | Hapus` row actions.
  - Every mandatory form field labeled with a visible red asterisk (`*`) via a shared `<RequiredLabel />` component.
  - Every `Hapus` action opens a shared `<ConfirmDeleteModal />` displaying the item name and warning *"Tindakan ini tidak dapat dibatalkan"* (`NFR-02.1`).

### 3.2 Application Route Map

| Route | Sidebar Section | Module & WBS | Key Screens |
|---|---|---|---|
| `/login` | Public | Autentikasi (`1.4.1`) | Split-screen login (Kelurahan identity left, email/username + password + "Ingat saya" right) |
| `/` | Utama | Dashboard (`1.4.6`) | 4 summary cards (Penduduk, Surat Masuk, UMKM, Agenda), latest 4 agendas, monthly Surat Masuk/Keluar bar chart (year selector), quick action cards |
| `/agenda` | Sekretariat | Agenda & Pengingat (`1.4.2.1`) | List/filter (Kelurahan, PKK, Status), Create/Edit modal/page, Detail page, **Global H-1 Reminder Modal** |
| `/surat` | Sekretariat | Pengelolaan Surat (`1.4.2.2`) | 2 Tabs (`Surat Masuk`, `Surat Keluar`), date/status/keyword filter, Create/Edit + PDF upload (10 MB), Detail + inline PDF viewer |
| `/pegawai` | Sekretariat | Data Pegawai (`1.4.2.3`) | List (masked NIP), filter ASN/PPPK & Aktif/Cuti, Detail with tabs/sections for Biodata, Riwayat Diklat (+ sertifikat PDF), & Dokumen Pendukung |
| `/penduduk` | Pemerintahan & Layanan Publik | Data Penduduk (`1.4.3.1`) | List (masked NIK), multi-filter (Status, RT/RW, Gender), Create/Edit (16-digit NIK check), Detail + Quick "Ubah Status" modal + Status History timeline |
| `/ahli-waris` | Pemerintahan & Layanan Publik | SKAW (`1.4.3.2`) | List + status filter, Create/Edit (Penduduk autocomplete for pewaris, pemohon, & multiple heirs + PDF uploads), **Tracking Page** (summary + 6-stage timeline + document completeness checklist) |
| `/kesejahteraan` | Kesejahteraan Rakyat & Perekonomian | Data Kesejahteraan (`1.4.4.1`) | 4 Tabs (`Stunting`, `Ibu Hamil`, `Rutilahu`, `Putus Sekolah`) with program-specific columns & initial masking, Penduduk autocomplete (mandatory), RW/Status filter |
| `/umkm` | Kesejahteraan Rakyat & Perekonomian | Data UMKM (`1.4.4.2`) | List + Jenis Usaha/Status/RW filter, Create/Edit (optional NIB), Detail |
| `/infrastruktur` | Ketenteraman, Ketertiban & Pembangunan | Data Infrastruktur (`1.4.5`) | 3 Tabs (`Saluran`, `PJU`, `CCTV`), Create/Edit (lat/lng, PIC, saluran `p x l`, photo/file upload), **Detail Lokasi Page** (Leaflet/OSM map preview + "Buka di Google Maps" button + inspection notes) |
| `/akun` | Pengaturan / Topbar | Akun Pegawai (`1.4.1`) | Internal pegawai login account list, Create account, Reset password, Activate/Deactivate |

---

## 4. Core Module Logic & Behavioral Specifications

### 4.1 H-1 Agenda Reminder Pop-Up (`FR-01.3`, A41)
- **Trigger:** Runs inside `(dashboard)/layout.tsx` once per page mount by calling `GET /api/agenda/reminders`.
- **Server Calculation:** Computes tomorrow's date (`today + 1 day`) in `Asia/Jakarta` (WIB) timezone and queries all `Agenda` rows where `tanggal = tomorrow` AND `status = TERJADWAL` (both `KELURAHAN` and `PKK`).
- **Dismissal UX:** If reminders exist, displays `<H1ReminderModal />` listing each agenda's time, title, category badge, location, and PIC with a direct link to `/agenda/[id]`. Clicking *"Tutup untuk hari ini"* saves `sadeka_h1_dismissed_<userId>_<YYYY-MM-DD>` in `localStorage` so it won't re-pop until the next day (or if a new H-1 agenda is added).

### 4.2 SKAW 6-Stage Tracking State Machine (`FR-02.6`, A58)
```mermaid
stateDiagram-v2
    [*] --> DITERIMA_PELAYANAN : Pengajuan dibuat
    DITERIMA_PELAYANAN --> VERIFIKASI_PELAYANAN
    VERIFIKASI_PELAYANAN --> PERLU_REVISI : Berkas belum lengkap
    PERLU_REVISI --> VERIFIKASI_PELAYANAN : Berkas diperbaiki
    VERIFIKASI_PELAYANAN --> MENUNGGU_TTD_SEKRETARIS : Berkas valid
    MENUNGGU_TTD_SEKRETARIS --> DIKIRIM_KE_KECAMATAN
    DIKIRIM_KE_KECAMATAN --> DIPROSES_KECAMATAN
    DIPROSES_KECAMATAN --> SELESAI_DI_KELURAHAN : Berkas kembali & terbit
    SELESAI_DI_KELURAHAN --> [*]
```
- Every transition calls `POST /api/skaw/[id]/tracking`, atomically updating `SuratAhliWaris.statusTerkini`, setting `tanggalSelesai = now()` upon reaching `SELESAI_DI_KELURAHAN`, and appending an immutable `TrackingSkaw` log entry with `waktu`, `keterangan`, and `updatedById`.

### 4.3 Privacy Masking Helpers (`src/lib/masking.ts`)
- **NIK (16 digits):** `3578091205951042` → `**** **** **** 1042` (shown in `/penduduk` list table; full NIK on `/penduduk/[id]` and edit form).
- **NIP:** `198504122010011012` → `**** **** 0012` (last 4 digits visible in `/pegawai` list table; full NIP on `/pegawai/[id]`).
- **Kesejahteraan Names:** `Budi Santoso` → `B. S.` or `Anak A.` (initials in `/kesejahteraan` list table; full linked resident name on `/kesejahteraan/[id]`).

### 4.4 Infrastructure Location & Map Preview (`FR-04.4`, A69)
- Uses **Leaflet + OpenStreetMap tiles** (loaded dynamically with `next/dynamic({ ssr: false })`) — 100% free, zero API key required.
- Displays a pin at `(latitude, longitude)` on `/infrastruktur/[id]` and renders an external button:  
  `https://www.google.com/maps?q=${latitude},${longitude}` (opens in new tab).

---

## 5. Sprint Execution Plan (2-Developer Resource-Leveled)

> **Critical Path & Bottleneck Note:** `Manajemen Proyek_revisi.pdf` (p. 57) notes that the un-leveled CPM schedule starts 8 dev tasks simultaneously on Day 47.17 for 2 developers (**Alfino Jauhar** & **Tri Rianto Utomo**). The 4-sprint plan below levels their workload while prioritizing the **Critical Path** (`1.4.6 → 1.4.1 → 1.4.3.1 → 1.4.3.2`) first.

### Sprint 1 — Foundation, Auth & Critical Path Start (WBS 1.4.6, 1.4.1)
- **Dev 1 (Backend/Infra):** Repo setup (`A71`), Prisma schema + migrations + RT/RW & bootstrap seed (`A72`), Auth API (`bcrypt` + JWT cookie + middleware) (`A35`, `A36`), `StorageAdapter` (Supabase + Local) & `/api/files/*` (`A75`), Docker Compose setup.
- **Dev 2 (Frontend/UI):** Shared dark-sidebar Layout & Navbar (`A73`), Login page (`A35`), `<RequiredLabel />` (`A74`), `<ConfirmDeleteModal />` (`A76`), reusable `<DataTable />` & `<FileUploadField />`, Internal Account Management `/akun` (`A37`).
- **QA:** Finalize test cases `TC-01`–`TC-10` (`A77`), run `TC-01` & `TC-10` smoke tests (`A38`).

### Sprint 2 — Critical Path: Pemerintahan & Sekretariat Core (WBS 1.4.3, 1.4.2.1–2)
- **Dev 1:** Modul **Data Penduduk** CRUD, unique 16-digit NIK, status update + history, multi-filter (`A51`–`A55`) → Modul **SKAW** relasi penduduk, multi-heir, PDF upload, 6-stage tracking (`A56`–`A59`). *(Unblocks Critical Path!)*
- **Dev 2:** Modul **Agenda & Pengingat H-1** (Kelurahan & PKK filter + global pop-up) (`A39`–`A42`) → Modul **Pengelolaan Surat** (Masuk/Keluar tabs, unique nomor surat, PDF inline viewer) (`A43`–`A46`).
- **QA:** Execute black-box testing on `TC-02`, `TC-03`, `TC-05`, `TC-06` (`A78`–`A79`).

### Sprint 3 — Pegawai, Kesejahteraan, UMKM, Infrastruktur & Dashboard (WBS 1.4.2.3, 1.4.4, 1.4.5)
- **Dev 1:** Modul **Data Kesejahteraan** (4 tabs, mandatory `Penduduk` FK, initials masking, filters) (`A60`–`A62`) → Modul **Data UMKM** (`A63`–`A65`) → Dashboard `/api/dashboard/summary`.
- **Dev 2:** Modul **Data Pegawai** (ASN/PPPK, Riwayat Diklat + sertifikat, Dokumen Pendukung) (`A47`–`A50`) → Modul **Data Infrastruktur** (Saluran/PJU/CCTV, photo/file upload, Leaflet preview + Google Maps link) (`A66`–`A70`) → Dashboard UI & monthly chart.
- **QA:** Execute black-box testing on `TC-04`, `TC-07`, `TC-08`, `TC-09` (`A78`–`A79`).

### Sprint 4 — Integration Testing, UAT, Production Deploy & Handover (WBS 1.5, 1.6, 1.1.4)
- **QA + Devs:** End-to-end Integration Testing (`A80`–`A82`), bug fixing, and **UAT** with pegawai from all 4 sections (`A83`–`A85`, target >= 95% pass + <= 1 min search time).
- **Devs:** Deploy to Vercel + Supabase (and verify Docker Compose build), configure HTTPS & scheduled backups (`A86`–`A88`), run production smoke test & backup restore drill (`A89`).
- **System Analysts + All Team:** Finalize User Manual with screenshots (`A90`–`A92`), conduct pegawai training (`A93`–`A94`), and sign Berita Acara Serah Terima (`A14`–`A16`).

---

## 6. Pre-Implementation Readiness Checklist

Before scaffolding the codebase, confirm:
- [ ] Master RT/RW list for Kelurahan Manukan Kulon received from client (for `prisma/seed.ts`).
- [ ] Supabase Free Tier project created (`DATABASE_URL`, `DIRECT_URL`, private bucket `sadeka-private`) and Vercel project linked to GitHub repo.
- [ ] Initial bootstrap pegawai credentials agreed upon for production seeding.
- [ ] Client sign-off on Scope Baseline v1.0 & this Implementation Draft.
