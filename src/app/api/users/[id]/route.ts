import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, hashPassword } from "@/lib/auth";
import { apiError, handleApiError, ok } from "@/lib/api-response";
import { updateUserSchema } from "@/lib/validators/auth";

type RouteContext = { params: Promise<{ id: string }> };

function parseUserId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const session = await getSession();
    if (!session) {
      return apiError(401, "UNAUTHORIZED", "Sesi tidak valid.");
    }

    const { id: rawId } = await context.params;
    const targetId = parseUserId(rawId);
    if (!targetId) {
      return apiError(400, "INVALID_ID", "ID akun tidak valid.");
    }

    const body = await request.json();
    const parsed = updateUserSchema.parse(body);

    if (targetId === session.userId && parsed.isActive === false) {
      return apiError(
        409,
        "CANNOT_DEACTIVATE_SELF",
        "Anda tidak dapat menonaktifkan akun yang sedang Anda gunakan."
      );
    }

    const data: {
      namaLengkap?: string;
      email?: string;
      nip?: string | null;
      noTelp?: string | null;
      isActive?: boolean;
      passwordHash?: string;
    } = {};

    if (parsed.namaLengkap !== undefined) data.namaLengkap = parsed.namaLengkap;
    if (parsed.email !== undefined) data.email = parsed.email;
    if (parsed.nip !== undefined) data.nip = parsed.nip;
    if (parsed.noTelp !== undefined) data.noTelp = parsed.noTelp;
    if (parsed.isActive !== undefined) data.isActive = parsed.isActive;
    if (parsed.newPassword) {
      data.passwordHash = await hashPassword(parsed.newPassword);
    }

    const updated = await prisma.user.update({
      where: { id: targetId },
      data,
      select: {
        id: true,
        username: true,
        email: true,
        namaLengkap: true,
        nip: true,
        noTelp: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const session = await getSession();
    if (!session) {
      return apiError(401, "UNAUTHORIZED", "Sesi tidak valid.");
    }

    const { id: rawId } = await context.params;
    const targetId = parseUserId(rawId);
    if (!targetId) {
      return apiError(400, "INVALID_ID", "ID akun tidak valid.");
    }

    if (targetId === session.userId) {
      return apiError(
        409,
        "CANNOT_DELETE_SELF",
        "Anda tidak dapat menghapus akun yang sedang Anda gunakan."
      );
    }

    await prisma.user.delete({ where: { id: targetId } });
    return ok({ deleted: true, id: targetId });
  } catch (error) {
    return handleApiError(error);
  }
}
