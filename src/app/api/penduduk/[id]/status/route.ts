import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { apiError, handleApiError, ok } from "@/lib/api-response";
import { updatePendudukStatusSchema } from "@/lib/validators/penduduk";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const session = await getSession();
    if (!session) {
      return apiError(401, "UNAUTHORIZED", "Sesi tidak valid.");
    }

    const { id: rawId } = await context.params;
    const id = Number(rawId);
    if (!Number.isInteger(id) || id <= 0) {
      return apiError(400, "INVALID_ID", "ID penduduk tidak valid.");
    }

    const body = await request.json();
    const parsed = updatePendudukStatusSchema.parse(body);

    const existing = await prisma.penduduk.findUnique({
      where: { id },
      select: { id: true, statusPenduduk: true },
    });

    if (!existing) {
      return apiError(404, "NOT_FOUND", "Data penduduk tidak ditemukan.");
    }

    if (existing.statusPenduduk === parsed.statusBaru) {
      return apiError(
        400,
        "STATUS_UNCHANGED",
        "Status baru sama dengan status penduduk saat ini."
      );
    }

    const [updated, history] = await prisma.$transaction([
      prisma.penduduk.update({
        where: { id },
        data: { statusPenduduk: parsed.statusBaru },
        include: { rtRw: true },
      }),
      prisma.pendudukStatusHistory.create({
        data: {
          pendudukId: id,
          statusLama: existing.statusPenduduk,
          statusBaru: parsed.statusBaru,
          keterangan: parsed.keterangan,
          changedById: session.userId,
        },
        include: {
          changedBy: {
            select: { id: true, namaLengkap: true, username: true },
          },
        },
      }),
    ]);

    return ok({ penduduk: updated, history });
  } catch (error) {
    return handleApiError(error);
  }
}
