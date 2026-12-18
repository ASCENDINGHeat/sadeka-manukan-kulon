import { z } from "zod";

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

const optionalText = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null));

const optionalInt = (min: number, max: number, label: string) =>
  z.preprocess(
    (val) => {
      if (val === "" || val === null || val === undefined) return null;
      const num = Number(val);
      return Number.isNaN(num) ? val : num;
    },
    z
      .number()
      .int(`${label} harus berupa bilangan bulat.`)
      .min(min, `${label} minimal ${min}.`)
      .max(max, `${label} maksimal ${max}.`)
      .nullable()
      .optional()
  );

export const kategoriKesejahteraanEnum = z.enum([
  "STUNTING",
  "IBU_HAMIL",
  "RUTILAHU",
  "PUTUS_SEKOLAH",
]);

export const statusKesejahteraanEnum = z.enum([
  "BELUM_DITANGANI",
  "PEMANTAUAN",
  "TINDAK_LANJUT",
  "DIAJUKAN",
  "VERIFIKASI",
  "PENDAMPINGAN",
  "SELESAI",
]);

export const createKesejahteraanSchema = z.object({
  pendudukId: z.coerce
    .number()
    .int()
    .positive("Penduduk wajib dipilih dari Data Penduduk."),
  kategori: kategoriKesejahteraanEnum,
  status: statusKesejahteraanEnum.default("PEMANTAUAN"),
  tanggalPendataan: z
    .string()
    .trim()
    .regex(dateRegex, "Format tanggal pendataan harus YYYY-MM-DD."),
  usiaBulan: optionalInt(0, 120, "Usia (bulan)"),
  usiaKehamilanMinggu: optionalInt(1, 45, "Usia kehamilan (minggu)"),
  jenjangTerakhir: optionalText,
  catatan: optionalText,
});

export const updateKesejahteraanSchema = createKesejahteraanSchema.partial();

export type CreateKesejahteraanInput = z.infer<typeof createKesejahteraanSchema>;
export type UpdateKesejahteraanInput = z.infer<typeof updateKesejahteraanSchema>;
