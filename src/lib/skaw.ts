/**
 * 6-Stage SKAW (Surat Keterangan Ahli Waris) tracking state machine
 * per SRS Activity Diagram 3.11 & IMPLEMENTATION_DRAFT.md Section 4.2.
 */

export const SKAW_STAGES = [
  "DITERIMA_PELAYANAN",
  "VERIFIKASI_PELAYANAN",
  "PERLU_REVISI",
  "MENUNGGU_TTD_SEKRETARIS",
  "DIKIRIM_KE_KECAMATAN",
  "DIPROSES_KECAMATAN",
  "SELESAI_DI_KELURAHAN",
] as const;

export type SkawStage = (typeof SKAW_STAGES)[number];

export const SKAW_STAGE_LABELS: Record<SkawStage, string> = {
  DITERIMA_PELAYANAN: "Diterima Pelayanan",
  VERIFIKASI_PELAYANAN: "Verifikasi Pelayanan",
  PERLU_REVISI: "Perlu Revisi Berkas",
  MENUNGGU_TTD_SEKRETARIS: "Menunggu TTD Sekretaris",
  DIKIRIM_KE_KECAMATAN: "Dikirim ke Kecamatan",
  DIPROSES_KECAMATAN: "Diproses Kecamatan",
  SELESAI_DI_KELURAHAN: "Selesai di Kelurahan",
};

export const SKAW_ALLOWED_TRANSITIONS: Record<SkawStage, readonly SkawStage[]> = {
  DITERIMA_PELAYANAN: ["VERIFIKASI_PELAYANAN"],
  VERIFIKASI_PELAYANAN: ["PERLU_REVISI", "MENUNGGU_TTD_SEKRETARIS"],
  PERLU_REVISI: ["VERIFIKASI_PELAYANAN"],
  MENUNGGU_TTD_SEKRETARIS: ["DIKIRIM_KE_KECAMATAN", "PERLU_REVISI"],
  DIKIRIM_KE_KECAMATAN: ["DIPROSES_KECAMATAN"],
  DIPROSES_KECAMATAN: ["SELESAI_DI_KELURAHAN", "PERLU_REVISI"],
  SELESAI_DI_KELURAHAN: [],
};

export function isValidSkawTransition(from: SkawStage, to: SkawStage): boolean {
  return SKAW_ALLOWED_TRANSITIONS[from].includes(to);
}

export function isFinalSkawStage(stage: SkawStage): boolean {
  return stage === "SELESAI_DI_KELURAHAN";
}
