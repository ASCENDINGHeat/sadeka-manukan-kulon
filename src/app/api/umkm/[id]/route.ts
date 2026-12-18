import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { apiError, handleApiError, ok } from "@/lib/api-response";
import { updateUmkmSchema } from "@/lib/validators/umkm";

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
    if (!id) return apiError(400, "INVALID_ID", "ID UMKM tidak valid.");

    const record = await prisma.umkm.findUnique({
      where: { id },
      include: { rtRw: true },
    });

    if (!record) {
      return apiError(404, "NOT_FOUND", "Data UMKM tidak ditemukan.");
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
    if (!id) return apiError(400, "INVALID_ID", "ID UMKM tidak valid.");

    const existing = await prisma.umkm.findUnique({ where: { id } });
    if (!existing) {
      return apiError(404, "NOT_FOUND", "Data UMKM tidak ditemukan.");
    }

    const body = await request.json();
    const parsed = updateUmkmSchema.parse(body);

    if (parsed.rtRwId !== undefined) {
      const rtRw = await prisma.rtRw.findUnique({
        where: { id: parsed.rtRwId },
        select: { id: true },
      });
      if (!rtRw) {
        return apiError(400, "INVALID_RTRW", "RT/RW yang dipilih tidak valid.");
      }
    }

    const updated = await prisma.umkm.update({
      where: { id },
      data: {
        ...(parsed.namaUsaha !== undefined ? { namaUsaha: parsed.namaUsaha } : {}),
        ...(parsed.pemilik !== undefined ? { pemilik: parsed.pemilik } : {}),
        ...(parsed.jenisUsaha !== undefined ? { jenisUsaha: parsed.jenisUsaha } : {}),
        ...(parsed.nib !== undefined ? { nib: parsed.nib } : {}),
        ...(parsed.noKontak !== undefined ? { noKontak: parsed.noKontak } : {}),
        ...(parsed.status !== undefined ? { status: parsed.status } : {}),
        ...(parsed.alamat !== undefined ? { alamat: parsed.alamat } : {}),
        ...(parsed.rtRwId !== undefined ? { rtRwId: parsed.rtRwId } : {}),
      },
      include: { rtRw: true },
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
    if (!id) return apiError(400, "INVALID_ID", "ID UMKM tidak valid.");

    const existing = await prisma.umkm.findUnique({ where: { id } });
    if (!existing) {
      return apiError(404, "NOT_FOUND", "Data UMKM tidak ditemukan.");
    }

    await prisma.umkm.delete({ where: { id } });
    return ok({ deleted: true, id });
  } catch (error) {
    return handleApiError(error);
  }
}
