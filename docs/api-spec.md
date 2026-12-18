# REST API & Route Handler Contract

**Project:** Sistem Arsip dan Pendataan Kelurahan Manukan Kulon (SADEKA)  
**Base Path:** `/api` (Next.js App Router Route Handlers)  
**Auth:** All endpoints except `POST /api/auth/login` and `GET /api/health` require a valid `sadeka_session` HTTP-only cookie (`401 Unauthorized` otherwise).

---

## 1. Standard Conventions

### Response Envelope
- **Success (Single):** `{ "data": { ... } }`
- **Success (Paginated List):**
  ```json
  {
    "data": [ ... ],
    "meta": { "page": 1, "limit": 10, "total": 86, "totalPages": 9 }
  }
  ```
- **Error:**
  ```json
  {
    "error": {
      "code": "DUPLICATE_NOMOR_SURAT",
      "message": "Nomor surat sudah terdaftar pada kategori ini.",
      "details": { "nomorSurat": ["Sudah digunakan"] }
    }
  }
  ```

### Standard HTTP Status Codes
- `200 OK` — Read / Update / Delete success
- `201 Created` — Resource created
- `400 Bad Request` — Zod validation error (invalid input / missing required fields)
- `401 Unauthorized` — Missing or expired session cookie
- `404 Not Found` — Record or file does not exist
- `409 Conflict` — Unique constraint violation (duplicate NIK, duplicate nomor surat, duplicate email/username, or FK delete restriction)
- `413 Payload Too Large` — File exceeds `10 MB`
- `415 Unsupported Media Type` — Disallowed file MIME type

---

## 2. Authentication & Internal Account Management (WBS 1.4.1)

| Method | Endpoint | Description | Request Body / Params |
|---|---|---|---|
| `POST` | `/api/auth/login` | Authenticate pegawai & set `sadeka_session` cookie | `{ identifier: string (email or username), password: string, rememberMe?: boolean }` |
| `POST` | `/api/auth/logout` | Clear `sadeka_session` cookie | — |
| `GET` | `/api/auth/me` | Get current logged-in pegawai profile | — |
| `GET` | `/api/users` | List all pegawai login accounts | `?q=&isActive=` |
| `POST` | `/api/users` | Create new pegawai account from inside app (no roles) | `{ username, email, namaLengkap, nip?, noTelp?, password (min 8) }` |
| `PATCH` | `/api/users/[id]` | Update account info, toggle `isActive`, or reset password | `{ namaLengkap?, nip?, isActive?, newPassword? }` |
| `DELETE` | `/api/users/[id]` | Delete account (blocked if deleting own active account) | — |

---

## 3. Dashboard & Master Data (WBS 1.4.6)

| Method | Endpoint | Description | Query Params |
|---|---|---|---|
| `GET` | `/api/dashboard/summary` | Returns counts (`totalPenduduk`, `totalSuratMasuk`, `totalUmkm`, `totalAgenda`), 4 latest agendas, and monthly `suratMasuk` vs `suratKeluar` chart series | `?year=2026` |
| `GET` | `/api/master/rtrw` | List all master RT/RW options (sorted by RW, RT) | `?rw=005` |
| `POST` | `/api/master/rtrw` | Add new RT/RW entry if needed | `{ rt, rw }` |

---

## 4. Private File Upload & Streaming (WBS 1.3.3, 1.4.6)

| Method | Endpoint | Description | Notes |
|---|---|---|---|
| `POST` | `/api/files/upload` | Upload PDF/photo (`multipart/form-data`) | Fields: `file` (max 10 MB), `moduleType`, `entityId`, `jenisDokumen?`. Stores via `StorageAdapter` (outside `public/`), creates `Dokumen` row, returns `{ data: Dokumen }`. |
| `GET` | `/api/files/[id]` | Stream private file to browser | Auth-checked. Returns `Content-Disposition: inline` so PDF opens in native browser viewer (with built-in Download & Print). |
| `PATCH` | `/api/files/[id]` | Update document metadata (e.g., SKAW `statusKelengkapan`: `DITERIMA` / `DIPERIKSA`) | `{ statusKelengkapan?, jenisDokumen? }` |
| `DELETE` | `/api/files/[id]` | Delete `Dokumen` row + backing file in storage | — |

---

## 5. Modul Sekretariat & Agenda (WBS 1.4.2)

