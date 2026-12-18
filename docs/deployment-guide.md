# SADEKA — Complete Production Deployment Guide

**Application:** Sistem Arsip dan Pendataan Kelurahan Manukan Kulon Berbasis Website (SADEKA)  
**Repository:** `https://github.com/ASCENDINGHeat/sadeka-manukan-kulon`  
**Primary Stack:** Next.js 15 (App Router) · Prisma 6 · PostgreSQL · Private File Storage  
**Recommended Hosting:** Vercel (Hobby/Pro) + Supabase (Free/Pro Tier)  
**Alternative Hosting:** Self-Hosted VPS with Docker Compose

---

## 1. Prerequisites & Accounts Checklist

Before starting, prepare:

- [ ] **GitHub account** with access to `ASCENDINGHeat/sadeka-manukan-kulon`
- [ ] **Supabase account** ([supabase.com](https://supabase.com)) — hosts PostgreSQL database & private file storage
- [ ] **Vercel account** ([vercel.com](https://vercel.com)) — hosts the Next.js web application & API routes
- [ ] *(Optional)* **Custom domain** (e.g., `sadeka.manukankulon.id`) if not using `*.vercel.app`
- [ ] *(Optional for local CLI)* Node.js 22+ and `pnpm` 12+ on a Linux/macOS/Windows machine (not required if you use the GitHub Actions DB workflow)

---

## 2. Production Architecture

```
Kelurahan Staff Browser (HTTPS)
  └──▶ Vercel Edge & Serverless (sin1 / Singapore)
         ├── Next.js Middleware (HS256 JWT Cookie Verification)
         ├── App Router Pages & REST API (/api/*)
         ├── Prisma Client ──▶ Supabase PostgreSQL (ap-southeast-1, Pooler :6543)
         └── StorageAdapter ──▶ Supabase Private Bucket ("sadeka-private")
                                (served only via authenticated GET /api/files/[id])
```

- **Latency optimization:** `vercel.json` pins serverless functions to `sin1` (Singapore). Always create the Supabase project in **`ap-southeast-1` (Singapore)** so DB queries stay under ~10–20 ms.
- **Security boundary:** Uploaded PDFs and photos are never given public URLs. They live in a private bucket and are streamed inline only after `sadeka_session` JWT verification in `GET /api/files/[id]`.

---

## 3. Step 1 — Set Up Supabase (PostgreSQL + Private Storage)

### 3.1 Create the Project
1. Open the [Supabase Dashboard](https://supabase.com/dashboard) → **New project**.
2. Fill in:
   - **Organization:** Your org
   - **Project name:** `sadeka-manukan-kulon`
   - **Database Password:** Generate a strong password (16+ chars).
     > **Important:** Avoid special characters that break URLs (`@`, `#`, `?`, `/`, `%`, `:`) in the database password, or URL-encode them when building `DATABASE_URL` / `DIRECT_URL` (e.g., `@` → `%40`, `#` → `%23`).
   - **Region:** `Southeast Asia (Singapore)` (`ap-southeast-1`)
3. Click **Create new project** and wait ~2 minutes for provisioning.

### 3.2 Copy Database Connection Strings
Click **Connect** (top navigation bar) → **Connection String** → **URI**:

1. **`DATABASE_URL` (Transaction Pooler — Port `6543`)**  
   Used by the Next.js app at runtime (serverless-safe connection pooling):
   ```text
   postgresql://postgres.<project-ref>:<DB_PASSWORD>@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true
   ```
   > **Required:** Make sure `?pgbouncer=true` is appended at the end so Prisma disables prepared statements on PgBouncer.

2. **`DIRECT_URL` (Session Pooler — Port `5432`)**  
   Used by Prisma schema push (`db:push`) and daily backups (`pg_dump`):
   ```text
   postgresql://postgres.<project-ref>:<DB_PASSWORD>@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres
   ```
   > **IPv4 Gotcha:** Supabase's direct host (`db.<project-ref>.supabase.co:5432`) is IPv6-only on Free Tier, while GitHub Actions runners and many ISPs are IPv4-only. Using the **Session Pooler (`aws-0-ap-southeast-1.pooler.supabase.com:5432`)** works over IPv4 and supports Prisma CLI + `pg_dump` reliably.

### 3.3 Create the Private Storage Bucket
1. Go to **Storage** in the left sidebar → **New bucket**.
2. **Name:** `sadeka-private` (must match `SUPABASE_STORAGE_BUCKET`).
3. **Public bucket:** Keep **OFF** (strictly private).
4. *(Optional)* Under **Additional configuration**:
   - **File size limit:** `10 MB` (matches SADEKA's 10 MB upload limit).
   - **Allowed MIME types:** `application/pdf, image/jpeg, image/png, image/webp`.
5. Click **Create bucket**.
   > You do **not** need to add public RLS policies because SADEKA accesses Supabase Storage exclusively from server-side API routes using the `service_role` key.

### 3.4 Copy API Credentials
Go to **Project Settings** (gear icon) → **API**:
- **Project URL** → save as `SUPABASE_URL` (format: `https://<project-ref>.supabase.co`)
- **`service_role` (secret)** → click Reveal and save as `SUPABASE_SERVICE_ROLE_KEY`
  > **Never** use the `anon` key for `SUPABASE_SERVICE_ROLE_KEY`, and **never** prefix it with `NEXT_PUBLIC_`.

---

## 4. Step 2 — Generate `AUTH_SECRET`

SADEKA signs HTTP-only `sadeka_session` cookies with HS256 JWT (`jose`). Generate a cryptographically random secret (minimum 32 bytes):

```bash
# Using OpenSSL (Linux / macOS / Termux / Git Bash)
openssl rand -base64 32

# Or using Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Keep this secret private—you will paste it into Vercel in Step 4.

---

## 5. Step 3 — Initialize Database Schema & Bootstrap Admin

Because SADEKA has 15 Prisma models and no public self-registration, you must push the schema and seed the first staff account before logging in.

### Option A: One-Click via GitHub Actions (Recommended — No PC Required)

1. Go to GitHub: **Settings** → **Secrets and variables** → **Actions** → **New repository secret**.
2. Add the following **6 repository secrets**:

| GitHub Secret | Value | Used By |
|---|---|---|
| `DATABASE_URL` | Supabase Transaction Pooler URL (`:6543/postgres?pgbouncer=true`) | `db-sync.yml` |
| `DIRECT_URL` | Supabase Session Pooler URL (`:5432/postgres`) | `db-sync.yml`, `backup.yml` |
| `SEED_ADMIN_USERNAME` | e.g. `admin.manukankulon` | `db-sync.yml` (initial seed) |
| `SEED_ADMIN_EMAIL` | e.g. `admin@manukankulon.surabaya.go.id` | `db-sync.yml` (initial seed) |
| `SEED_ADMIN_PASSWORD` | Strong password (min 8 chars, e.g. 16-char passphrase) | `db-sync.yml` (initial seed) |
| `SEED_ADMIN_NAME` | e.g. `Admin Kelurahan Manukan Kulon` | `db-sync.yml` (initial seed) |

3. Go to the **Actions** tab → select **Database Schema Push & Seed** (`.github/workflows/db-sync.yml`).
4. Click **Run workflow**:
   - Branch: `main`
   - Check **`run_seed` = `true`** (creates the initial admin user + default RT/RW master rows).
5. Click **Run workflow** and wait for the job to turn green (~1 minute).
6. Verify in **Supabase Dashboard → Table Editor**: you should see all 15 tables (`User`, `MasterRtRw`, `Penduduk`, `PendudukStatusHistory`, `SkawSubmission`, `SkawHeir`, `SkawChecklist`, `SkawTrackingLog`, `Agenda`, `Surat`, `Pegawai`, `RiwayatDiklat`, `Kesejahteraan`, `Umkm`, `Infrastruktur`, `FileAsset`) and 1 row in `User`.

### Option B: From a Local Workstation (Linux / macOS / Windows)

```bash
git clone https://github.com/ASCENDINGHeat/sadeka-manukan-kulon.git
cd sadeka-manukan-kulon
cp .env.example .env
# Edit .env with your Supabase DATABASE_URL, DIRECT_URL, and SEED_ADMIN_*
pnpm install
pnpm db:push
pnpm db:seed
```

> **Note:** On Android Termux (ARM64), Prisma's native `schema-engine` binary is unsupported—always use **Option A (GitHub Actions)** from mobile/Termux environments.

---

## 6. Step 4 — Deploy to Vercel

1. Go to [vercel.com/new](https://vercel.com/new) and sign in with GitHub.
2. Under **Import Git Repository**, select **`ASCENDINGHeat/sadeka-manukan-kulon`** → **Import**.
3. Verify **Build & Development Settings** (auto-detected from `package.json` and `vercel.json`):
   - **Framework Preset:** `Next.js`
   - **Root Directory:** `./`
   - **Build Command:** `pnpm build` (runs `prisma generate && next build`)
   - **Install Command:** `pnpm install --frozen-lockfile` (triggers `postinstall` → `prisma generate`)
   - **Node.js Version:** `22.x` (in Project Settings → General if needed)
4. Expand **Environment Variables** and add all **7 required variables** (check **Production** and **Preview**):

| Key | Value | Required | Notes |
|---|---|---|---|
| `DATABASE_URL` | `postgresql://postgres.<ref>:<pass>@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true` | Yes | Pooled runtime DB connection |
| `DIRECT_URL` | `postgresql://postgres.<ref>:<pass>@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres` | Yes | Direct / Session Pooler connection |
| `AUTH_SECRET` | Output of `openssl rand -base64 32` | Yes | Min 32 random chars |
| `STORAGE_DRIVER` | `supabase` | Yes | Selects Supabase private bucket adapter |
| `SUPABASE_URL` | `https://<project-ref>.supabase.co` | Yes | From Supabase Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | `eyJ...` (`service_role` secret) | Yes | Server-side only; never expose publicly |
| `SUPABASE_STORAGE_BUCKET` | `sadeka-private` | Yes | Must match the private bucket created in Step 1 |

5. Click **Deploy**.
6. Wait ~1–2 minutes for the build to finish. Vercel will output your production URL (e.g., `https://sadeka-manukan-kulon.vercel.app`).

### Optional: Custom Domain
1. In Vercel Project → **Settings** → **Domains** → add your domain (e.g., `sadeka.manukankulon.id`).
2. Add the DNS `A` or `CNAME` record shown by Vercel at your DNS provider.
3. Vercel automatically provisions and renews TLS/HTTPS certificates.

---

## 7. Step 5 — Post-Deployment Smoke Test & QA Handoff

Run through this checklist on the live URL before handing over to QA (`TC-01`–`TC-11`):

### 7.1 Health & Database Check
```bash
curl -sS https://<your-app>.vercel.app/api/health
```
Expected response (`200 OK`):
```json
{"ok":true,"data":{"status":"ok","database":"connected","timestamp":"..."}}
```

### 7.2 Authentication & Cookie Security (`TC-01`)
1. Visit `https://<your-app>.vercel.app/` while logged out → must redirect to `/login`.
2. Sign in using `SEED_ADMIN_USERNAME` (or `SEED_ADMIN_EMAIL`) and `SEED_ADMIN_PASSWORD`.
3. Confirm redirect to `/` (Dashboard).
4. In Browser DevTools → **Application → Cookies**, verify `sadeka_session` has `HttpOnly = true`, `Secure = true`, `SameSite = Lax`.
5. Open `/akun` → create a second staff account → log out → log in with the new account.

### 7.3 Private File Storage Access Control (`TC-06`, `TC-10`)
1. Go to **Surat** (`/surat`) → create a Surat Masuk record and upload a small PDF (< 10 MB).
2. Click the PDF preview link → file should open inline in the browser via `/api/files/<id>`.
3. Copy the `/api/files/<id>` URL and open it in an **Incognito/Private** browser window (logged out):
   - Expected: `401 Unauthorized` JSON response (never leaks the file).
4. Verify in **Supabase Dashboard → Storage → `sadeka-private`** that the uploaded object exists under its hashed key.

### 7.4 Core Modules & Interactive Features
- **Penduduk (`/penduduk`):** Create a resident with a 16-digit NIK → verify NIK masking in the list table and full NIK on the detail page.
- **SKAW (`/ahli-waris`):** Create an application with multiple heirs → advance workflow status and verify tracking log timestamps.
- **Agenda H-1 Reminder (`/agenda`):** Create an agenda for **tomorrow (WIB)** with status `TERJADWAL` → reload `/` and confirm the H-1 Reminder Modal appears.
- **Kesejahteraan (`/kesejahteraan`):** Link an existing resident via `PendudukAutocomplete` → verify initials + NIK masking in list view.
- **Infrastruktur (`/infrastruktur`):** Create a record with coordinates (e.g., `-7.2600, 112.6700`) → verify Leaflet OpenStreetMap preview renders and the Google Maps link opens the pin.
- **Dashboard (`/`)**: Confirm the 4 stat cards, Recharts monthly Surat Masuk/Keluar bar chart, and upcoming agendas list render live database values.

---

## 8. Alternative: Self-Hosted VPS with Docker Compose

If Kelurahan Manukan Kulon prefers an on-premise server or VPS instead of Vercel + Supabase:

1. **Install Docker Engine & Docker Compose** on Ubuntu/Debian server.
2. **Clone & configure `.env`:**
   ```bash
   git clone https://github.com/ASCENDINGHeat/sadeka-manukan-kulon.git
   cd sadeka-manukan-kulon
   cp .env.example .env
   ```
   Set strong values in `.env`:
   ```env
   POSTGRES_USER=sadeka
   POSTGRES_PASSWORD=<strong-db-password>
   POSTGRES_DB=sadeka
   AUTH_SECRET=<output-of-openssl-rand-base64-32>
   STORAGE_DRIVER=local
   LOCAL_STORAGE_ROOT=/app/storage
   SEED_ADMIN_USERNAME=admin.manukankulon
   SEED_ADMIN_EMAIL=admin@manukankulon.surabaya.go.id
   SEED_ADMIN_PASSWORD=<strong-admin-password>
   SEED_ADMIN_NAME="Admin Kelurahan Manukan Kulon"
   ```
3. **Build, start, push schema & seed:**
   ```bash
   docker compose -f docker/docker-compose.yml up -d --build
   docker compose -f docker/docker-compose.yml exec app npx prisma db push
   docker compose -f docker/docker-compose.yml exec app pnpm db:seed
   ```
4. **Expose via HTTPS reverse proxy** (Caddy or Nginx + Certbot) forwarding port `443` → `127.0.0.1:3000`, with client max body size set to `15m` (for 10 MB PDF/image uploads).
5. **Schedule daily backups on the host:**
   ```bash
   chmod +x docker/backup.sh
   # Example crontab (02:00 WIB daily):
   # 0 2 * * * cd /path/to/sadeka-manukan-kulon && ./docker/backup.sh >> /var/log/sadeka-backup.log 2>&1
   ```
   *(Back up the Docker volume for `/app/storage` as well so uploaded files are preserved.)*

---

## 9. Day-2 Operations: Backups, Updates & Rollback

### 9.1 Automated Daily Database Backups (GitHub Actions)
- Workflow: `.github/workflows/backup.yml`
- Schedule: Daily at **02:00 WIB** (`19:00 UTC`), plus manual trigger (`workflow_dispatch`).
- Requirement: `DIRECT_URL` secret configured in GitHub Actions (Step 3).
- Output: Custom-format PostgreSQL dump (`sadeka-db-YYYYMMDD_HHMMSS.dump`) stored as a private GitHub Actions artifact for **14 days**.

### 9.2 Restoring a Backup
Download the `.dump` artifact from GitHub Actions, unzip it, and run:
```bash
pg_restore --clean --if-exists --no-owner --no-privileges \
  --dbname="$DIRECT_URL" \
  sadeka-db-YYYYMMDD_HHMMSS.dump
```

### 9.3 Deploying Code & Schema Updates
1. Push changes to `main` → GitHub Actions **CI** (`.github/workflows/ci.yml`) runs `typecheck`, `test`, `lint`, and `build`; Vercel automatically builds and deploys.
2. If `prisma/schema.prisma` changed, run **Actions → Database Schema Push & Seed** with `run_seed = false`.

### 9.4 Rolling Back a Bad Deployment
- In Vercel Dashboard → **Deployments** → click `...` on the previous known-good deployment → **Promote to Production** (instant rollback).

### 9.5 Rotating Secrets
- **`AUTH_SECRET`:** Update in Vercel Environment Variables and redeploy. All active staff will simply need to log in again.
- **`SUPABASE_SERVICE_ROLE_KEY`:** Rotate in Supabase → update in Vercel → redeploy.
- **Staff account deactivation:** Deactivating an account in `/akun` blocks new logins immediately; existing JWT cookies expire naturally (12h default / 7d remember-me).

---

## 10. Troubleshooting Quick Reference

| Symptom | Likely Cause | Fix |
|---|---|---|
| `P1001: Can't reach database server` in GitHub Actions or Vercel | Used IPv6-only `db.<ref>.supabase.co:5432` | Switch `DIRECT_URL` to Supabase **Session Pooler** (`aws-0-ap-southeast-1.pooler.supabase.com:5432`) |
| `prepared statement "s0" already exists` | Missing `?pgbouncer=true` on `DATABASE_URL` | Append `?pgbouncer=true` to the port `6543` URL and redeploy |
| `AUTH_SECRET environment variable must be set` | Missing `AUTH_SECRET` in Vercel | Add 32+ char `AUTH_SECRET` in Vercel Env Vars and redeploy |
| File upload returns `500` or `Bucket not found` | Bucket not created or wrong `SUPABASE_STORAGE_BUCKET` | Create private bucket `sadeka-private` in Supabase Storage; verify env var matches exact name |
| File upload returns `403` / RLS error | Used `anon` key instead of `service_role` key | Replace `SUPABASE_SERVICE_ROLE_KEY` with the `service_role` secret from Supabase API settings |
| Login succeeds then redirects back to `/login` | Running over plain HTTP with `NODE_ENV=production` (`Secure` cookie) | Ensure production traffic is served over HTTPS (automatic on Vercel; use Caddy/Nginx TLS on VPS) |
| Database connection times out after idle week | Supabase Free Tier pauses after 7 days of inactivity | Unpause in Supabase Dashboard; ensure `backup.yml` daily workflow is active (`DIRECT_URL` secret set) |
| `413 Payload Too Large` on file upload | File exceeds 10 MB or Vercel serverless payload limit (~4.5 MB on Hobby) | Keep uploads under 4 MB on Vercel Hobby (or use Docker Compose / direct signed upload if 10 MB PDFs are frequent) |
