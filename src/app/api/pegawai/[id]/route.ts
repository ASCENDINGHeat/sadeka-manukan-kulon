import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { apiError, handleApiError, ok } from "@/lib/api-response";
import { getStorageAdapter } from "@/lib/storage";
import { updatePegawaiSchema } from "@/lib/validators/pegawai";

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
    if (!id) return apiError(400, "INVALID_ID", "ID pegawai tidak valid.");

    const record = await prisma.pegawai.findUnique({
      where: { id },
      include: {
        diklat: {
          orderBy: { tanggalDiklat: "desc" },
          include: {
            dokumen: { orderBy: { uploadedAt: "desc" } },
          },
        },
        dokumen: { orderBy: { uploadedAt: "desc" } },
      },
    });

    if (!record) {
      return apiError(404, "NOT_FOUND", "Data pegawai tidak ditemukan.");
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
    if (!id) return apiError(400, "INVALID_ID", "ID pegawai tidak valid.");

    const existing = await prisma.pegawai.findUnique({ where: { id } });
    if (!existing) {
      return apiError(404, "NOT_FOUND", "Data pegawai tidak ditemukan.");
    }

    const body = await request.json();
    const parsed = updatePegawaiSchema.parse(body);

    if (parsed.nip && parsed.nip !== existing.nip) {
      const duplicate = await prisma.pegawai.findFirst({
        where: { nip: parsed.nip, NOT: { id } },
        select: { id: true },
      });
      if (duplicate) {
        return apiError(
          409,
          "DUPLICATE_NIP",
          "NIP sudah terdaftar pada pegawai lain.",
          { nip: ["NIP sudah digunakan."] }
        );
      }
    }

    const updated = await prisma.pegawai.update({
      where: { id },
      data: {
        ...(parsed.nip !== undefined ? { nip: parsed.nip } : {}),
        ...(parsed.nama !== undefined ? { nama: parsed.nama } : {}),
        ...(parsed.jabatan !== undefined ? { jabatan: parsed.jabatan } : {}),
        ...(parsed.penempatan !== undefined ? { penempatan: parsed.penempatan } : {}),
        ...(parsed.statusKepegawaian !== undefined
          ? { statusKepegawaian: parsed.statusKepegawaian }
          : {}),
        ...(parsed.statusAktif !== undefined ? { statusAktif: parsed.statusAktif } : {}),
        ...(parsed.emailDinas !== undefined ? { emailDinas: parsed.emailDinas } : {}),
        ...(parsed.emailPribadi !== undefined
          ? { emailPribadi: parsed.emailPribadi }
          : {}),
        ...(parsed.noTelepon !== undefined ? { noTelepon: parsed.noTelepon } : {}),
        ...(parsed.alamatDomisili !== undefined
          ? { alamatDomisili: parsed.alamatDomisili }
          : {}),
        ...(parsed.catatan !== undefined ? { catatan: parsed.catatan } : {}),
      },
      include: {
        diklat: {
          orderBy: { tanggalDiklat: "desc" },
          include: { dokumen: { orderBy: { uploadedAt: "desc" } } },
        },
        dokumen: { orderBy: { uploadedAt: "desc" } },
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
    if (!id) return apiError(400, "INVALID_ID", "ID pegawai tidak valid.");

    const existing = await prisma.pegawai.findUnique({
      where: { id },
      include: {
        dokumen: { select: { storageKey: true } },
        diklat: {
          include: { dokumen: { select: { storageKey: true } } },
        },
      },
    });

    if (!existing) {
      return apiError(404, "NOT_FOUND", "Data pegawai tidak ditemukan.");
    }

    const storageKeys = [
      ...existing.dokumen.map((d) => d.storageKey),
      ...existing.diklat.flatMap((dk) => dk.dokumen.map((d) => d.storageKey)),
    ];

    await prisma.pegawai.delete({ where: { id } });

    if (storageKeys.length > 0) {
      const storage = getStorageAdapter();
      await Promise.allSettled(storageKeys.map((key) => storage.delete(key)));
    }

    return ok({ deleted: true, id });
  } catch (error) {
    return handleApiError(error);
  }
}
