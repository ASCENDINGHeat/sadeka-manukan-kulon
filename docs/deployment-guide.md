# SADEKA — Deployment Guide (Vercel + Supabase Free Tier)

This guide walks through deploying **SADEKA (Sistem Arsip dan Pendataan Kelurahan Manukan Kulon)** to **Vercel** (Next.js App Router) + **Supabase** (PostgreSQL + Private File Storage) on the free tier.

Repository: `https://github.com/ASCENDINGHeat/sadeka-manukan-kulon`

---

## Architecture Overview

```
Browser (Kelurahan Staff)
  └── HTTPS ──▶ Vercel (sin1 / Singapore) — Next.js 15 App Router + Middleware
                  ├── Prisma Client ──▶ Supabase PostgreSQL (ap-southeast-1)
                  └── StorageAdapter ──▶ Supabase Private Bucket (`sadeka-private`)
```

- **Region alignment:** `vercel.json` pins Vercel serverless functions to `sin1` (Singapore). Choose **Southeast Asia (Singapore / `ap-southeast-1`)** when creating the Supabase project for lowest latency to Surabaya.
- **Private files:** All PDFs and photos are stored in a **private** Supabase bucket (`sadeka-private`) and streamed through authenticated `GET /api/files/[id]` (never public URLs).

---

## Step 1: Create & Configure Supabase Project

