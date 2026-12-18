import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { apiError, handleApiError, ok } from "@/lib/api-response";
import { getStorageAdapter } from "@/lib/storage";

type RouteContext = { params: Promise<{ id: string; diklatId: string }> };

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const session = await getSession();
    if (!session) {
      return apiError(401, "UNAUTHORIZED", "Sesi tidak valid.");
    }

    const { id: rawId, diklatId: rawDiklatId } = await context.params;
    const pegawaiId = parseId(rawId);
    const diklatId = parseId(rawDiklatId);
    if (!pegawaiId || !diklatId) {
      return apiError(400, "INVALID_ID", "ID pegawai atau diklat tidak valid.");
    }

    const existing = await prisma.diklat.findFirst({
      where: { id: diklatId, pegawaiId },
      include: { dokumen: { select: { storageKey: true } } },
    });

    if (!existing) {
      return apiError(404, "NOT_FOUND", "Data riwayat diklat tidak ditemukan.");
    }

    await prisma.diklat.delete({ where: { id: diklatId } });

    if (existing.dokumen.length > 0) {
      const storage = getStorageAdapter();
      await Promise.allSettled(
        existing.dokumen.map((d) => storage.delete(d.storageKey))
      );
    }

    return ok({ deleted: true, id: diklatId });
  } catch (error) {
    return handleApiError(error);
  }
}
