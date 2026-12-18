import { describe, expect, it } from "vitest";
import { createPendudukSchema } from "@/lib/validators/penduduk";
import { createSkawSchema } from "@/lib/validators/skaw";
import { createAgendaSchema } from "@/lib/validators/agenda";
import { createSuratSchema } from "@/lib/validators/surat";
import { formatSequentialCode } from "@/lib/code-generator";

describe("Sprint 2 validators & code generator", () => {
  it("enforces exact 16-digit numeric NIK for Penduduk", () => {
    const valid = createPendudukSchema.parse({
      nik: "3578091205951042",
      namaLengkap: "Budi Santoso",
      tempatLahir: "Surabaya",
      tanggalLahir: "1995-05-12",
      jenisKelamin: "L",
      alamat: "Jl. Manukan Kulon No. 10",
      rtRwId: 1,
    });
    expect(valid.statusPenduduk).toBe("TETAP");

    expect(() =>
      createPendudukSchema.parse({
        nik: "3578091205", // too short
        namaLengkap: "Budi",
        tempatLahir: "Surabaya",
        tanggalLahir: "1995-05-12",
        jenisKelamin: "L",
        alamat: "Jl. Manukan",
        rtRwId: 1,
      })
    ).toThrow();
  });

  it("requires at least 1 ahli waris for SKAW", () => {
    expect(() =>
      createSkawSchema.parse({
        pewarisId: 1,
        pemohonId: 2,
        hubunganPemohon: "Anak Kandung",
        tanggalPengajuan: "2026-05-10",
        ahliWaris: [],
      })
    ).toThrow();

    const parsed = createSkawSchema.parse({
      pewarisId: 1,
      pemohonId: 2,
      hubunganPemohon: "Anak Kandung",
      tanggalPengajuan: "2026-05-10",
      ahliWaris: [{ pendudukId: 2, hubungan: "Anak Kandung" }],
    });
    expect(parsed.ahliWaris).toHaveLength(1);
  });

  it("validates Agenda time format (HH:MM) and Surat payload", () => {
    expect(() =>
      createAgendaSchema.parse({
        namaKegiatan: "Rapat RW",
        kategori: "KELURAHAN",
        tanggal: "2026-05-12",
        jam: "9:00",
        pic: "Sekretaris",
      })
    ).toThrow();

    const surat = createSuratSchema.parse({
      jenis: "MASUK",
      kategoriAsal: "INTERNAL_PEMKOT",
      nomorSurat: "005/123/436.9.20/2026",
      tanggalSurat: "2026-05-12",
      pengirimAtauTujuan: "Kecamatan Tandes",
      perihal: "Undangan Rapat Koordinasi",
    });
    expect(surat.status).toBe("DITERIMA");
  });

  it("formats sequential codes deterministically", () => {
    expect(formatSequentialCode("AG", null)).toBe("AG-001");
    expect(formatSequentialCode("AG", "AG-026")).toBe("AG-027");
    expect(formatSequentialCode("AW-2026", "AW-2026-009")).toBe("AW-2026-010");
  });
});
