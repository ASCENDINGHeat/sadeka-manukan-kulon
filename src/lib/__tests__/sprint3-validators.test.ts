import { describe, expect, it } from "vitest";
import {
  createDiklatSchema,
  createPegawaiSchema,
} from "@/lib/validators/pegawai";
import { createKesejahteraanSchema } from "@/lib/validators/kesejahteraan";
import { createUmkmSchema } from "@/lib/validators/umkm";
import {
  buildGoogleMapsUrl,
  createInfrastrukturSchema,
  updateInfrastrukturSchema,
} from "@/lib/validators/infrastruktur";

describe("Sprint 3 validators", () => {
  it("validates pegawai & diklat payloads", () => {
    const valid = createPegawaiSchema.parse({
      nip: "198501012010011001",
      nama: "Budi Santoso",
      jabatan: "Sekretaris Kelurahan",
      statusKepegawaian: "ASN",
      emailDinas: "BUDI@SURABAYA.GO.ID",
      emailPribadi: "",
    });
    expect(valid.emailDinas).toBe("budi@surabaya.go.id");
    expect(valid.emailPribadi).toBeNull();
    expect(valid.statusAktif).toBe("AKTIF");

    const invalidNip = createPegawaiSchema.safeParse({
      nip: "ABC-12345",
      nama: "Budi",
      jabatan: "Staf",
      statusKepegawaian: "PPPK",
    });
    expect(invalidNip.success).toBe(false);

    const diklat = createDiklatSchema.parse({
      namaDiklat: "Diklat Kepemimpinan",
      tanggalDiklat: "2026-03-15",
      penyelenggara: "BPSDM Jatim",
    });
    expect(diklat.namaDiklat).toBe("Diklat Kepemimpinan");
  });

  it("validates kesejahteraan payload and rejects missing pendudukId or out-of-range age", () => {
    const valid = createKesejahteraanSchema.parse({
      pendudukId: "12",
      kategori: "STUNTING",
      status: "PEMANTAUAN",
      tanggalPendataan: "2026-04-01",
      usiaBulan: "24",
    });
    expect(valid.pendudukId).toBe(12);
    expect(valid.usiaBulan).toBe(24);

    const missingPenduduk = createKesejahteraanSchema.safeParse({
      pendudukId: 0,
      kategori: "RUTILAHU",
      tanggalPendataan: "2026-04-01",
    });
    expect(missingPenduduk.success).toBe(false);

    const badWeeks = createKesejahteraanSchema.safeParse({
      pendudukId: 5,
      kategori: "IBU_HAMIL",
      tanggalPendataan: "2026-04-01",
      usiaKehamilanMinggu: 60,
    });
    expect(badWeeks.success).toBe(false);
  });

  it("validates UMKM payload", () => {
    const valid = createUmkmSchema.parse({
      namaUsaha: "Warung Manukan Jaya",
      pemilik: "Siti Aminah",
      jenisUsaha: "Kuliner",
      alamat: "Jl. Manukan Tengah No. 12",
      rtRwId: 3,
      nib: "",
    });
    expect(valid.status).toBe("AKTIF");
    expect(valid.nib).toBeNull();
  });

  it("validates infrastruktur coordinates, bounds, pairing, and Google Maps URL", () => {
    const valid = createInfrastrukturSchema.parse({
      jenis: "PJU",
      namaAset: "PJU Depan Balai RW 05",
      alamat: "Jl. Manukan Kulon",
      rtRwId: 2,
      latitude: "-7.257472",
      longitude: "112.669123",
      kondisi: "BAIK",
    });
    expect(valid.latitude).toBeCloseTo(-7.257472);
    expect(valid.longitude).toBeCloseTo(112.669123);
    expect(buildGoogleMapsUrl(valid.latitude, valid.longitude)).toBe(
      "https://www.google.com/maps?q=-7.257472,112.669123"
    );
    expect(buildGoogleMapsUrl(null, null)).toBeNull();

    // Missing longitude pair should fail
    const unpaired = createInfrastrukturSchema.safeParse({
      jenis: "CCTV",
      namaAset: "CCTV Simpang 3",
      alamat: "Jl. Manukan Lor",
      rtRwId: 1,
      latitude: -7.25,
      longitude: "",
    });
    expect(unpaired.success).toBe(false);

    // Out of bounds latitude should fail
    const outOfBounds = createInfrastrukturSchema.safeParse({
      jenis: "SALURAN",
      namaAset: "Saluran Utama",
      alamat: "Jl. Manukan",
      rtRwId: 1,
      latitude: -95,
      longitude: 112.6,
    });
    expect(outOfBounds.success).toBe(false);

    // Partial update without coordinates should pass
    const partialOk = updateInfrastrukturSchema.safeParse({
      kondisi: "PERLU_PERBAIKAN",
      catatan: "Lampu mati sejak semalam",
    });
    expect(partialOk.success).toBe(true);
  });
});