### 5.1 Agenda & Pengingat H-1 (`FR-01.1`–`FR-01.3`, `FR-03.6`)
| Method | Endpoint | Description | Query / Body |
|---|---|---|---|
| `GET` | `/api/agenda` | List & search agendas | `?q=&kategori=KELURAHAN\|PKK&status=TERJADWAL\|SELESAI\|DIBATALKAN&page=1&limit=10` |
| `GET` | `/api/agenda/reminders` | Fetch H-1 reminders (agendas where `tanggal = tomorrow` in `Asia/Jakarta` AND `status = TERJADWAL`; optional `?includeToday=true`) | Returns `{ data: Agenda[], targetDate: "YYYY-MM-DD" }` |
| `POST` | `/api/agenda` | Create agenda (auto-generates `kodeAgenda` e.g. `AG-027`) | `{ namaKegiatan*, kategori*, tanggal*, jam*, pic*, lokasi?, peserta?, status?, catatan? }` |
| `GET` | `/api/agenda/[id]` | Detail agenda | — |
| `PATCH` | `/api/agenda/[id]` | Update agenda | Partial body |
| `DELETE` | `/api/agenda/[id]` | Delete agenda | — |

### 5.2 Pengelolaan Surat (`FR-01.4`–`FR-01.6`, `NFR-04.2`)
| Method | Endpoint | Description | Query / Body |
|---|---|---|---|
| `GET` | `/api/surat` | List & filter letters | `?jenis=MASUK\|KELUAR&q=&status=&dateFrom=&dateTo=&kategoriAsal=&page=1&limit=10` |
| `POST` | `/api/surat` | Create letter; returns `409 DUPLICATE_NOMOR_SURAT` if `(jenis, nomorSurat)` exists | `{ jenis*, kategoriAsal*, nomorSurat*, tanggalSurat*, pengirimAtauTujuan*, perihal*, status*, keterangan? }` |
| `GET` | `/api/surat/[id]` | Detail letter including attached `dokumen[]` | — |
| `PATCH` | `/api/surat/[id]` | Edit letter (re-checks unique `(jenis, nomorSurat)`) | Partial body |
| `DELETE` | `/api/surat/[id]` | Delete letter & attached private files | — |

### 5.3 Data Pegawai & Riwayat Diklat (`FR-01.7`–`FR-01.9`)
| Method | Endpoint | Description | Query / Body |
|---|---|---|---|
| `GET` | `/api/pegawai` | List & search pegawai (masks NIP in list response unless `?unmasked=true` on detail) | `?q=&statusKepegawaian=ASN\|PPPK&statusAktif=AKTIF\|CUTI\|NONAKTIF&page=1&limit=10` |
| `POST` | `/api/pegawai` | Create pegawai (`409` if duplicate NIP) | `{ nip*, nama*, jabatan*, statusKepegawaian*, penempatan?, statusAktif?, emailDinas?, emailPribadi?, noTelepon?, alamatDomisili?, catatan? }` |
| `GET` | `/api/pegawai/[id]` | Full pegawai detail (unmasked NIP) + `diklat[]` (with certificates) + `dokumen[]` | — |
| `PATCH` | `/api/pegawai/[id]` | Update pegawai | Partial body |
| `DELETE` | `/api/pegawai/[id]` | Delete pegawai, diklat, & attached files | — |
| `POST` | `/api/pegawai/[id]/diklat` | Add training record | `{ namaDiklat*, tanggalDiklat*, penyelenggara?, keterangan? }` |
| `DELETE` | `/api/pegawai/[id]/diklat/[diklatId]` | Remove training record & certificate file | — |

---

## 6. Modul Seksi Pemerintahan & Pelayanan Publik (WBS 1.4.3)

### 6.1 Data Penduduk (`FR-02.1`–`FR-02.4`, `NFR-04.1`)
| Method | Endpoint | Description | Query / Body |
|---|---|---|---|
| `GET` | `/api/penduduk` | List & filter residents (returns masked NIK in list view) | `?q=&status=TETAP\|SEMENTARA\|PINDAH\|MENINGGAL&rtRwId=&rw=&jenisKelamin=L\|P&page=1&limit=10` |
| `GET` | `/api/penduduk/lookup` | Fast autocomplete search for SKAW & Kesejahteraan forms | `?q=<nik_or_name>&limit=10` |
| `POST` | `/api/penduduk` | Create resident; validates 16-digit numeric NIK, `409 DUPLICATE_NIK` if exists | `{ nik*, namaLengkap*, tempatLahir*, tanggalLahir*, jenisKelamin*, alamat*, rtRwId*, statusPenduduk? }` |
| `GET` | `/api/penduduk/[id]` | Full resident detail (unmasked NIK) + `statusHistory[]` + related SKAW/Kesejahteraan counts | — |
| `PATCH` | `/api/penduduk/[id]` | Edit resident biodata | Partial body |
| `PATCH` | `/api/penduduk/[id]/status` | Dedicated status change endpoint; atomically updates `statusPenduduk` & inserts `PendudukStatusHistory` | `{ statusBaru*, keterangan? }` |
| `DELETE` | `/api/penduduk/[id]` | Delete resident (`409` if referenced by SKAW or Kesejahteraan) | — |

