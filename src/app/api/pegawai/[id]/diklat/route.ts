import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { apiError, created, handleApiError } from "@/lib/api-response";
import { parseDateOnlyUtc } from "@/lib/agenda-reminder";
import { createDiklatSchema } from "@/lib/validators/pegawai";

type RouteContext = { params: Promise<{ id: string }> };

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const session = await getSession();
    if (!session) {
      return apiError(401, "UNAUTHORIZED", "Sesi tidak valid.");
    }

    const { id: rawId } = await context.params;
    const pegawaiId = parseId(rawId);
    if (!pegawaiId) return apiError(400, "INVALID_ID", "ID pegawai tidak valid.");

    const pegawai = await prisma.pegawai.findUnique({
      where: { id: pegawaiId },
      select: { id: true },
    });
    if (!pegawai) {
      return apiError(404, "NOT_FOUND", "Data pegawai tidak ditemukan.");
    }

    const body = await request.json();
    const parsed = createDiklatSchema.parse(body);

    const record = await prisma.diklat.create({
      data: {
        pegawaiId,
        namaDiklat: parsed.namaDiklat,
        tanggalDiklat: parseDateOnlyUtc(parsed.tanggalDiklat),
        penyelenggara: parsed.penyelenggara,
        keterangan: parsed.keterangan,
      },
      include: { dokumen: true },
    });

    return created(record);
  } catch (error) {
    return handleApiError(error);
  }
}
