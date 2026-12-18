import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { apiError, handleApiError, ok } from "@/lib/api-response";
import { parseDateOnlyUtc } from "@/lib/agenda-reminder";
import { updateAgendaSchema } from "@/lib/validators/agenda";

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
    if (!id) return apiError(400, "INVALID_ID", "ID agenda tidak valid.");

    const record = await prisma.agenda.findUnique({ where: { id } });
    if (!record) {
      return apiError(404, "NOT_FOUND", "Data agenda tidak ditemukan.");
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
    if (!id) return apiError(400, "INVALID_ID", "ID agenda tidak valid.");

    const body = await request.json();
    const parsed = updateAgendaSchema.parse(body);

    const updated = await prisma.agenda.update({
      where: { id },
      data: {
        ...(parsed.namaKegiatan !== undefined
          ? { namaKegiatan: parsed.namaKegiatan }
          : {}),
        ...(parsed.kategori !== undefined ? { kategori: parsed.kategori } : {}),
        ...(parsed.tanggal !== undefined
          ? { tanggal: parseDateOnlyUtc(parsed.tanggal) }
          : {}),
        ...(parsed.jam !== undefined ? { jam: parsed.jam } : {}),
        ...(parsed.lokasi !== undefined ? { lokasi: parsed.lokasi } : {}),
        ...(parsed.pic !== undefined ? { pic: parsed.pic } : {}),
        ...(parsed.peserta !== undefined ? { peserta: parsed.peserta } : {}),
        ...(parsed.status !== undefined ? { status: parsed.status } : {}),
        ...(parsed.catatan !== undefined ? { catatan: parsed.catatan } : {}),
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
    if (!id) return apiError(400, "INVALID_ID", "ID agenda tidak valid.");

    await prisma.agenda.delete({ where: { id } });
    return ok({ deleted: true, id });
  } catch (error) {
    return handleApiError(error);
  }
}
