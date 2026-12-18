# Testing & UAT Verification Plan

**Project:** Sistem Arsip dan Pendataan Kelurahan Manukan Kulon (SADEKA)  
**WBS Reference:** 1.5.1 Functional Testing, 1.5.2 Integration Testing, 1.5.3 UAT  
**QA Owners:** Muhammad Naufal Zakcky Dzikrillah, Royyan Dwinanda Kusuma  
**Project Success Criterion (Charter 1.13):** UAT pass rate **>= 95%** across all test cases + single data lookup completes in **<= 1 minute** (T2).

---

## 1. Testing Pyramid & Tooling

| Level | Tooling | Scope | When Run |
|---|---|---|---|
| **Unit Tests** | Vitest | Zod validators (NIK 16-digit, lat/lng, email), masking helpers, H-1 date logic (`Asia/Jakarta`), SKAW transition helpers | Every PR (CI) + per module (A38, A42, A46, A50, A55, A59, A62, A65, A70) |
| **API / Integration Tests** | Vitest + test PostgreSQL DB | Route handlers, Prisma unique constraints (`NIK`, `nomorSurat`), FK integrity (`Kesejahteraan`/`SKAW` → `Penduduk`), auth middleware `401`, private file streaming | End of each sprint & WBS 1.5.2 (A80–A82) |
| **Black-Box Functional & E2E** | Playwright (or manual checklist + Playwright smoke) | Full browser flows matching RTM `TC-01`–`TC-10`, responsive checks (Chrome, Firefox, Edge) | WBS 1.5.1 (A78–A79) |
| **User Acceptance Test (UAT)** | Structured UAT script + Berita Acara UAT | Live testing by pegawai from all 4 sections (Sekretariat, Pemerintahan, Kesejahteraan, Pembangunan) | WBS 1.5.3 (A83–A85) |

---

## 2. RTM-Mapped Test Case Matrix (`TC-01` – `TC-11`)

Every test case below maps directly to **Tabel 14 (Requirements Traceability Matrix)** in `Manajemen Proyek_revisi.pdf`.

### TC-01 — Modul Autentikasi & Privasi (`NFR-01.1`, `NFR-01.2`, `NFR-05.1`)
| Sub-ID | Type | Scenario | Expected Result |
|---|---|---|---|
| `TC-01.1` | Positive | Login with valid email/username & password | Redirects to `/` Dashboard; `sadeka_session` HttpOnly cookie set. |
| `TC-01.2` | Negative | Login with wrong password or unknown user | Stays on `/login`, shows error message; no session cookie set. |
| `TC-01.3` | Security | Access `/penduduk`, `/api/penduduk`, and `/api/files/1` without login | Page redirects to `/login`; API & file endpoint return `401 Unauthorized`. |
| `TC-01.4` | Security | Inspect `users.password_hash` in PostgreSQL | Stored as `$2a$`/`$2b$` bcrypt hash; never plaintext. |
| `TC-01.5` | Positive | Logged-in pegawai creates a new pegawai account in `/akun`, logs out, logs in with new account | New account logs in and accesses all modules (flat access, no role restriction). |
| `TC-01.6` | Positive | Click Logout | Session cleared; pressing Back or revisiting `/agenda` redirects to `/login`. |

### TC-02 — Modul Agenda & Pengingat H-1 (`FR-01.1`–`FR-01.3`, `FR-03.6`)
| Sub-ID | Type | Scenario | Expected Result |
|---|---|---|---|
| `TC-02.1` | Positive | Create agenda (Kelurahan) with tanggal, jam, kegiatan, PIC | Saved with auto `AG-xxx` code and appears in table. |
| `TC-02.2` | Positive | Create agenda with kategori `PKK` and filter by `PKK` | Only PKK agendas displayed; switching filter to `Kelurahan` shows Kelurahan agendas. |
| `TC-02.3` | Positive | Edit agenda status to `SELESAI`; delete another agenda after confirming dialog | Status updated; deleted agenda removed only after confirming modal. |
| `TC-02.4` | Positive | Create agenda scheduled for tomorrow (`H+1`, status `TERJADWAL`), reload app | **Pop-up Pengingat H-1** appears showing tomorrow's agenda. |
| `TC-02.5` | Negative | Dismiss H-1 pop-up ("Tutup untuk hari ini") and reload | Pop-up does not reappear for the same user on the same calendar day. |

