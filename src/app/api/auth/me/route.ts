import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { apiError, handleApiError, ok } from "@/lib/api-response";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return apiError(401, "UNAUTHORIZED", "Belum masuk.");
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        username: true,
        email: true,
        namaLengkap: true,
        nip: true,
        noTelp: true,
        isActive: true,
        createdAt: true,
      },
    });

    if (!user || !user.isActive) {
      return apiError(401, "UNAUTHORIZED", "Akun tidak ditemukan atau nonaktif.");
    }

    return ok(user);
  } catch (error) {
    return handleApiError(error);
  }
}
