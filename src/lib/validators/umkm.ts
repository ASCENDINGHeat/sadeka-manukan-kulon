import { z } from "zod";

const optionalText = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null));

export const statusUmkmEnum = z.enum(["AKTIF", "NONAKTIF"]);

export const createUmkmSchema = z.object({
  namaUsaha: z.string().trim().min(2, "Nama usaha wajib diisi.").max(150),
  pemilik: z.string().trim().min(2, "Nama pemilik wajib diisi.").max(150),
  jenisUsaha: z.string().trim().min(2, "Jenis usaha wajib diisi.").max(100),
  nib: optionalText,
  noKontak: optionalText,
  status: statusUmkmEnum.default("AKTIF"),
  alamat: z.string().trim().min(3, "Alamat usaha wajib diisi.").max(250),
  rtRwId: z.coerce.number().int().positive("RT/RW wajib dipilih."),
});

export const updateUmkmSchema = createUmkmSchema.partial();

export type CreateUmkmInput = z.infer<typeof createUmkmSchema>;
export type UpdateUmkmInput = z.infer<typeof updateUmkmSchema>;
