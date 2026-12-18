# System Architecture & Deployment Specification

**Project:** Sistem Arsip dan Pendataan Kelurahan Manukan Kulon (SADEKA)  
**WBS Reference:** 1.3.3 Desain Arsitektur Sistem, 1.4.1 Modul Autentikasi, 1.4.6 Komponen Bersama, 1.6.1 Deployment  
**Stack:** Next.js (App Router, TypeScript) + Tailwind CSS + Prisma ORM + PostgreSQL  

---

## 1. Architectural Overview

SADEKA is a **full-stack monolithic web application** built with Next.js App Router. A single codebase serves both the React UI (Server Components + Client Components) and the backend REST API / Route Handlers, minimizing deployment complexity for a 2-developer student team while satisfying all functional (FR-01–FR-04) and non-functional (NFR-01–NFR-05) requirements.

```mermaid
flowchart TB
    Browser["Pegawai Browser (Desktop / Laptop / Mobile)"]
    
    subgraph App["Next.js Full-Stack App (Vercel or Docker)"]
        MW["Edge/Node Middleware (Auth Guard)"]
        UI["App Router Pages & UI Components"]
        API["Route Handlers (/api/*)"]
        FileProxy["Authenticated File Proxy (/api/files/[id])"]
        StorageAdapter["StorageAdapter Interface"]
        Prisma["Prisma ORM"]
    end

    subgraph Cloud["Primary: Free-Tier Cloud"]
        SupaDB[("Supabase PostgreSQL")]
        SupaStore[("Supabase Storage (Private Bucket)")]
    end

    subgraph SelfHost["Optional: Self-Host / VPS (Docker)"]
        LocalDB[("PostgreSQL 16 Container")]
        LocalDisk[("Private Volume (/app/storage - outside public/)")]
    end

    Browser -->|HTTPS| MW
    MW -->|Unauthenticated| Login["/login (Redirect or 401)"]
    MW -->|Authenticated| UI
    MW -->|Authenticated| API
    MW -->|Authenticated| FileProxy
    UI --> API
    API --> Prisma
    API --> StorageAdapter
    FileProxy --> StorageAdapter
    Prisma -.->|Cloud Mode| SupaDB
    Prisma -.->|Docker Mode| LocalDB
    StorageAdapter -.->|STORAGE_DRIVER=supabase| SupaStore
    StorageAdapter -.->|STORAGE_DRIVER=local| LocalDisk
```

### Core Architectural Principles
1. **Zero Public Data Exposure (NFR-01.1, NFR-05.1):** Every page except `/login` and every `/api/*` endpoint except `/api/auth/login` and `/api/health` requires a valid authenticated session.
2. **Private File Storage Outside `public/` (WBS 1.3.3):** Uploaded PDFs and photos are **never** stored in Next.js `public/` or in a public cloud bucket. All files are served exclusively through `/api/files/[id]` after session verification, with `Content-Disposition: inline` so PDFs open in the browser's native PDF viewer (matching Charter 1.4).
3. **Zero-Role Flat Access Model (Charter 1.4, WBS 1.4.1):** All authenticated pegawai accounts have equal access to all modules. No RBAC complexity; account creation is restricted to already-authenticated pegawai from inside the app.
4. **Dual-Mode Portability:** Switching between Free-Tier Cloud (Vercel + Supabase) and Self-Hosted Docker/VPS requires **zero code changes**—only environment variables (`DATABASE_URL`, `STORAGE_DRIVER`).

---

## 2. Project Directory Structure

