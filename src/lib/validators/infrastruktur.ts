import { z } from "zod";

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

const optionalText = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null));

const optionalDate = z
  .union([
    z.string().trim().regex(dateRegex, "Format tanggal harus YYYY-MM-DD."),
    z.literal(""),
  ])
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null));

const optionalNumber = (min: number, max: number, label: string) =>
  z.preprocess(
    (val) => {
      if (val === "" || val === null || val === undefined) return null;
      const num = Number(val);
      return Number.isNaN(num) ? val : num;
    },
    z
      .number()
      .min(min, `${label} minimal ${min}.`)
      .max(max, `${label} maksimal ${max}.`)
      .nullable()
      .optional()
  );

export const jenisInfrastrukturEnum = z.enum(["SALURAN", "PJU", "CCTV"]);
export const kondisiInfrastrukturEnum = z.enum([
  "BAIK",
  "PEMELIHARAAN",
  "PERLU_PERBAIKAN",
]);

const baseInfrastrukturObject = z.object({
  jenis: jenisInfrastrukturEnum,
  namaAset: z.string().trim().min(2, "Nama aset wajib diisi.").max(180),
  alamat: z.string().trim().min(3, "Alamat lokasi wajib diisi.").max(250),
  rtRwId: z.coerce.number().int().positive("RT/RW wajib dipilih."),
  latitude: optionalNumber(-90, 90, "Latitude"),
  longitude: optionalNumber(-180, 180, "Longitude"),
  kondisi: kondisiInfrastrukturEnum.default("BAIK"),
  penanggungJawab: optionalText,
  noTelpPic: optionalText,
  panjangMeter: optionalNumber(0, 100000, "Panjang (meter)"),
  lebarMeter: optionalNumber(0, 1000, "Lebar (meter)"),
  tanggalPengadaan: optionalDate,
  tanggalPemeriksaan: optionalDate,
  catatan: optionalText,
});

export const createInfrastrukturSchema = baseInfrastrukturObject.refine(
  (data) => {
    const hasLat = data.latitude !== null && data.latitude !== undefined;
    const hasLng = data.longitude !== null && data.longitude !== undefined;
    return hasLat === hasLng;
  },
  {
    message: "Latitude dan longitude harus diisi berpasangan.",
    path: ["latitude"],
  }
);

export const updateInfrastrukturSchema = baseInfrastrukturObject
  .partial()
  .refine(
    (data) => {
      const latPresent = "latitude" in data && data.latitude !== undefined;
      const lngPresent = "longitude" in data && data.longitude !== undefined;
      if (!latPresent && !lngPresent) return true;
      const hasLat = data.latitude !== null && data.latitude !== undefined;
      const hasLng = data.longitude !== null && data.longitude !== undefined;
      return hasLat === hasLng;
    },
    {
      message: "Latitude dan longitude harus diisi atau dikosongkan berpasangan.",
      path: ["latitude"],
    }
  );

export function buildGoogleMapsUrl(
  latitude: number | string | null | undefined,
  longitude: number | string | null | undefined
): string | null {
  if (latitude === null || latitude === undefined || longitude === null || longitude === undefined) {
    return null;
  }
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return `https://www.google.com/maps?q=${lat},${lng}`;
}

export type CreateInfrastrukturInput = z.infer<typeof createInfrastrukturSchema>;
export type UpdateInfrastrukturInput = z.infer<typeof updateInfrastrukturSchema>;