### TC-03 — Modul Pengelolaan Surat (`FR-01.4`–`FR-01.6`, `NFR-04.2`)
| Sub-ID | Type | Scenario | Expected Result |
|---|---|---|---|
| `TC-03.1` | Positive | Input Surat Masuk with unique `nomorSurat` and attach PDF (<= 10 MB) | Saved; clicking PDF opens in browser's native PDF viewer (inline). |
| `TC-03.2` | Negative | Input Surat Masuk with an existing `nomorSurat` in `MASUK` | Rejected (`409`); warning displayed, data not saved. |
| `TC-03.3` | Boundary | Upload PDF > 10 MB or `.exe`/`.zip` file | Rejected (`413` / `415`) with clear validation message. |
| `TC-03.4` | Positive | Search by perihal/nomor surat and filter by date range & jenis (`MASUK`/`KELUAR`) | Matching letters returned in <= 1 minute (target < 2s). |
| `TC-03.5` | Positive | Open Detail & Edit letter | Detail displays full fields + PDF link; edits persist. |

### TC-04 — Modul Data Pegawai (`FR-01.7`–`FR-01.9`)
| Sub-ID | Type | Scenario | Expected Result |
|---|---|---|---|
| `TC-04.1` | Positive | Add pegawai (ASN) with NIP, nama, jabatan, email dinas/pribadi, alamat | Saved; NIP masked (`**** **** 0012`) in table list, full on Detail page. |
| `TC-04.2` | Positive | Add Riwayat Diklat + upload certificate PDF, plus Dokumen Pendukung (ID card) | Both saved and viewable via authenticated `/api/files/[id]`. |
| `TC-04.3` | Positive | Filter by `ASN` / `PPPK` and search by nama, NIP, or jabatan | Filtered/searched results accurate. |

### TC-05 — Modul Data Penduduk (`FR-02.1`–`FR-02.4`, `NFR-04.1`)
| Sub-ID | Type | Scenario | Expected Result |
|---|---|---|---|
| `TC-05.1` | Positive | Add resident with valid 16-digit NIK and RT/RW | Saved; NIK masked in list view, full on Detail page. |
| `TC-05.2` | Negative | Add resident with duplicate NIK | Rejected (`409 DUPLICATE_NIK`). |
| `TC-05.3` | Boundary | Add resident with 15-digit or 17-digit NIK | Rejected (`400`) by Zod validation. |
| `TC-05.4` | Positive | Update resident status from `TETAP` to `PINDAH` / `MENINGGAL` | Status updated and new entry recorded in `PendudukStatusHistory`. |
| `TC-05.5` | Positive | Multi-filter by status + RT/RW + jenis kelamin, and search by NIK/nama | Accurate subset displayed. |

### TC-06 — Modul Surat Keterangan Ahli Waris / SKAW (`FR-02.5`, `FR-02.6`, `NFR-04.3`)
| Sub-ID | Type | Scenario | Expected Result |
|---|---|---|---|
| `TC-06.1` | Positive | Create SKAW selecting registered pewaris, pemohon, and 2 heirs from `Penduduk` + upload KTP/KK/Akta Kematian PDFs | Saved with initial tracking stage `DITERIMA_PELAYANAN` and PDFs viewable. |
| `TC-06.2` | Negative | Attempt POST `/api/skaw` with non-existent `pewarisId` or `pendudukId` | Rejected (`400` / FK integrity enforced). |
| `TC-06.3` | Positive | Update tracking through stages (`VERIFIKASI_PELAYANAN` → `PERLU_REVISI` → `MENUNGGU_TTD_SEKRETARIS` → `DIKIRIM_KE_KECAMATAN` → `DIPROSES_KECAMATAN` → `SELESAI_DI_KELURAHAN`) | Timeline displays every stage with timestamp, note, and updater; `tanggalSelesai` populated at final stage. |

