import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  buildSessionCookieOptions,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";
import { apiError, handleApiError, ok } from "@/lib/api-response";
import { loginSchema } from "@/lib/validators/auth";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = loginSchema.parse(body);
    const identifier = parsed.identifier.toLowerCase();

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: identifier }, { username: identifier }],
      },
    });

    if (!user) {
      return apiError(401, "INVALID_CREDENTIALS", "Email/username atau kata sandi salah.");
    }

    if (!user.isActive) {
      return apiError(
        403,
        "ACCOUNT_INACTIVE",
        "Akun Anda berstatus nonaktif. Hubungi rekan pegawai untuk mengaktifkan kembali."
      );
    }

    const valid = await verifyPassword(parsed.password, user.passwordHash);
    if (!valid) {
      return apiError(401, "INVALID_CREDENTIALS", "Email/username atau kata sandi salah.");
    }

    const token = await signSessionToken(
      {
        userId: user.id,
        username: user.username,
        email: user.email,
        namaLengkap: user.namaLengkap,
      },
      parsed.rememberMe
    );

    const response = ok({
      id: user.id,
      username: user.username,
      email: user.email,
      namaLengkap: user.namaLengkap,
      nip: user.nip,
    });

    response.cookies.set({
      ...buildSessionCookieOptions(parsed.rememberMe),
      value: token,
    });

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
