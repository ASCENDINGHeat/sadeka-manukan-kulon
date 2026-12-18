import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { apiError, handleApiError, ok } from "@/lib/api-response";
import { getStorageAdapter } from "@/lib/storage";
import { parseDateOnlyUtc } from "@/lib/agenda-reminder";
import {
  buildGoogleMapsUrl,
  updateInfrastrukturSchema,
} from "@/lib/validators/infrastruktur";

type RouteContext = { params: Promise<{ id: string }> };

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function serializeInfrastruktur<
  T extends {
    latitude: Prisma.Decimal | null;
    longitude: Prisma.Decimal | null;
    panjangMeter: Prisma.Decimal | null;
    lebarMeter: Prisma.Decimal | null;
  },
>(row: T) {
  const latitude = row.latitude !== null ? Number(row.latitude) : null;
  const longitude = row.longitude !== null ? Number(row.longitude) : null;
  return {
    ...row,
    latitude,
    longitude,
    panjangMeter: row.panjangMeter !== null ? Number(row.panjangMeter) : null,
    lebarMeter: row.lebarMeter !== null ? Number(row.lebarMeter) : null,
    googleMapsUrl: buildGoogleMapsUrl(latitude, longitude),
  };
}

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const session = await getSession();
    if (!session) {
      return apiError(401, "UNAUTHORIZED", "Sesi tidak valid.");
    }

    const { id: rawId } = await context.params;
    const id = parseId(rawId);
    if (!id) return apiError(400, "INVALID_ID", "ID infrastruktur tidak valid.");

    const record = await prisma.infrastruktur.findUnique({
      where: { id },
      include: {
        rtRw: true,
        dokumen: { orderBy: { uploadedAt: "desc" } },
      },
    });

    if (!record) {
      return apiError(404, "NOT_FOUND", "Data infrastruktur tidak ditemukan.");
    }

    return ok(serializeInfrastruktur(record));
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
    if (!id) return apiError(400, "INVALID_ID", "ID infrastruktur tidak valid.");

    const existing = await prisma.infrastruktur.findUnique({ where: { id } });
    if (!existing) {
      return apiError(404, "NOT_FOUND", "Data infrastruktur tidak ditemukan.");
    }

    const body = await request.json();
    const parsed = updateInfrastrukturSchema.parse(body);

    if (parsed.rtRwId !== undefined) {
      const rtRw = await prisma.rtRw.findUnique({
        where: { id: parsed.rtRwId },
        select: { id: true },
      });
      if (!rtRw) {
        return apiError(400, "INVALID_RTRW", "RT/RW yang dipilih tidak valid.");
      }
    }

    const updated = await prisma.infrastruktur.update({
      where: { id },
      data: {
        ...(parsed.jenis !== undefined ? { jenis: parsed.jenis } : {}),
        ...(parsed.namaAset !== undefined ? { namaAset: parsed.namaAset } : {}),
        ...(parsed.alamat !== undefined ? { alamat: parsed.alamat } : {}),
        ...(parsed.rtRwId !== undefined ? { rtRwId: parsed.rtRwId } : {}),
        ...(parsed.latitude !== undefined ? { latitude: parsed.latitude } : {}),
        ...(parsed.longitude !== undefined ? { longitude: parsed.longitude } : {}),
        ...(parsed.kondisi !== undefined ? { kondisi: parsed.kondisi } : {}),
        ...(parsed.penanggungJawab !== undefined
          ? { penanggungJawab: parsed.penanggungJawab }
          : {}),
        ...(parsed.noTelpPic !== undefined ? { noTelpPic: parsed.noTelpPic } : {}),
        ...(parsed.panjangMeter !== undefined
          ? { panjangMeter: parsed.panjangMeter }
          : {}),
        ...(parsed.lebarMeter !== undefined ? { lebarMeter: parsed.lebarMeter } : {}),
        ...(parsed.tanggalPengadaan !== undefined
          ? {
              tanggalPengadaan: parsed.tanggalPengadaan
                ? parseDateOnlyUtc(parsed.tanggalPengadaan)
                : null,
            }
          : {}),
        ...(parsed.tanggalPemeriksaan !== undefined
          ? {
              tanggalPemeriksaan: parsed.tanggalPemeriksaan
                ? parseDateOnlyUtc(parsed.tanggalPemeriksaan)
                : null,
            }
          : {}),
        ...(parsed.catatan !== undefined ? { catatan: parsed.catatan } : {}),
      },
      include: {
        rtRw: true,
        dokumen: { orderBy: { uploadedAt: "desc" } },
      },
    });

    return ok(serializeInfrastruktur(updated));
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
    if (!id) return apiError(400, "INVALID_ID", "ID infrastruktur tidak valid.");

    const existing = await prisma.infrastruktur.findUnique({
      where: { id },
      include: { dokumen: { select: { storageKey: true } } },
    });

    if (!existing) {
      return apiError(404, "NOT_FOUND", "Data infrastruktur tidak ditemukan.");
    }

    await prisma.infrastruktur.delete({ where: { id } });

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