1. Sign in to [Supabase](https://supabase.com/dashboard) and click **New project**.
2. Configure:
   - **Name:** `sadeka-manukan-kulon`
   - **Database Password:** Generate a strong password and save it safely.
   - **Region:** `Southeast Asia (Singapore)` (`ap-southeast-1`).
3. Wait for the project to finish provisioning (~1–2 minutes).

### 1A. Collect Database Connection Strings
Go to **Connect** (top bar) → **Connection String** → **URI**:
- **Transaction Pooler (`DATABASE_URL`):**
  ```text
  postgresql://postgres.<project-ref>:<DB_PASSWORD>@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true
  ```
  > Make sure `?pgbouncer=true` is appended for Prisma pooled connections.
- **Direct Connection (`DIRECT_URL`):**
  ```text
  postgresql://postgres.<project-ref>:<DB_PASSWORD>@db.<project-ref>.supabase.co:5432/postgres
  ```
  *(If your network is IPv4-only, use Supabase's **Session Pooler** on port `5432` as `DIRECT_URL`.)*

### 1B. Create the Private Storage Bucket
1. Go to **Storage** → **New bucket**.
2. **Name:** `sadeka-private`
3. **Public bucket:** Leave **OFF** (strictly private).
4. Click **Create bucket**.

### 1C. Collect Supabase API Credentials
Go to **Project Settings** → **API**:
- **Project URL** → `SUPABASE_URL` (e.g. `https://<project-ref>.supabase.co`)
- **`service_role` secret key** → `SUPABASE_SERVICE_ROLE_KEY` (keep strictly server-side; never expose in client code).

---

## Step 2: Generate `AUTH_SECRET`

Generate a random 32+ byte secret for HS256 JWT cookies:

```bash
openssl rand -base64 32
```

Save this value for Step 3.

---

## Step 3: Push Schema & Seed Bootstrap Admin Account

You can initialize the Supabase database in **either** of two ways:

### Option 3A: One-Click via GitHub Actions (Recommended — works from any device)
1. Open your GitHub repo → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**.
2. Add these repository secrets:
   - `DATABASE_URL` (Transaction pooler URL with `?pgbouncer=true`)
   - `DIRECT_URL` (Direct/Session pooler port `5432` URL — also used by weekly `.github/workflows/backup.yml`)
   - `SEED_ADMIN_USERNAME` (e.g. `admin.manukankulon`)
   - `SEED_ADMIN_EMAIL` (e.g. `admin@manukankulon.surabaya.go.id`)
   - `SEED_ADMIN_PASSWORD` (strong initial password)
   - `SEED_ADMIN_NAME` (e.g. `Admin Kelurahan Manukan Kulon`)
3. Go to **Actions** → **Database Schema Push & Seed** (`.github/workflows/db-sync.yml`) → **Run workflow**:
   - Check **`run_seed` = `true`** for the first run.
   - Click **Run workflow** and wait for green checkmarks.
4. For future schema updates, re-run with `run_seed = false`.

### Option 3B: From a Linux / macOS / Windows Workstation
```bash
cp .env.example .env
# Fill in DATABASE_URL, DIRECT_URL, and SEED_ADMIN_* in .env
pnpm install
pnpm db:push
pnpm db:seed
```

---

## Step 4: Deploy to Vercel

1. Sign in to [Vercel](https://vercel.com/new) and click **Add New… → Project**.
2. Import **`ASCENDINGHeat/sadeka-manukan-kulon`** from GitHub.
3. Verify build settings (auto-detected from `package.json` & `vercel.json`):
   - **Framework Preset:** `Next.js`
   - **Install Command:** `pnpm install --frozen-lockfile` (triggers `postinstall` → `prisma generate`)
   - **Build Command:** `pnpm build` (`prisma generate && next build`)
4. Add **Environment Variables** (select Production, Preview, and Development as needed):

| Variable | Value |
|---|---|
| `DATABASE_URL` | Supabase Transaction Pooler URL (`:6543/postgres?pgbouncer=true`) |
| `DIRECT_URL` | Supabase Direct / Session Pooler URL (`:5432/postgres`) |
| `AUTH_SECRET` | Output of `openssl rand -base64 32` |
| `STORAGE_DRIVER` | `supabase` |
| `SUPABASE_URL` | `https://<project-ref>.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase `service_role` secret key |
| `SUPABASE_STORAGE_BUCKET` | `sadeka-private` |

5. Click **Deploy**. Vercel will build and deploy to `https://<your-project>.vercel.app`.

---

## Step 5: Post-Deployment Verification (Smoke Checklist)

Verify these checks before handing the URL to the QA team (`TC-01`–`TC-11`):

1. **Health Endpoint:**
   ```bash
   curl -i https://<your-project>.vercel.app/api/health
   ```
   Expected: `200 OK` with `{"ok":true,"data":{"status":"ok","database":"connected",...}}`.
2. **Authentication & Cookie Security:**
   - Open `/login` and sign in with the seeded admin account.
   - Confirm redirect to `/` (Dashboard) and HTTP-only cookie `sadeka_session` is set with `Secure` and `SameSite=Lax`.
   - Open `/akun` and create an additional staff account to confirm internal account management works.
3. **Private Storage Access Control:**
   - Upload a PDF in **Surat Masuk/Keluar** (`/surat`) and open it inline via the preview link (`/api/files/[id]`).
   - Open an Incognito/private window (unauthenticated) and visit `/api/files/1` → must return `401 Unauthorized`.
4. **H-1 Agenda Reminder (WIB):**
   - Create an agenda in `/agenda` scheduled for tomorrow (WIB) with status `TERJADWAL`.
   - Reload the dashboard and verify the H-1 reminder modal pops up.
5. **Map & Dashboard Charts:**
   - Add an Infrastructure item (`/infrastruktur`) with coordinates (e.g. `-7.2600, 112.6700`) and verify the Leaflet OpenStreetMap preview and Google Maps link work.
   - Confirm the Dashboard (`/`) displays live counts and the Recharts monthly Surat chart.

---

## Step 6: Automated Backups & Maintenance

- **Daily PostgreSQL Backup:** `.github/workflows/backup.yml` runs daily at `02:00 WIB` (`19:00 UTC`) using `secrets.DIRECT_URL` and uploads a custom-format `pg_dump` artifact with 14-day retention.
- **Supabase Free Tier Pause Warning:** Supabase free-tier projects pause after **7 days of inactivity**. The daily backup job + normal office usage keep the database active.
- **Stateless JWT Note:** Deactivating a staff account in `/akun` blocks all *new* logins immediately; existing session cookies expire naturally (12h default / 7d remember-me).
