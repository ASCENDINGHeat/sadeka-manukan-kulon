import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { apiError, handleApiError, ok } from "@/lib/api-response";
import { parseDateOnlyUtc } from "@/lib/agenda-reminder";
import { updateKesejahteraanSchema } from "@/lib/validators/kesejahteraan";

type RouteContext = { params: Promise<{ id: string }> };

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const session = await getSession();
    if (!session) {
      return apiError(401, "UNAUTHORIZED", "Sesi tidak valid.");
    }

    const { id: rawId } = await context.params;
    const id = parseId(rawId);
    if (!id) return apiError(400, "INVALID_ID", "ID data kesejahteraan tidak valid.");

    const record = await prisma.kesejahteraan.findUnique({
      where: { id },
      include: {
        penduduk: {
          include: { rtRw: true },
        },
      },
    });

    if (!record) {
      return apiError(404, "NOT_FOUND", "Data kesejahteraan tidak ditemukan.");
    }

    return ok(record);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const session = await getSession();
    if (!session) {
      return apiError(401, "UNAUTHORIZED", "Sesi tidak valid.");
    }

    const { id: rawId } = await context.params;
    const id = parseId(rawId);
    if (!id) return apiError(400, "INVALID_ID", "ID data kesejahteraan tidak valid.");

    const existing = await prisma.kesejahteraan.findUnique({ where: { id } });
    if (!existing) {
      return apiError(404, "NOT_FOUND", "Data kesejahteraan tidak ditemukan.");
    }

    const body = await request.json();
    const parsed = updateKesejahteraanSchema.parse(body);

    if (parsed.pendudukId !== undefined && parsed.pendudukId !== existing.pendudukId) {
      const penduduk = await prisma.penduduk.findUnique({
        where: { id: parsed.pendudukId },
        select: { id: true },
      });
      if (!penduduk) {
        return apiError(
          400,
          "PENDUDUK_NOT_FOUND",
          "Penduduk yang dipilih tidak ditemukan pada Data Penduduk."
        );
      }
    }

    const updated = await prisma.kesejahteraan.update({
      where: { id },
      data: {
        ...(parsed.pendudukId !== undefined ? { pendudukId: parsed.pendudukId } : {}),
        ...(parsed.kategori !== undefined ? { kategori: parsed.kategori } : {}),
        ...(parsed.status !== undefined ? { status: parsed.status } : {}),
        ...(parsed.tanggalPendataan !== undefined
          ? { tanggalPendataan: parseDateOnlyUtc(parsed.tanggalPendataan) }
          : {}),
        ...(parsed.usiaBulan !== undefined ? { usiaBulan: parsed.usiaBulan } : {}),
        ...(parsed.usiaKehamilanMinggu !== undefined
          ? { usiaKehamilanMinggu: parsed.usiaKehamilanMinggu }
          : {}),
        ...(parsed.jenjangTerakhir !== undefined
          ? { jenjangTerakhir: parsed.jenjangTerakhir }
          : {}),
        ...(parsed.catatan !== undefined ? { catatan: parsed.catatan } : {}),
      },
      include: {
        penduduk: {
          include: { rtRw: true },
        },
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
    const id = parseId(rawId);
    if (!id) return apiError(400, "INVALID_ID", "ID data kesejahteraan tidak valid.");

    const existing = await prisma.kesejahteraan.findUnique({ where: { id } });
    if (!existing) {
      return apiError(404, "NOT_FOUND", "Data kesejahteraan tidak ditemukan.");
    }

    await prisma.kesejahteraan.delete({ where: { id } });
    return ok({ deleted: true, id });
  } catch (error) {
    return handleApiError(error);
  }
}
