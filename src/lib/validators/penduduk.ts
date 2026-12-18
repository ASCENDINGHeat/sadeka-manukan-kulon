import { z } from "zod";

const dateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD.");

export const createPendudukSchema = z.object({
  nik: z
    .string()
    .trim()
    .regex(/^\d{16}$/, "NIK harus terdiri dari tepat 16 digit angka."),
  namaLengkap: z
    .string()
    .trim()
    .min(2, "Nama lengkap wajib diisi.")
    .max(150, "Nama lengkap maksimal 150 karakter."),
  tempatLahir: z
    .string()
    .trim()
    .min(2, "Tempat lahir wajib diisi.")
    .max(100),
  tanggalLahir: dateStringSchema,
  jenisKelamin: z.enum(["L", "P"], {
    errorMap: () => ({ message: "Jenis kelamin harus L atau P." }),
  }),
  alamat: z
    .string()
    .trim()
    .min(3, "Alamat wajib diisi.")
    .max(300),
  rtRwId: z.coerce.number().int().positive("RT/RW wajib dipilih."),
  statusPenduduk: z
    .enum(["TETAP", "SEMENTARA", "PINDAH", "MENINGGAL"])
    .optional()
    .default("TETAP"),
});

export const updatePendudukSchema = createPendudukSchema.partial();

export const updatePendudukStatusSchema = z.object({
  statusBaru: z.enum(["TETAP", "SEMENTARA", "PINDAH", "MENINGGAL"]),
  keterangan: z
    .string()
    .trim()
    .max(300)
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v : null)),
});
