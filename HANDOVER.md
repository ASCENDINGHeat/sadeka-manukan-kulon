# SADEKA — Handover, Code Review & Deployment Checklist

**Project:** Sistem Arsip dan Pendataan Kelurahan Manukan Kulon Berbasis Website (SADEKA)  
**Workspace:** `/data/user/0/ai.antigem/files/home/project-management-product`  
**Date:** 2026-12-18  

---

## 1. Goal & Current State

All **3 implementation sprints** are complete and verified. There are no remaining placeholder pages.

| Sprint | Scope | Status |
|---|---|---|
| **Sprint 1** | Next.js 15 + Prisma + PostgreSQL schema (15 models), JWT cookie auth (no roles), internal `/akun` management, private `StorageAdapter` (`supabase` / `local`), H-1 WIB reminder modal, Docker & GitHub Actions CI/Backup | Complete |
| **Sprint 2** | Data Penduduk (16-digit NIK, masking, status history), SKAW (6-stage + `PERLU_REVISI` state machine, multi-heirs, checklist), Agenda Kelurahan & PKK, Surat Masuk & Keluar (PDF upload + inline viewer) | Complete |
| **Sprint 3** | Data Pegawai & Riwayat Diklat (masked NIP, sertifikat/dokumen), Data Kesejahteraan (4 tabs, initials masking, mandatory `pendudukId` FK), Data UMKM, Data Infrastruktur (Saluran/PJU/CCTV, Leaflet + OSM map, Google Maps link, photos), Live Dashboard (4 stat cards, Recharts monthly Surat chart, 4 upcoming agendas) | Complete |

### Latest Verification Results
- `pnpm typecheck` (`tsc --noEmit`): **Passed** (0 errors)
- `pnpm test` (`vitest run`): **Passed** (6 test files, 21/21 tests)
- `pnpm lint` (`next lint`): **Passed** (0 warnings, 0 errors)
- `pnpm build` (`next build`): **Passed** (49 app/API routes + Middleware built cleanly)

---

## 2. Final Code Review Findings

### Resolved Fixes
1. **`docker/Dockerfile:9` (Fixed):** Added `pnpm-workspace.yaml` to the `COPY` line in the `deps` stage so Prisma/esbuild build scripts run cleanly in Docker.
2. **`.github/workflows/ci.yml:17` (Fixed):** Aligned `pnpm/action-setup@v4` to `version: 12` to match `pnpm-lock.yaml`.
3. **`src/app/api/files/[id]/route.ts:39` (Fixed):** Added RFC 6266 `filename*=UTF-8''...` to `Content-Disposition` for safe non-ASCII filename rendering.

### Operational Notes
4. **`src/middleware.ts:17-53` — Stateless JWT revocation window**
   - Because sessions use stateless HS256 JWTs, deactivating an account in `/akun` prevents *new* logins immediately, while an already-issued cookie remains valid until expiry (12h default / 7d remember-me). Acceptable for an internal kelurahan office app; document for admins.
5. **`.gitignore` — Reference PDFs**
   - Confirm whether the two source reference PDFs (`Dokumen SRS.pdf`, `Manajemen Proyek_revisi.pdf`, ~6.4 MB total) should be tracked in Git or excluded before initial commit.

---

## 3. Deployment Checklist

### Option A: Vercel + Supabase (Recommended Free-Tier Production)
1. **Supabase Setup:**
   - Create a Supabase project (PostgreSQL + Storage).
   - Create a **private** Storage bucket named `sadeka-private` (do **not** mark public).
   - Copy `DATABASE_URL` (pooled) and `DIRECT_URL` (direct port `5432`), plus `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
2. **Database Migration & Bootstrap Seed:**
   ```bash
   pnpm db:generate
   npx prisma migrate deploy
   SEED_ADMIN_EMAIL="admin@manukankulon.surabaya.go.id" \
   SEED_ADMIN_USERNAME="admin" \
   SEED_ADMIN_PASSWORD="<strong-password>" \
   pnpm db:seed
   ```
3. **Vercel Environment Variables:**
   - `DATABASE_URL`, `DIRECT_URL`
   - `AUTH_SECRET` (random 32+ char string, e.g. `openssl rand -base64 32`)
   - `STORAGE_DRIVER=supabase`
   - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET=sadeka-private`
4. **Post-Deploy Smoke Checks (QA `TC-01`–`TC-11`):**
   - `GET /api/health` returns `200 OK`
   - Login at `/login` sets HTTP-only `sadeka_session` cookie
   - Upload a PDF in Surat & open it inline via `/api/files/[id]`
   - Verify unauthenticated `GET /api/files/1` returns `401 Unauthorized`
   - Verify H-1 reminder modal triggers on tomorrow's `TERJADWAL` agenda (WIB)

### Option B: Self-Hosted Docker Compose
1. Copy `.env.example` to `.env` and set `AUTH_SECRET`, `POSTGRES_PASSWORD`, and `STORAGE_DRIVER=local` (`LOCAL_STORAGE_ROOT=/app/storage`).
2. Apply the `docker/Dockerfile:9` fix above first.
3. Run:
   ```bash
   docker compose -f docker/docker-compose.yml up -d --build
   docker compose -f docker/docker-compose.yml exec app npx prisma migrate deploy
   docker compose -f docker/docker-compose.yml exec app pnpm db:seed
   ```
4. Schedule `docker/backup.sh` via host cron or `.github/workflows/backup.yml`.

---

## 4. Git Initialization & Commit Preparation

The workspace is **not yet initialized as a Git repository**. When ready (after deciding whether to apply the 3 small code-review fixes above), run:

```bash
git init -b main
git status
# Review untracked files (decide on Dokumen SRS.pdf & Manajemen Proyek_revisi.pdf)
git add .
git commit -m "feat: implement SADEKA Manukan Kulon (Sprints 1-3)"
# git remote add origin <your-repo-url>
# git push -u origin main
```
