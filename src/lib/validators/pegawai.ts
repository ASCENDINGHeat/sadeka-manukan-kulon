import { z } from "zod";

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

const optionalText = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null));

const optionalEmail = z
  .union([z.string().trim().email("Format email tidak valid."), z.literal("")])
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v.toLowerCase() : null));

export const statusKepegawaianEnum = z.enum(["ASN", "PPPK"]);
export const statusAktifPegawaiEnum = z.enum(["AKTIF", "CUTI", "NONAKTIF"]);

export const createPegawaiSchema = z.object({
  nip: z
    .string()
    .trim()
    .min(8, "NIP minimal 8 karakter.")
    .max(30, "NIP maksimal 30 karakter.")
    .regex(/^[0-9\s-]+$/, "NIP hanya boleh berisi angka, spasi, atau tanda hubung."),
  nama: z.string().trim().min(2, "Nama pegawai wajib diisi.").max(150),
  jabatan: z.string().trim().min(2, "Jabatan wajib diisi.").max(120),
  penempatan: optionalText,
  statusKepegawaian: statusKepegawaianEnum,
  statusAktif: statusAktifPegawaiEnum.default("AKTIF"),
  emailDinas: optionalEmail,
  emailPribadi: optionalEmail,
  noTelepon: optionalText,
  alamatDomisili: optionalText,
  catatan: optionalText,
});

export const updatePegawaiSchema = createPegawaiSchema.partial();

export const createDiklatSchema = z.object({
  namaDiklat: z.string().trim().min(2, "Nama diklat wajib diisi.").max(200),
  tanggalDiklat: z
    .string()
    .trim()
    .regex(dateRegex, "Format tanggal diklat harus YYYY-MM-DD."),
  penyelenggara: optionalText,
  keterangan: optionalText,
});

export type CreatePegawaiInput = z.infer<typeof createPegawaiSchema>;
export type UpdatePegawaiInput = z.infer<typeof updatePegawaiSchema>;
export type CreateDiklatInput = z.infer<typeof createDiklatSchema>;
