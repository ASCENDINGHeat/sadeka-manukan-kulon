import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { apiError, handleApiError, ok } from "@/lib/api-response";
import { getStorageAdapter } from "@/lib/storage";
import { parseDateOnlyUtc } from "@/lib/agenda-reminder";
import { updateSuratSchema } from "@/lib/validators/surat";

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
    if (!id) return apiError(400, "INVALID_ID", "ID surat tidak valid.");

    const record = await prisma.surat.findUnique({
      where: { id },
      include: {
        dokumen: { orderBy: { uploadedAt: "desc" } },
      },
    });

    if (!record) {
      return apiError(404, "NOT_FOUND", "Data surat tidak ditemukan.");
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
    if (!id) return apiError(400, "INVALID_ID", "ID surat tidak valid.");

    const existing = await prisma.surat.findUnique({ where: { id } });
    if (!existing) {
      return apiError(404, "NOT_FOUND", "Data surat tidak ditemukan.");
    }

    const body = await request.json();
    const parsed = updateSuratSchema.parse(body);

    const nextJenis = parsed.jenis ?? existing.jenis;
    const nextNomor = parsed.nomorSurat ?? existing.nomorSurat;

    if (nextJenis !== existing.jenis || nextNomor !== existing.nomorSurat) {
      const duplicate = await prisma.surat.findFirst({
        where: {
          jenis: nextJenis,
          nomorSurat: nextNomor,
          NOT: { id },
        },
        select: { id: true },
      });

      if (duplicate) {
        return apiError(
          409,
          "DUPLICATE_NOMOR_SURAT",
          "Nomor surat sudah terdaftar pada kategori ini.",
          { nomorSurat: ["Nomor surat sudah digunakan."] }
        );
      }
    }

    const updated = await prisma.surat.update({
      where: { id },
      data: {
        ...(parsed.jenis !== undefined ? { jenis: parsed.jenis } : {}),
        ...(parsed.kategoriAsal !== undefined
          ? { kategoriAsal: parsed.kategoriAsal }
          : {}),
        ...(parsed.nomorSurat !== undefined
          ? { nomorSurat: parsed.nomorSurat }
          : {}),
        ...(parsed.tanggalSurat !== undefined
          ? { tanggalSurat: parseDateOnlyUtc(parsed.tanggalSurat) }
          : {}),
        ...(parsed.pengirimAtauTujuan !== undefined
          ? { pengirimAtauTujuan: parsed.pengirimAtauTujuan }
          : {}),
        ...(parsed.perihal !== undefined ? { perihal: parsed.perihal } : {}),
        ...(parsed.status !== undefined ? { status: parsed.status } : {}),
        ...(parsed.keterangan !== undefined
          ? { keterangan: parsed.keterangan }
          : {}),
      },
      include: { dokumen: { orderBy: { uploadedAt: "desc" } } },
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
    if (!id) return apiError(400, "INVALID_ID", "ID surat tidak valid.");

    const existing = await prisma.surat.findUnique({
      where: { id },
      include: { dokumen: { select: { storageKey: true } } },
    });

    if (!existing) {
      return apiError(404, "NOT_FOUND", "Data surat tidak ditemukan.");
    }

    await prisma.surat.delete({ where: { id } });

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
