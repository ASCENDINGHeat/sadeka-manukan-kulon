import { z } from "zod";

const dateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD.");

const timeStringSchema = z
  .string()
  .trim()
  .regex(/^\d{2}:\d{2}$/, "Format jam harus HH:MM (contoh: 09:00).");

export const createAgendaSchema = z.object({
  namaKegiatan: z
    .string()
    .trim()
    .min(3, "Nama kegiatan wajib diisi.")
    .max(200),
  kategori: z.enum(["KELURAHAN", "PKK"]).default("KELURAHAN"),
  tanggal: dateStringSchema,
  jam: timeStringSchema,
  lokasi: z
    .string()
    .trim()
    .max(200)
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v : null)),
  pic: z.string().trim().min(2, "Penanggung jawab (PIC) wajib diisi.").max(120),
  peserta: z
    .string()
    .trim()
    .max(300)
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v : null)),
  status: z.enum(["TERJADWAL", "SELESAI", "DIBATALKAN"]).optional().default("TERJADWAL"),
  catatan: z
    .string()
    .trim()
    .max(500)
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v : null)),
});

export const updateAgendaSchema = createAgendaSchema.partial();
