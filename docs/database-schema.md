# Database Schema & Data Dictionary

**Project:** Sistem Arsip dan Pendataan Kelurahan Manukan Kulon (SADEKA)  
**WBS Reference:** 1.3.2 Desain Database, 1.4.6 Komponen Bersama (A72)  
**DBMS / ORM:** PostgreSQL 16 + Prisma ORM  

---

## 1. Reconciliation with SRS ERD (Bab 6.3)

The schema below implements the ERD in `Dokumen SRS.pdf` (Bab 6.3) while fixing ambiguities and aligning strictly with the Project Charter, FR-01–FR-04, NFR-04.1–04.3, and UI Mockups (Bab 5.1):

1. **Removed `Dokumen.hasil_OCR`:** Excluded per Charter 1.7 (manual PDF/photo upload only, no OCR).
2. **Normalized `RtRw` Master Table:** Referenced across `Penduduk`, `Umkm`, and `Infrastruktur` (per WBS 1.4.6 A72: "data master RT/RW") so filtering by RT/RW is consistent and typo-free.
3. **Unified Polymorphic / Typed `Dokumen` Table:** Keeps `Dokumen` centralized for private file metadata (`storageKey`, `mimeType`, `sizeBytes`) linked to `Surat`, `SuratAhliWaris`, `Pegawai`, `Diklat`, or `Infrastruktur`, enabling a single authenticated `/api/files/[id]` endpoint.
4. **Added `PendudukStatusHistory`:** Supports UC-5 ("pembaruan status penduduk beserta historinya") and Sequence Diagram 3.16 (`Simpan histori perubahan`).
5. **Reconciled `SuratAhliWaris` & `TrackingSkaw`:** Supports multi-heir links via `AhliWaris` (`id_penduduk` FK) and the 6-stage Kelurahan–Kecamatan workflow + `PERLU_REVISI` flag with timestamped tracking logs.
6. **Reconciled `Kesejahteraan` Program Fields:** Added nullable program-specific fields from SRS 5.1.8 (`usiaBulan`, `usiaKehamilanMinggu`, `jenjangTerakhir`, `alamatDetail`) while keeping strict `id_penduduk` FK (`NFR-04.3`).
7. **Unique Constraints Enforced at DB Level:**
   - `Penduduk.nik` → `@unique` (`NFR-04.1`)
   - `Surat.(jenis, nomorSurat)` → `@@unique([jenis, nomorSurat])` (`NFR-04.2`)
   - `User.email` & `User.username` → `@unique`

---

