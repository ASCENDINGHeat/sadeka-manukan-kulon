import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { apiError, handleApiError, ok } from "@/lib/api-response";
import { getStorageAdapter } from "@/lib/storage";
import { parseDateOnlyUtc } from "@/lib/agenda-reminder";
import { updateSkawSchema } from "@/lib/validators/skaw";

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
    if (!id) return apiError(400, "INVALID_ID", "ID SKAW tidak valid.");

    const record = await prisma.suratAhliWaris.findUnique({
      where: { id },
      include: {
        pewaris: { include: { rtRw: true } },
        pemohon: { include: { rtRw: true } },
        ahliWaris: {
          include: { penduduk: { include: { rtRw: true } } },
          orderBy: { id: "asc" },
        },
        tracking: {
          orderBy: { waktu: "asc" },
          include: {
            updatedBy: {
              select: { id: true, namaLengkap: true, username: true },
            },
          },
        },
        dokumen: { orderBy: { uploadedAt: "desc" } },
      },
    });

    if (!record) {
      return apiError(404, "NOT_FOUND", "Data SKAW tidak ditemukan.");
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
    if (!id) return apiError(400, "INVALID_ID", "ID SKAW tidak valid.");

    const body = await request.json();
    const parsed = updateSkawSchema.parse(body);

    if (parsed.ahliWaris) {
      const ids = Array.from(new Set(parsed.ahliWaris.map((h) => h.pendudukId)));
      const foundCount = await prisma.penduduk.count({
        where: { id: { in: ids } },
      });
      if (foundCount !== ids.length) {
        return apiError(
          400,
          "PENDUDUK_NOT_FOUND",
          "Seluruh ahli waris harus terdaftar di Data Penduduk."
        );
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (parsed.ahliWaris) {
        await tx.ahliWaris.deleteMany({ where: { skawId: id } });
        const uniqueMap = new Map(
          parsed.ahliWaris.map((h) => [h.pendudukId, h])
        );
        await tx.ahliWaris.createMany({
          data: Array.from(uniqueMap.values()).map((h) => ({
            skawId: id,
            pendudukId: h.pendudukId,
            hubungan: h.hubungan,
          })),
        });
      }

      return tx.suratAhliWaris.update({
        where: { id },
        data: {
          ...(parsed.hubunganPemohon !== undefined
            ? { hubunganPemohon: parsed.hubunganPemohon }
            : {}),
          ...(parsed.tanggalPengajuan !== undefined
            ? { tanggalPengajuan: parseDateOnlyUtc(parsed.tanggalPengajuan) }
            : {}),
          ...(parsed.nomorSurat !== undefined
            ? { nomorSurat: parsed.nomorSurat }
            : {}),
          ...(parsed.catatan !== undefined ? { catatan: parsed.catatan } : {}),
        },
        include: {
          pewaris: { select: { id: true, namaLengkap: true } },
          pemohon: { select: { id: true, namaLengkap: true } },
          ahliWaris: {
            include: { penduduk: { select: { id: true, namaLengkap: true } } },
          },
        },
      });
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
    if (!id) return apiError(400, "INVALID_ID", "ID SKAW tidak valid.");

    const existing = await prisma.suratAhliWaris.findUnique({
      where: { id },
      include: { dokumen: { select: { storageKey: true } } },
    });

    if (!existing) {
      return apiError(404, "NOT_FOUND", "Data SKAW tidak ditemukan.");
    }

    await prisma.suratAhliWaris.delete({ where: { id } });

    if (existing.dokumen.length > 0) {
      const storage = getStorageAdapter();
      await Promise.allSettled(
        existing.dokumen.map((d) => storage.delete(d.storageKey))
      );
    }

    return ok({ deleted: true, id });
  } catch (error) {
    return handleApiError(error);
  }
}