### 6.2 Surat Keterangan Ahli Waris / SKAW (`FR-02.5`–`FR-02.6`, `NFR-04.3`)
| Method | Endpoint | Description | Query / Body |
|---|---|---|---|
| `GET` | `/api/skaw` | List SKAW applications | `?q=&status=<TahapSkaw>&page=1&limit=10` |
| `POST` | `/api/skaw` | Create SKAW linked to existing `pewarisId`, `pemohonId`, and `ahliWaris[]` (rejects with `400` if any `pendudukId` does not exist). Automatically inserts initial `TrackingSkaw` entry (`DITERIMA_PELAYANAN`). | `{ pewarisId*, pemohonId*, hubunganPemohon*, tanggalPengajuan*, nomorSurat?, catatan?, ahliWaris: [{ pendudukId*, hubungan* }] }` |
| `GET` | `/api/skaw/[id]` | Full SKAW detail + `pewaris`, `pemohon`, `ahliWaris[]`, `tracking[]` (ordered chronologically), `dokumen[]` | — |
| `PATCH` | `/api/skaw/[id]` | Update SKAW metadata / heirs list | Partial body |
| `POST` | `/api/skaw/[id]/tracking` | Advance or update tracking stage; updates `SuratAhliWaris.statusTerkini` (sets `tanggalSelesai` when `SELESAI_DI_KELURAHAN`) and appends `TrackingSkaw` log | `{ tahap*: TahapSkaw, keterangan? }` |
| `DELETE` | `/api/skaw/[id]` | Delete SKAW, tracking logs, & attached files | — |

---

## 7. Modul Seksi Kesejahteraan Rakyat & Perekonomian (WBS 1.4.4)

### 7.1 Data Kesejahteraan (`FR-03.1`–`FR-03.3`, `NFR-04.3`)
| Method | Endpoint | Description | Query / Body |
|---|---|---|---|
| `GET` | `/api/kesejahteraan` | List welfare records (masks resident name to initials in list view) | `?kategori=STUNTING\|IBU_HAMIL\|RUTILAHU\|PUTUS_SEKOLAH&status=&rtRwId=&rw=&q=&page=1&limit=10` |
| `POST` | `/api/kesejahteraan` | Create welfare record; strictly validates `pendudukId` exists (`400` otherwise) | `{ pendudukId*, kategori*, status*, tanggalPendataan*, usiaBulan?, usiaKehamilanMinggu?, jenjangTerakhir?, catatan? }` |
| `GET` | `/api/kesejahteraan/[id]` | Full detail (unmasked resident info + RT/RW + notes) | — |
| `PATCH` | `/api/kesejahteraan/[id]` | Update welfare record | Partial body |
| `DELETE` | `/api/kesejahteraan/[id]` | Delete welfare record | — |

### 7.2 Data UMKM (`FR-03.4`–`FR-03.5`)
| Method | Endpoint | Description | Query / Body |
|---|---|---|---|
| `GET` | `/api/umkm` | List & filter UMKM | `?q=&jenisUsaha=&status=AKTIF\|NONAKTIF&rtRwId=&rw=&page=1&limit=10` |
| `POST` | `/api/umkm` | Create UMKM | `{ namaUsaha*, pemilik*, jenisUsaha*, alamat*, rtRwId*, nib?, noKontak?, status? }` |
| `GET` | `/api/umkm/[id]` | Detail UMKM | — |
| `PATCH` | `/api/umkm/[id]` | Update UMKM | Partial body |
| `DELETE` | `/api/umkm/[id]` | Delete UMKM | — |

---

## 8. Modul Seksi Ketenteraman, Ketertiban & Pembangunan (WBS 1.4.5)

### 8.1 Data Infrastruktur (`FR-04.1`–`FR-04.5`)
| Method | Endpoint | Description | Query / Body |
|---|---|---|---|
| `GET` | `/api/infrastruktur` | List & filter infrastructure assets | `?jenis=SALURAN\|PJU\|CCTV&kondisi=BAIK\|PEMELIHARAAN\|PERLU_PERBAIKAN&rtRwId=&rw=&q=&page=1&limit=10` |
| `POST` | `/api/infrastruktur` | Create asset (validates `latitude` `-90..90` & `longitude` `-180..180` if provided) | `{ jenis*, namaAset*, alamat*, rtRwId*, kondisi*, latitude?, longitude?, penanggungJawab?, noTelpPic?, panjangMeter?, lebarMeter?, tanggalPengadaan?, tanggalPemeriksaan?, catatan? }` |
| `GET` | `/api/infrastruktur/[id]` | Detail asset + `dokumen[]` (photos/files) + computed `googleMapsUrl` (`https://www.google.com/maps?q=lat,lng`) | — |
| `PATCH` | `/api/infrastruktur/[id]` | Update asset | Partial body |
| `DELETE` | `/api/infrastruktur/[id]` | Delete asset & attached photos/files | — |