## 2. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    User {
        int id PK
        string username UK
        string email UK
        string passwordHash
        string namaLengkap
        string nip
        boolean isActive
        datetime createdAt
    }

    RtRw {
        int id PK
        string rt
        string rw
    }

    Agenda {
        int id PK
        string kodeAgenda UK
        string kategori "KELURAHAN | PKK"
        string namaKegiatan
        date tanggal
        string jam
        string lokasi
        string pic
        string status "TERJADWAL | SELESAI | DIBATALKAN"
        string catatan
        datetime updatedAt
    }

    Surat {
        int id PK
        string jenis "MASUK | KELUAR"
        string kategoriAsal "INTERNAL_PEMKOT | LUAR_PEMKOT | KELUAR"
        string nomorSurat
        date tanggalSurat
        string pengirimAtauTujuan
        string perihal
        string status
        string keterangan
    }

    Pegawai {
        int id PK
        string nip UK
        string nama
        string jabatan
        string penempatan
        string statusKepegawaian "ASN | PPPK"
        string statusAktif "AKTIF | CUTI | NONAKTIF"
        string emailDinas
        string emailPribadi
        string noTelepon
        string alamatDomisili
        string catatan
    }

    Diklat {
        int id PK
        int pegawaiId FK
        string namaDiklat
        date tanggalDiklat
        string penyelenggara
        string keterangan
    }

    Penduduk {
        int id PK
        string nik UK
        string namaLengkap
        string tempatLahir
        date tanggalLahir
        string jenisKelamin "L | P"
        string alamat
        int rtRwId FK
        string statusPenduduk "TETAP | SEMENTARA | PINDAH | MENINGGAL"
    }

    PendudukStatusHistory {
        int id PK
        int pendudukId FK
        string statusLama
        string statusBaru
        string keterangan
        datetime changedAt
        int changedById FK
    }

    SuratAhliWaris {
        int id PK
        string nomorPengajuan UK
        string nomorSurat
        int pewarisId FK
        int pemohonId FK
        string hubunganPemohon
        date tanggalPengajuan
        date tanggalSelesai
        string statusTerkini
        string catatan
    }

    AhliWaris {
        int id PK
        int skawId FK
        int pendudukId FK
        string hubungan
    }

    TrackingSkaw {
        int id PK
        int skawId FK
        string tahap
        string keterangan
        datetime waktu
        int updatedById FK
    }

    Kesejahteraan {
        int id PK
        string kodeData UK
        int pendudukId FK
        string kategori "STUNTING | IBU_HAMIL | RUTILAHU | PUTUS_SEKOLAH"
        string status "BELUM_DITANGANI | PEMANTAUAN | TINDAK_LANJUT | VERIFIKASI | SELESAI"
        date tanggalPendataan
        int usiaBulan
        int usiaKehamilanMinggu
        string jenjangTerakhir
        string catatan
    }

    Umkm {
        int id PK
        string kodeUmkm UK
        string namaUsaha
        string pemilik
        string jenisUsaha
        string nib
        string noKontak
        string status "AKTIF | NONAKTIF"
        string alamat
        int rtRwId FK
    }

    Infrastruktur {
        int id PK
        string kodeAset UK
        string jenis "SALURAN | PJU | CCTV"
        string namaAset
        string alamat
        int rtRwId FK
        decimal latitude
        decimal longitude
        string kondisi "BAIK | PEMELIHARAAN | PERLU_PERBAIKAN"
        string penanggungJawab
        string noTelpPic
        decimal panjangMeter
        decimal lebarMeter
        date tanggalPengadaan
        date tanggalPemeriksaan
        string catatan
    }

    Dokumen {
        int id PK
        string moduleType
        string jenisDokumen
        string statusKelengkapan "DITERIMA | DIPERIKSA"
        string namaFile
        string storageKey UK
        string mimeType
        int sizeBytes
        int suratId FK
        int skawId FK
        int pegawaiId FK
        int diklatId FK
        int infrastrukturId FK
        datetime uploadedAt
    }

    RtRw ||--o{ Penduduk : "wilayah"
    RtRw ||--o{ Umkm : "wilayah"
    RtRw ||--o{ Infrastruktur : "wilayah"
    Pegawai ||--o{ Diklat : "memiliki"
    Pegawai ||--o{ Dokumen : "lampiran"
    Diklat ||--o{ Dokumen : "sertifikat"
    Surat ||--o{ Dokumen : "lampiran"
    Penduduk ||--o{ PendudukStatusHistory : "riwayat"
    Penduduk ||--o{ Kesejahteraan : "relasi"
    Penduduk ||--o{ SuratAhliWaris : "pewaris"
    Penduduk ||--o{ AhliWaris : "ahli_waris"
    SuratAhliWaris ||--o{ AhliWaris : "daftar"
    SuratAhliWaris ||--o{ TrackingSkaw : "riwayat_tracking"
    SuratAhliWaris ||--o{ Dokumen : "berkas_syarat"
    Infrastruktur ||--o{ Dokumen : "foto_berkas"
    User ||--o{ PendudukStatusHistory : "ubah"
    User ||--o{ TrackingSkaw : "perbarui"
```

---

## 3. Complete `prisma/schema.prisma`

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}

// ==========================================
// ENUMS
// ==========================================

enum KategoriAgenda {
  KELURAHAN
  PKK
}

enum StatusAgenda {
  TERJADWAL
  SELESAI
  DIBATALKAN
}

enum JenisSurat {
  MASUK
  KELUAR
}

enum KategoriAsalSurat {
  INTERNAL_PEMKOT
  LUAR_PEMKOT
  SURAT_KELUAR
}

enum StatusSurat {
  DITERIMA
  DIPROSES
  DRAF
  TERKIRIM
  DIARSIPKAN
}

enum StatusKepegawaian {
  ASN
  PPPK
}

enum StatusAktifPegawai {
  AKTIF
  CUTI
  NONAKTIF
}

enum JenisKelamin {
  L
  P
}

enum StatusPenduduk {
  TETAP
  SEMENTARA
  PINDAH
  MENINGGAL
}

enum TahapSkaw {
  DITERIMA_PELAYANAN
  VERIFIKASI_PELAYANAN
  PERLU_REVISI
  MENUNGGU_TTD_SEKRETARIS
  DIKIRIM_KE_KECAMATAN
  DIPROSES_KECAMATAN
  SELESAI_DI_KELURAHAN
}

enum KategoriKesejahteraan {
  STUNTING
  IBU_HAMIL
  RUTILAHU
  PUTUS_SEKOLAH
}

enum StatusKesejahteraan {
  BELUM_DITANGANI
  PEMANTAUAN
  TINDAK_LANJUT
  DIAJUKAN
  VERIFIKASI
  PENDAMPINGAN
  SELESAI
}

enum StatusUmkm {
  AKTIF
  NONAKTIF
}

enum JenisInfrastruktur {
  SALURAN
  PJU
  CCTV
}

enum KondisiInfrastruktur {
  BAIK
  PEMELIHARAAN
  PERLU_PERBAIKAN
}

enum StatusKelengkapanDokumen {
  DITERIMA
  DIPERIKSA
}

// ==========================================
// MODELS
// ==========================================

model User {
  id           Int      @id @default(autoincrement())
  username     String   @unique
  email        String   @unique
  passwordHash String   @map("password_hash")
  namaLengkap  String   @map("nama_lengkap")
  nip          String?
  noTelp       String?  @map("no_telp")
  isActive     Boolean  @default(true) @map("is_active")
  createdAt    DateTime @default(now()) @map("created_at")
  updatedAt    DateTime @updatedAt @map("updated_at")

  statusChanges PendudukStatusHistory[]
  skawUpdates   TrackingSkaw[]

  @@map("users")
}

model RtRw {
  id   Int    @id @default(autoincrement())
  rt   String // e.g., "001"
  rw   String // e.g., "005"

  penduduk      Penduduk[]
  umkm          Umkm[]
  infrastruktur Infrastruktur[]

  @@unique([rt, rw])
  @@map("master_rt_rw")
}

model Agenda {
  id           Int            @id @default(autoincrement())
  kodeAgenda   String         @unique @map("kode_agenda") // e.g., "AG-026"
  kategori     KategoriAgenda @default(KELURAHAN)
  namaKegiatan String         @map("nama_kegiatan")
  tanggal      DateTime       @db.Date
  jam          String         // "09:00" (WIB)
  lokasi       String?
  pic          String
  peserta      String?
  status       StatusAgenda   @default(TERJADWAL)
  catatan      String?
  createdAt    DateTime       @default(now()) @map("created_at")
  updatedAt    DateTime       @updatedAt @map("updated_at")

  @@index([tanggal, status])
  @@index([kategori])
  @@map("agenda")
}

model Surat {
  id                 Int               @id @default(autoincrement())
  jenis              JenisSurat
  kategoriAsal       KategoriAsalSurat @map("kategori_asal")
  nomorSurat         String            @map("nomor_surat")
  tanggalSurat       DateTime          @map("tanggal_surat") @db.Date
  pengirimAtauTujuan String            @map("pengirim_atau_tujuan")
  perihal            String
  status             StatusSurat       @default(DITERIMA)
  keterangan         String?
  createdAt          DateTime          @default(now()) @map("created_at")
  updatedAt          DateTime          @updatedAt @map("updated_at")

  dokumen Dokumen[]

  @@unique([jenis, nomorSurat]) // NFR-04.2: Nomor surat unik per kategori
  @@index([tanggalSurat])
  @@map("surat")
}

model Pegawai {
  id                Int                @id @default(autoincrement())
  nip               String             @unique
  nama              String
  jabatan           String
  penempatan        String?            // Sekretariat / Pemerintahan / Kesejahteraan / Pembangunan
  statusKepegawaian StatusKepegawaian  @map("status_kepegawaian")
  statusAktif       StatusAktifPegawai @default(AKTIF) @map("status_aktif")
  emailDinas        String?            @map("email_dinas")
  emailPribadi      String?            @map("email_pribadi")
  noTelepon         String?            @map("no_telepon")
  alamatDomisili    String?            @map("alamat_domisili")
  catatan           String?
  createdAt         DateTime           @default(now()) @map("created_at")
  updatedAt         DateTime           @updatedAt @map("updated_at")

  diklat  Diklat[]
  dokumen Dokumen[]

  @@index([statusKepegawaian, statusAktif])
  @@map("pegawai")
}

model Diklat {
  id            Int       @id @default(autoincrement())
  pegawaiId     Int       @map("pegawai_id")
  namaDiklat    String    @map("nama_diklat")
  tanggalDiklat DateTime  @map("tanggal_diklat") @db.Date
  penyelenggara String?
  keterangan    String?
  createdAt     DateTime  @default(now()) @map("created_at")

  pegawai Pegawai   @relation(fields: [pegawaiId], references: [id], onDelete: Cascade)
  dokumen Dokumen[]

  @@index([pegawaiId])
  @@map("diklat")
}

model Penduduk {
  id             Int            @id @default(autoincrement())
  nik            String         @unique @db.VarChar(16) // NFR-04.1: NIK unik 16 digit
  namaLengkap    String         @map("nama_lengkap")
  tempatLahir    String         @map("tempat_lahir")
  tanggalLahir   DateTime       @map("tanggal_lahir") @db.Date
  jenisKelamin   JenisKelamin   @map("jenis_kelamin")
  alamat         String
  rtRwId         Int            @map("rt_rw_id")
  statusPenduduk StatusPenduduk @default(TETAP) @map("status_penduduk")
  createdAt      DateTime       @default(now()) @map("created_at")
  updatedAt      DateTime       @updatedAt @map("updated_at")

  rtRw          RtRw                    @relation(fields: [rtRwId], references: [id])
  statusHistory PendudukStatusHistory[]
  kesejahteraan Kesejahteraan[]
  skawPewaris   SuratAhliWaris[]        @relation("SkawPewaris")
  skawPemohon   SuratAhliWaris[]        @relation("SkawPemohon")
  ahliWarisList AhliWaris[]

  @@index([rtRwId, statusPenduduk])
  @@index([namaLengkap])
  @@map("penduduk")
}

model PendudukStatusHistory {
  id          Int            @id @default(autoincrement())
  pendudukId  Int            @map("penduduk_id")
  statusLama  StatusPenduduk @map("status_lama")
  statusBaru  StatusPenduduk @map("status_baru")
  keterangan  String?
  changedById Int?           @map("changed_by_id")
  changedAt   DateTime       @default(now()) @map("changed_at")

  penduduk  Penduduk @relation(fields: [pendudukId], references: [id], onDelete: Cascade)
  changedBy User?    @relation(fields: [changedById], references: [id], onDelete: SetNull)

  @@index([pendudukId])
  @@map("penduduk_status_history")
}

model SuratAhliWaris {
  id               Int       @id @default(autoincrement())
  nomorPengajuan   String    @unique @map("nomor_pengajuan") // e.g., "AW-2026-018"
  nomorSurat       String?   @unique @map("nomor_surat")
  pewarisId        Int       @map("pewaris_id")              // NFR-04.3: Relasi wajib ke Penduduk
  pemohonId        Int       @map("pemohon_id")              // NFR-04.3: Relasi wajib ke Penduduk
  hubunganPemohon  String    @map("hubungan_pemohon")
  tanggalPengajuan DateTime  @map("tanggal_pengajuan") @db.Date
  tanggalSelesai   DateTime? @map("tanggal_selesai") @db.Date
  statusTerkini    TahapSkaw @default(DITERIMA_PELAYANAN) @map("status_terkini")
  catatan          String?
  createdAt        DateTime  @default(now()) @map("created_at")
  updatedAt        DateTime  @updatedAt @map("updated_at")

  pewaris   Penduduk       @relation("SkawPewaris", fields: [pewarisId], references: [id])
  pemohon   Penduduk       @relation("SkawPemohon", fields: [pemohonId], references: [id])
  ahliWaris AhliWaris[]
  tracking  TrackingSkaw[]
  dokumen   Dokumen[]

  @@index([statusTerkini])
  @@map("surat_ahli_waris")
}

model AhliWaris {
  id         Int    @id @default(autoincrement())
  skawId     Int    @map("skaw_id")
  pendudukId Int    @map("penduduk_id")
  hubungan   String // e.g., "Anak Kandung", "Istri", "Suami"

  skaw     SuratAhliWaris @relation(fields: [skawId], references: [id], onDelete: Cascade)
  penduduk Penduduk       @relation(fields: [pendudukId], references: [id])

  @@unique([skawId, pendudukId])
  @@map("ahli_waris")
}

model TrackingSkaw {
  id          Int       @id @default(autoincrement())
  skawId      Int       @map("skaw_id")
  tahap       TahapSkaw
  keterangan  String?
  waktu       DateTime  @default(now())
  updatedById Int?      @map("updated_by_id")

  skaw      SuratAhliWaris @relation(fields: [skawId], references: [id], onDelete: Cascade)
  updatedBy User?          @relation(fields: [updatedById], references: [id], onDelete: SetNull)

  @@index([skawId, waktu])
  @@map("tracking_skaw")
}

model Kesejahteraan {
  id                  Int                   @id @default(autoincrement())
  kodeData            String                @unique @map("kode_data") // e.g., "ST-048"
  pendudukId          Int                   @map("penduduk_id")       // NFR-04.3: Relasi wajib ke Penduduk
  kategori            KategoriKesejahteraan
  status              StatusKesejahteraan   @default(PEMANTAUAN)
  tanggalPendataan    DateTime              @map("tanggal_pendataan") @db.Date
  usiaBulan           Int?                  @map("usia_bulan")           // Stunting
  usiaKehamilanMinggu Int?                  @map("usia_kehamilan_minggu") // Ibu Hamil
  jenjangTerakhir     String?               @map("jenjang_terakhir")     // Putus Sekolah
  catatan             String?
  createdAt           DateTime              @default(now()) @map("created_at")
  updatedAt           DateTime              @updatedAt @map("updated_at")

  penduduk Penduduk @relation(fields: [pendudukId], references: [id])

  @@index([kategori, status])
  @@index([pendudukId])
  @@map("kesejahteraan")
}

model Umkm {
  id         Int        @id @default(autoincrement())
  kodeUmkm   String     @unique @map("kode_umkm") // e.g., "UM-001"
  namaUsaha  String     @map("nama_usaha")
  pemilik    String
  jenisUsaha String     @map("jenis_usaha")       // Kuliner, Kerajinan, Jasa, Ritel, dll.
  nib        String?
  noKontak   String?    @map("no_kontak")
  status     StatusUmkm @default(AKTIF)
  alamat     String
  rtRwId     Int        @map("rt_rw_id")
  createdAt  DateTime   @default(now()) @map("created_at")
  updatedAt  DateTime   @updatedAt @map("updated_at")

  rtRw RtRw @relation(fields: [rtRwId], references: [id])

  @@index([jenisUsaha, status])
  @@index([rtRwId])
  @@map("umkm")
}

model Infrastruktur {
  id                 Int                  @id @default(autoincrement())
  kodeAset           String               @unique @map("kode_aset") // e.g., "SL-028", "PJ-012", "CC-005"
  jenis              JenisInfrastruktur
  namaAset           String               @map("nama_aset")
  alamat             String
  rtRwId             Int                  @map("rt_rw_id")
  latitude           Decimal?             @db.Decimal(10, 7)
  longitude          Decimal?             @db.Decimal(10, 7)
  kondisi            KondisiInfrastruktur @default(BAIK)
  penanggungJawab    String?              @map("penanggung_jawab")
  noTelpPic          String?              @map("no_telp_pic")
  panjangMeter       Decimal?             @map("panjang_meter") @db.Decimal(8, 2) // Saluran
  lebarMeter         Decimal?             @map("lebar_meter") @db.Decimal(8, 2)   // Saluran
  tanggalPengadaan   DateTime?            @map("tanggal_pengadaan") @db.Date
  tanggalPemeriksaan DateTime?            @map("tanggal_pemeriksaan") @db.Date
  catatan            String?
  createdAt          DateTime             @default(now()) @map("created_at")
  updatedAt          DateTime             @updatedAt @map("updated_at")

  rtRw    RtRw      @relation(fields: [rtRwId], references: [id])
  dokumen Dokumen[]

  @@index([jenis, kondisi])
  @@index([rtRwId])
  @@map("infrastruktur")
}

model Dokumen {
  id                Int                      @id @default(autoincrement())
  moduleType        String                   @map("module_type") // SURAT | SKAW | PEGAWAI | DIKLAT | INFRASTRUKTUR
  jenisDokumen      String?                  @map("jenis_dokumen") // e.g., "KTP", "KK", "AKTA_KEMATIAN", "ID_CARD", "SERTIFIKAT", "FOTO_ASET"
  statusKelengkapan StatusKelengkapanDokumen @default(DITERIMA) @map("status_kelengkapan")
  namaFile          String                   @map("nama_file")
  storageKey        String                   @unique @map("storage_key")
  mimeType          String                   @map("mime_type")
  sizeBytes         Int                      @map("size_bytes")

  suratId         Int? @map("surat_id")
  skawId          Int? @map("skaw_id")
  pegawaiId       Int? @map("pegawai_id")
  diklatId        Int? @map("diklat_id")
  infrastrukturId Int? @map("infrastruktur_id")

  uploadedAt DateTime @default(now()) @map("uploaded_at")

  surat         Surat?          @relation(fields: [suratId], references: [id], onDelete: Cascade)
  skaw          SuratAhliWaris? @relation(fields: [skawId], references: [id], onDelete: Cascade)
  pegawai       Pegawai?        @relation(fields: [pegawaiId], references: [id], onDelete: Cascade)
  diklat        Diklat?         @relation(fields: [diklatId], references: [id], onDelete: Cascade)
  infrastruktur Infrastruktur?  @relation(fields: [infrastrukturId], references: [id], onDelete: Cascade)

  @@index([suratId])
  @@index([skawId])
  @@index([pegawaiId])
  @@index([diklatId])
  @@index([infrastrukturId])
  @@map("dokumen")
}
```

---

## 4. Referential Integrity & Deletion Rules

| Entity | Delete Behavior | Rationale |
|---|---|---|
| `Penduduk` | **Restrict** if referenced by `SuratAhliWaris`, `AhliWaris`, or `Kesejahteraan` (return `409 Conflict` with clear message) | Prevents orphaned legal/welfare records (`NFR-04.3`). Users should instead update `statusPenduduk` to `PINDAH` or `MENINGGAL`. |
| `RtRw` | **Restrict** if referenced by `Penduduk`, `Umkm`, or `Infrastruktur` | Protects master territorial data. |
| `Surat`, `Pegawai`, `Diklat`, `SuratAhliWaris`, `Infrastruktur` | **Cascade** child `Dokumen` / `TrackingSkaw` / `AhliWaris` rows, **AND** delete backing files via `StorageAdapter.delete()` | Prevents orphaned files in Supabase Storage / local disk. |

---

## 5. Seed Data (`prisma/seed.ts`)

1. **Master `RtRw`:** Pre-populate standard RT/RW combinations for Kelurahan Manukan Kulon (configurable via seed array; e.g., RW 001–RW 010, RT 001–RT 008).
2. **Initial Pegawai Account:** Upsert one bootstrap `User` from environment variables (`SEED_ADMIN_EMAIL`, `SEED_ADMIN_USERNAME`, `SEED_ADMIN_PASSWORD`) hashed with `bcrypt` cost 12 so the team can log in immediately after deployment.
