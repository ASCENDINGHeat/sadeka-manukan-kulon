import { z } from "zod";

const dateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD.");

export const createSuratSchema = z.object({
  jenis: z.enum(["MASUK", "KELUAR"]),
  kategoriAsal: z.enum(["INTERNAL_PEMKOT", "LUAR_PEMKOT", "SURAT_KELUAR"]),
  nomorSurat: z
    .string()
    .trim()
    .min(2, "Nomor surat wajib diisi.")
    .max(120),
  tanggalSurat: dateStringSchema,
  pengirimAtauTujuan: z
    .string()
    .trim()
    .min(2, "Pengirim / tujuan wajib diisi.")
    .max(200),
  perihal: z.string().trim().min(3, "Perihal surat wajib diisi.").max(300),
  status: z
    .enum(["DITERIMA", "DIPROSES", "DRAF", "TERKIRIM", "DIARSIPKAN"])
    .optional()
    .default("DITERIMA"),
  keterangan: z
    .string()
    .trim()
    .max(500)
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v : null)),
});

export const updateSuratSchema = createSuratSchema.partial();
