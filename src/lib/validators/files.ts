import { z } from "zod";
import { FILE_MODULE_TYPES } from "@/lib/storage/types";

export const uploadFileMetaSchema = z.object({
  moduleType: z.enum(FILE_MODULE_TYPES),
  entityId: z.coerce.number().int().positive("entityId harus berupa angka positif."),
  jenisDokumen: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export const patchDocumentSchema = z.object({
  statusKelengkapan: z.enum(["DITERIMA", "DIPERIKSA"]).optional(),
  jenisDokumen: z.string().trim().max(80).nullable().optional(),
});