```text
sadeka-manukan-kulon/
├── prisma/
│   ├── schema.prisma              # Full relational schema (see database-schema.md)
│   ├── migrations/                # Versioned SQL migrations
│   └── seed.ts                    # Master RT/RW, initial pegawai account bootstrap
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   └── login/page.tsx     # Public login page
│   │   ├── (dashboard)/           # Protected layout with Sidebar + Topbar + H-1 Modal
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx           # Dashboard ringkasan
│   │   │   ├── agenda/            # Modul Agenda & Pengingat (Kelurahan & PKK)
│   │   │   ├── surat/             # Modul Surat Masuk & Keluar
│   │   │   ├── pegawai/           # Modul Data Pegawai, Diklat, & Dokumen
│   │   │   ├── penduduk/          # Modul Data Penduduk & Riwayat Status
│   │   │   ├── ahli-waris/        # Modul SKAW & Tracking 6 Tahap
│   │   │   ├── kesejahteraan/     # Modul Stunting, Ibu Hamil, Rutilahu, Putus Sekolah
│   │   │   ├── umkm/              # Modul Data UMKM
│   │   │   ├── infrastruktur/     # Modul Saluran, PJU, CCTV + Map Preview
│   │   │   └── akun/              # Manajemen Akun Pegawai (dari dalam aplikasi)
│   │   └── api/
│   │       ├── health/route.ts
│   │       ├── auth/              # login, logout, me
│   │       ├── users/             # internal pegawai account management
│   │       ├── dashboard/         # summary stats & monthly letter chart
│   │       ├── agenda/            # CRUD + /reminders (H-1)
│   │       ├── surat/             # CRUD + unique number check
│   │       ├── pegawai/           # CRUD + diklat + dokumen
│   │       ├── penduduk/          # CRUD + status update + history
│   │       ├── skaw/              # CRUD + ahli waris + tracking log + dokumen
│   │       ├── kesejahteraan/     # CRUD + penduduk lookup
│   │       ├── umkm/              # CRUD
│   │       ├── infrastruktur/     # CRUD + photo/file
│   │       ├── master/rtrw/       # Master RT/RW lookup
│   │       └── files/             # POST upload & GET /api/files/[id] private stream
│   ├── components/
│   │   ├── layout/                # Sidebar, Topbar, Breadcrumb
│   │   ├── common/                # ConfirmDeleteModal, RequiredLabel, DataTable, Pagination
│   │   ├── files/                 # FileUploadField, FilePreviewLink
│   │   ├── agenda/                # H1ReminderModal
│   │   └── map/                   # InfraMapPreview (Leaflet dynamic import)
│   ├── lib/
│   │   ├── prisma.ts              # Singleton PrismaClient
│   │   ├── auth.ts                # bcrypt hashing, JWT sign/verify, cookie helpers
│   │   ├── storage/
│   │   │   ├── index.ts           # StorageAdapter factory (supabase | local)
│   │   │   ├── supabase.ts        # Supabase Storage private bucket adapter
│   │   │   └── local.ts           # Local disk private volume adapter
│   │   ├── masking.ts             # NIK, NIP, and Kesejahteraan initial masking helpers
│   │   └── validators/            # Zod schemas per module
│   └── middleware.ts              # Route & API auth guard
├── docker/
│   ├── Dockerfile                 # Multi-stage Next.js standalone build
│   ├── docker-compose.yml         # App + PostgreSQL + Backup sidecar
│   └── backup.sh                  # Scheduled pg_dump + storage tar script
├── .github/
│   └── workflows/
│       ├── ci.yml                 # Lint, typecheck, unit/integration tests
│       └── backup.yml             # Scheduled free-tier DB backup (cron)
└── .env.example
```

---

## 3. Authentication & Security Design

### 3.1 Session & Password Handling (NFR-01.1, NFR-01.2)
- **Password Hashing:** `bcryptjs` (or `bcrypt`) with cost factor `12`. Plaintext passwords are never logged or stored.
- **Session Token:** Signed JWT (`jose` library, HS256, compatible with Next.js Edge Middleware) stored in an `HttpOnly`, `Secure` (in production), `SameSite=Lax` cookie named `sadeka_session`.
- **Session Duration:**
  - Default: `12 hours` (1 workday).
  - "Ingat saya di perangkat ini" checked: `7 days`.
- **Login Identifier:** Accepts either `email` (email kedinasan) or `username` (case-insensitive) + `password`.

### 3.2 Route Protection (`src/middleware.ts`)
- **Public allowlist:** `/login`, `/api/auth/login`, `/api/health`, `/_next/*`, `/favicon.ico`.
- **All other page routes:** Verify `sadeka_session` cookie. If missing/invalid, redirect `307` to `/login?redirect=<original_path>`.
- **All other `/api/*` routes (including `/api/files/[id]`):** Verify `sadeka_session` cookie. If missing/invalid, return `401 Unauthorized` JSON.

### 3.3 Internal Account Management (WBS 1.4.1, A37)
- No public `/register` endpoint.
- Initial account is created via `pnpm prisma db seed` (reads `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` from `.env`).
- Any logged-in pegawai can open `/akun` to create new pegawai login accounts, reset passwords, or deactivate accounts (with confirmation dialog; cannot deactivate own currently logged-in account).

---

## 4. Private File Storage & Streaming (`StorageAdapter`)

To satisfy **WBS 1.3.3** and **NFR-05.1**, files are isolated behind an adapter interface:

```ts
export interface StorageAdapter {
  upload(params: {
    key: string;       // e.g. "surat/2026/uuid-filename.pdf"
    buffer: Buffer;
    contentType: string;
  }): Promise<{ storageKey: string; sizeBytes: number }>;

  getStream(storageKey: string): Promise<{
    stream: ReadableStream;
    contentType: string;
    contentLength?: number;
  }>;

  delete(storageKey: string): Promise<void>;
}
```

