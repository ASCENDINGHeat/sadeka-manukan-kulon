import { z } from "zod";
import { SKAW_STAGES } from "@/lib/skaw";

const dateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD.");

export const ahliWarisItemSchema = z.object({
  pendudukId: z.coerce.number().int().positive("Data penduduk ahli waris wajib dipilih."),
  hubungan: z.string().trim().min(2, "Hubungan ahli waris wajib diisi.").max(80),
});

export const createSkawSchema = z.object({
  pewarisId: z.coerce.number().int().positive("Data pewaris wajib dipilih."),
  pemohonId: z.coerce.number().int().positive("Data pemohon wajib dipilih."),
  hubunganPemohon: z
    .string()
    .trim()
    .min(2, "Hubungan pemohon wajib diisi.")
    .max(80),
  tanggalPengajuan: dateStringSchema,
  nomorSurat: z
    .string()
    .trim()
    .max(100)
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v : null)),
  catatan: z
    .string()
    .trim()
    .max(500)
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v : null)),
  ahliWaris: z
    .array(ahliWarisItemSchema)
    .min(1, "Minimal 1 ahli waris harus ditambahkan."),
});

export const updateSkawSchema = z.object({
  hubunganPemohon: z.string().trim().min(2).max(80).optional(),
  tanggalPengajuan: dateStringSchema.optional(),
  nomorSurat: z
    .string()
    .trim()
    .max(100)
    .nullable()
    .optional()
    .transform((v) => (v === "" ? null : v)),
  catatan: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional()
    .transform((v) => (v === "" ? null : v)),
  ahliWaris: z.array(ahliWarisItemSchema).min(1).optional(),
});

export const createSkawTrackingSchema = z.object({
  tahap: z.enum(SKAW_STAGES),
  keterangan: z
    .string()
    .trim()
    .max(500)
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v : null)),
});
