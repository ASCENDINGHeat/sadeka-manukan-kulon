import { describe, expect, it } from "vitest";
import { isFinalSkawStage, isValidSkawTransition } from "@/lib/skaw";

describe("SKAW 6-stage state machine", () => {
  it("allows the standard 6-stage Kelurahan–Kecamatan progression", () => {
    expect(
      isValidSkawTransition("DITERIMA_PELAYANAN", "VERIFIKASI_PELAYANAN")
    ).toBe(true);
    expect(
      isValidSkawTransition("VERIFIKASI_PELAYANAN", "MENUNGGU_TTD_SEKRETARIS")
    ).toBe(true);
    expect(
      isValidSkawTransition("MENUNGGU_TTD_SEKRETARIS", "DIKIRIM_KE_KECAMATAN")
    ).toBe(true);
    expect(
      isValidSkawTransition("DIKIRIM_KE_KECAMATAN", "DIPROSES_KECAMATAN")
    ).toBe(true);
    expect(
      isValidSkawTransition("DIPROSES_KECAMATAN", "SELESAI_DI_KELURAHAN")
    ).toBe(true);
  });

  it("supports PERLU_REVISI loop back to VERIFIKASI_PELAYANAN", () => {
    expect(isValidSkawTransition("VERIFIKASI_PELAYANAN", "PERLU_REVISI")).toBe(
      true
    );
    expect(isValidSkawTransition("PERLU_REVISI", "VERIFIKASI_PELAYANAN")).toBe(
      true
    );
  });

  it("blocks skipping stages or leaving the terminal stage", () => {
    expect(
      isValidSkawTransition("DITERIMA_PELAYANAN", "SELESAI_DI_KELURAHAN")
    ).toBe(false);
    expect(
      isValidSkawTransition("SELESAI_DI_KELURAHAN", "VERIFIKASI_PELAYANAN")
    ).toBe(false);
    expect(isFinalSkawStage("SELESAI_DI_KELURAHAN")).toBe(true);
    expect(isFinalSkawStage("DIPROSES_KECAMATAN")).toBe(false);
  });
});
