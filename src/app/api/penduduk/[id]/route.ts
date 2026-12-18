import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { apiError, handleApiError, ok } from "@/lib/api-response";
import { parseDateOnlyUtc } from "@/lib/agenda-reminder";
import { updatePendudukSchema } from "@/lib/validators/penduduk";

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
    if (!id) return apiError(400, "INVALID_ID", "ID penduduk tidak valid.");

    const record = await prisma.penduduk.findUnique({
      where: { id },
      include: {
        rtRw: true,
        statusHistory: {
          orderBy: { changedAt: "desc" },
          include: {
            changedBy: {
              select: { id: true, namaLengkap: true, username: true },
            },
          },
        },
        _count: {
          select: {
            kesejahteraan: true,
            skawPewaris: true,
            skawPemohon: true,
            ahliWarisList: true,
          },
        },
      },
    });

    if (!record) {
      return apiError(404, "NOT_FOUND", "Data penduduk tidak ditemukan.");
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
    if (!id) return apiError(400, "INVALID_ID", "ID penduduk tidak valid.");

    const body = await request.json();
    const parsed = updatePendudukSchema.parse(body);

    if (parsed.nik) {
      const existing = await prisma.penduduk.findFirst({
        where: { nik: parsed.nik, NOT: { id } },
        select: { id: true },
      });
      if (existing) {
        return apiError(
          409,
          "DUPLICATE_NIK",
          "NIK sudah terdaftar pada penduduk lain.",
          { nik: ["NIK sudah digunakan."] }
        );
      }
    }

    const updated = await prisma.penduduk.update({
      where: { id },
      data: {
        ...(parsed.nik !== undefined ? { nik: parsed.nik } : {}),
        ...(parsed.namaLengkap !== undefined
          ? { namaLengkap: parsed.namaLengkap }
          : {}),
        ...(parsed.tempatLahir !== undefined
          ? { tempatLahir: parsed.tempatLahir }
          : {}),
        ...(parsed.tanggalLahir !== undefined
          ? { tanggalLahir: parseDateOnlyUtc(parsed.tanggalLahir) }
          : {}),
        ...(parsed.jenisKelamin !== undefined
          ? { jenisKelamin: parsed.jenisKelamin }
          : {}),
        ...(parsed.alamat !== undefined ? { alamat: parsed.alamat } : {}),
        ...(parsed.rtRwId !== undefined ? { rtRwId: parsed.rtRwId } : {}),
        ...(parsed.statusPenduduk !== undefined
          ? { statusPenduduk: parsed.statusPenduduk }
          : {}),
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
    if (!id) return apiError(400, "INVALID_ID", "ID penduduk tidak valid.");

    const target = await prisma.penduduk.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            kesejahteraan: true,
            skawPewaris: true,
            skawPemohon: true,
            ahliWarisList: true,
          },
        },
      },
    });

    if (!target) {
      return apiError(404, "NOT_FOUND", "Data penduduk tidak ditemukan.");
    }

    const relCount =
      target._count.kesejahteraan +
      target._count.skawPewaris +
      target._count.skawPemohon +
      target._count.ahliWarisList;

    if (relCount > 0) {
      return apiError(
        409,
        "PENDUDUK_REFERENCED",
        "Data penduduk tidak dapat dihapus karena masih terhubung dengan data SKAW atau Kesejahteraan. Ubah status penduduk menjadi PINDAH atau MENINGGAL sebagai gantinya."
      );
    }

    await prisma.penduduk.delete({ where: { id } });
    return ok({ deleted: true, id });
  } catch (error) {
    return handleApiError(error);
  }
}