### TC-07 — Modul Data Kesejahteraan (`FR-03.1`–`FR-03.3`, `NFR-04.3`)
| Sub-ID | Type | Scenario | Expected Result |
|---|---|---|---|
| `TC-07.1` | Positive | Add Stunting, Ibu Hamil, Rutilahu, and Putus Sekolah records linked to registered `Penduduk` | Saved; list view shows initials (`Anak A.`) & program-specific columns; Detail shows full data. |
| `TC-07.2` | Negative | Attempt POST `/api/kesejahteraan` without valid `pendudukId` | Rejected (`400`). |
| `TC-07.3` | Positive | Filter by kategori, status, and RT/RW | Matching welfare records shown. |

### TC-08 — Modul Data UMKM (`FR-03.4`, `FR-03.5`)
| Sub-ID | Type | Scenario | Expected Result |
|---|---|---|---|
| `TC-08.1` | Positive | CRUD UMKM (with optional NIB blank and filled) | Saved, updated, and deleted (with confirmation). |
| `TC-08.2` | Positive | Filter UMKM by jenis usaha and RT/RW | Matching UMKM records shown. |

### TC-09 — Modul Infrastruktur (`FR-04.1`–`FR-04.5`)
| Sub-ID | Type | Scenario | Expected Result |
|---|---|---|---|
| `TC-09.1` | Positive | CRUD Saluran (with `panjang`/`lebar` & photo), PJU (with berkas), and CCTV (with PIC name/phone & photo) | All 3 tabs persist and display files privately. |
| `TC-09.2` | Positive | Save valid `latitude`/`longitude` and click "Buka di Google Maps" on Detail page | Map preview renders pin; external link opens exact coordinates in Google Maps. |
| `TC-09.3` | Positive | Filter by jenis, kondisi (`BAIK`/`PEMELIHARAAN`/`PERLU_PERBAIKAN`), and RT/RW | Accurate results displayed. |

### TC-10 — Komponen Bersama & Usability (`NFR-02.1`, `NFR-03.1`, `NFR-03.2`)
| Sub-ID | Type | Scenario | Expected Result |
|---|---|---|---|
| `TC-10.1` | Positive | Trigger Delete on every module (Agenda, Surat, Pegawai, Penduduk, SKAW, Kesejahteraan, UMKM, Infrastruktur) | Confirmation modal ("Tindakan tidak dapat dibatalkan") appears; clicking "Batal" preserves record. |
| `TC-10.2` | Negative | Delete a `Penduduk` linked to SKAW or Kesejahteraan | Blocked (`409`) with helpful message explaining linked records exist. |
| `TC-10.3` | Usability | Inspect all forms & sidebar navigation | Consistent sidebar across all pages; all mandatory fields marked with red `*`. |

### TC-11 — Integration, Backup & UAT (`WBS 1.5.2`, `1.5.3`, `1.6.1`)
| Sub-ID | Type | Scenario | Expected Result |
|---|---|---|---|
| `TC-11.1` | Integration | End-to-end cross-module flow: Create `Penduduk` → link to `SKAW` & `Kesejahteraan` → create `PKK` agenda → upload & open PDF → logout & verify direct URL blocked | All cross-module relations and security guards pass. |
| `TC-11.2` | Performance | Timed search benchmark (T2): locate a specific Surat, Pegawai, Penduduk, and UMKM | Each lookup completed in **<= 1 minute** (target < 10 seconds including UI navigation). |
| `TC-11.3` | Recovery | Run backup script (`pg_dump` + storage archive) and restore to staging DB | All tables and files restored intact without data loss. |
| `TC-11.4` | UAT | Execute UAT checklist with pegawai from all 4 kelurahan sections | **>= 95%** of test cases `PASSED`; Berita Acara UAT signed by Ibu Ika Septin Ayuningtyas, A.Md., S.A.P. |
