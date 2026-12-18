import { z } from "zod";

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "Email atau username wajib diisi."),
  password: z
    .string()
    .min(1, "Kata sandi wajib diisi."),
  rememberMe: z.boolean().optional().default(false),
});

export const createUserSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username minimal 3 karakter.")
    .max(50, "Username maksimal 50 karakter.")
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Username hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung."
    )
    .transform((v) => v.toLowerCase()),
  email: z
    .string()
    .trim()
    .email("Format email tidak valid.")
    .transform((v) => v.toLowerCase()),
  namaLengkap: z
    .string()
    .trim()
    .min(2, "Nama lengkap wajib diisi.")
    .max(120, "Nama lengkap maksimal 120 karakter."),
  nip: z
    .string()
    .trim()
    .max(30, "NIP maksimal 30 karakter.")
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v : null)),
  noTelp: z
    .string()
    .trim()
    .max(25, "Nomor telepon maksimal 25 karakter.")
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v : null)),
  password: z
    .string()
    .min(8, "Kata sandi minimal 8 karakter.")
    .max(100, "Kata sandi maksimal 100 karakter."),
});

export const updateUserSchema = z.object({
  namaLengkap: z
    .string()
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter.")
    .max(120)
    .optional(),
  email: z
    .string()
    .trim()
    .email("Format email tidak valid.")
    .transform((v) => v.toLowerCase())
    .optional(),
  nip: z
    .string()
    .trim()
    .max(30)
    .nullable()
    .optional()
    .transform((v) => (v === "" ? null : v)),
  noTelp: z
    .string()
    .trim()
    .max(25)
    .nullable()
    .optional()
    .transform((v) => (v === "" ? null : v)),
  isActive: z.boolean().optional(),
  newPassword: z
    .string()
    .min(8, "Kata sandi baru minimal 8 karakter.")
    .max(100)
    .optional(),
});

export const registerSchema = z
  .object({
    namaLengkap: z
      .string()
      .trim()
      .min(2, "Nama lengkap wajib diisi.")
      .max(120, "Nama lengkap maksimal 120 karakter."),
    nip: z
      .string()
      .trim()
      .min(5, "NIP wajib diisi.")
      .max(30, "NIP maksimal 30 karakter."),
    email: z
      .string()
      .trim()
      .email("Format email kedinasan tidak valid.")
      .transform((v) => v.toLowerCase()),
    password: z
      .string()
      .min(8, "Kata sandi minimal 8 karakter.")
      .max(100, "Kata sandi maksimal 100 karakter."),
    confirmPassword: z.string().min(1, "Konfirmasi kata sandi wajib diisi."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi kata sandi tidak cocok.",
    path: ["confirmPassword"],
  });