### Upload Validation Rules
- **Allowed MIME types:**
  - Documents (Surat, Pegawai, Diklat, SKAW): `application/pdf` (plus `image/jpeg`, `image/png` where photos are allowed).
  - Infrastructure (Saluran, PJU, CCTV): `image/jpeg`, `image/png`, `image/webp`, `application/pdf`.
- **Max File Size:** `10 MB` (per SRS 5.1.4).
- **Filename Sanitization:** Files are stored under a generated UUID key (`<module>/<YYYY>/<MM>/<uuid>.<ext>`), preventing path traversal (`../`) and filename collisions. Original filename is stored in PostgreSQL (`Dokumen.namaFile`).
- **Serving Files (`GET /api/files/[id]`):**
  1. Verify session cookie (reject with `401` if unauthenticated).
  2. Fetch `Dokumen` metadata from PostgreSQL.
  3. Stream bytes from `StorageAdapter.getStream(doc.storageKey)`.
  4. Return headers:
     - `Content-Type: <doc.mimeType>`
     - `Content-Disposition: inline; filename="<sanitized>"` (opens directly in the browser's native PDF viewer, giving built-in Download & Print buttons per Charter 1.4)
     - `Cache-Control: private, no-store`
     - `X-Content-Type-Options: nosniff`

---

## 5. Deployment Options

### Option A (Primary — Rp0 Free Tier): Vercel + Supabase
1. **Database:** Supabase Free Tier PostgreSQL (500 MB DB, SSL required). Use Supavisor connection pooling (`DATABASE_URL` with `?pgbouncer=true` + `DIRECT_URL` for Prisma migrations).
2. **Private Storage:** Supabase Storage bucket named `sadeka-private` with **Public = OFF** (private bucket). Accessed server-side only via `SUPABASE_SERVICE_ROLE_KEY`.
3. **App Hosting:** Vercel Hobby tier (free subdomain `*.vercel.app`, automatic HTTPS/TLS on port 443).
4. **Environment Variables:**
   ```env
   DATABASE_URL="postgresql://..."
   DIRECT_URL="postgresql://..."
   AUTH_SECRET="<32+ byte random hex>"
   STORAGE_DRIVER="supabase"
   SUPABASE_URL="https://<project>.supabase.co"
   SUPABASE_SERVICE_ROLE_KEY="<service-role-key>"
   SUPABASE_STORAGE_BUCKET="sadeka-private"
   ```

### Option B (Optional — Self-Host / VPS): Docker Compose
1. **Next.js `output: "standalone"`** multi-stage `Dockerfile` (Node 20 Alpine, non-root user).
2. **Services in `docker/docker-compose.yml`:**
   - `app`: Next.js standalone server on port `3000`, mounts named volume `sadeka_uploads:/app/storage` (strictly outside `public/`).
   - `db`: `postgres:16-alpine` with persistent volume `sadeka_pgdata`.
   - `caddy` (or Nginx): Reverse proxy providing automatic Let's Encrypt HTTPS on port `443`.
   - `backup`: Lightweight Alpine/Postgres cron container running daily backups.
3. **Environment Variables:**
   ```env
   DATABASE_URL="postgresql://sadeka:secret@db:5432/sadeka"
   AUTH_SECRET="<32+ byte random hex>"
   STORAGE_DRIVER="local"
   LOCAL_STORAGE_ROOT="/app/storage"
   ```

---

## 6. Scheduled Backup Strategy (NFR-02.1, WBS 1.6.1, A88)

| Deployment Mode | Database Backup | File Backup | Schedule & Retention |
|---|---|---|---|
| **Vercel + Supabase (Free)** | GitHub Actions cron (`.github/workflows/backup.yml`) running `pg_dump --format=custom` against `DIRECT_URL`, encrypted with `gpg` and stored as private artifact / secondary private bucket | Periodic sync script via Supabase Storage API to backup archive | Daily at `02:00 WIB` (`19:00 UTC`), retain 14 days |
| **Docker / VPS** | `backup` sidecar container runs `pg_dump -Fc` to `/backups/db-YYYYMMDD.dump` | `tar -czf /backups/files-YYYYMMDD.tar.gz /app/storage` | Daily at `02:00 WIB`, retain 14 days (optional `rclone` offsite sync) |

### Recovery Verification
- Documented restore runbook (`pg_restore --clean --if-exists`) tested during WBS 1.6.1 smoke test (A89).
