import { z } from "zod";

export const createRtRwSchema = z.object({
  rt: z
    .string()
    .trim()
    .regex(/^\d{1,3}$/, "RT harus berupa 1-3 digit angka.")
    .transform((v) => v.padStart(3, "0")),
  rw: z
    .string()
    .trim()
    .regex(/^\d{1,3}$/, "RW harus berupa 1-3 digit angka.")
    .transform((v) => v.padStart(3, "0")),
});
