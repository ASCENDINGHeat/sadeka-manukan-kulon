# SADEKA — Sistem Arsip & Pendataan Kelurahan Manukan Kulon

Aplikasi web internal untuk pengelolaan arsip dan pendataan **Kelurahan Manukan Kulon, Kecamatan Tandes, Kota Surabaya**.

- **Stack:** Next.js (App Router, TypeScript) + Tailwind CSS + Prisma ORM + PostgreSQL
- **Dokumentasi Teknis:** Lihat [`docs/IMPLEMENTATION_DRAFT.md`](./docs/IMPLEMENTATION_DRAFT.md), [`docs/architecture.md`](./docs/architecture.md), [`docs/database-schema.md`](./docs/database-schema.md), [`docs/api-spec.md`](./docs/api-spec.md), dan [`docs/testing-plan.md`](./docs/testing-plan.md).

## Menjalankan Secara Lokal

1. Salin berkas environment dan isi variabel yang diperlukan:
   ```bash
   cp .env.example .env
   ```
2. Pasang dependensi dan generate Prisma Client:
   ```bash
   pnpm install
   pnpm db:generate
   ```
3. Terapkan skema database dan jalankan seed (Master RT/RW + akun pegawai awal):
   ```bash
   pnpm db:push
   pnpm db:seed
   ```
4. Jalankan server pengembangan:
   ```bash
   pnpm dev
   ```

## Deployment

- **Cloud Free Tier (Utama):** Deploy ke **Vercel** dengan database & private bucket **Supabase** (`STORAGE_DRIVER=supabase`, `SUPABASE_STORAGE_BUCKET=sadeka-private`).
- **Self-Host / VPS (Opsional):** Gunakan Docker Compose:
  ```bash
  AUTH_SECRET="$(openssl rand -hex 32)" docker compose -f docker/docker-compose.yml up -d --build
  ```

## Perintah Penting

| Perintah | Kegunaan |
|---|---|
| `pnpm dev` | Jalankan mode pengembangan |
| `pnpm build` | Build produksi Next.js (`standalone`) |
| `pnpm typecheck` | Pemeriksaan TypeScript (`tsc --noEmit`) |
| `pnpm test` | Jalankan unit test Vitest (logika inti) |
| `pnpm lint` | Jalankan ESLint |
| `pnpm db:seed` | Seed Master RT/RW & akun pegawai awal |
