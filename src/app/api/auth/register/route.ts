import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { apiError, created, handleApiError } from "@/lib/api-response";
import { registerSchema } from "@/lib/validators/auth";

function buildBaseUsername(email: string): string {
  const localPart = email.split("@")[0] ?? "pegawai";
  const cleaned = localPart
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "")
    .slice(0, 40);
  return cleaned.length >= 3 ? cleaned : `pegawai.${cleaned || "user"}`;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = registerSchema.parse(body);

    const existingEmail = await prisma.user.findUnique({
      where: { email: parsed.email },
      select: { id: true },
    });

    if (existingEmail) {
      return apiError(
        409,
        "EMAIL_EXISTS",
        "Email kedinasan tersebut sudah terdaftar. Gunakan email lain atau hubungi admin kelurahan."
      );
    }

    const baseUsername = buildBaseUsername(parsed.email);
    let candidateUsername = baseUsername;
    let suffix = 1;
    while (
      await prisma.user.findUnique({
        where: { username: candidateUsername },
        select: { id: true },
      })
    ) {
      candidateUsername = `${baseUsername}${suffix}`;
      suffix += 1;
    }

    const passwordHash = await hashPassword(parsed.password);

    const user = await prisma.user.create({
      data: {
        username: candidateUsername,
        email: parsed.email,
        namaLengkap: parsed.namaLengkap,
        nip: parsed.nip,
        passwordHash,
        isActive: false,
      },
      select: {
        id: true,
        username: true,
        email: true,
        namaLengkap: true,
        nip: true,
        isActive: true,
      },
    });

    return created({
      ...user,
      message:
        "Pendaftaran berhasil diajukan. Akun Anda akan aktif setelah disetujui oleh admin kelurahan.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
