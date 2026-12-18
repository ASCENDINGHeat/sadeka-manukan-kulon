import { NextRequest } from "next/server";
import type { Prisma, TahapSkaw } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import {
  apiError,
  created,
  handleApiError,
  paginated,
  parsePaginationParams,
} from "@/lib/api-response";
import { SKAW_STAGES } from "@/lib/skaw";
import { parseDateOnlyUtc } from "@/lib/agenda-reminder";
import { formatSequentialCode } from "@/lib/code-generator";
import { createSkawSchema } from "@/lib/validators/skaw";

const VALID_STAGES = new Set<string>(SKAW_STAGES);

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return apiError(401, "UNAUTHORIZED", "Sesi tidak valid.");
    }

    const sp = request.nextUrl.searchParams;
    const { page, limit, skip } = parsePaginationParams(sp, 10);
    const q = sp.get("q")?.trim() || "";
    const status = sp.get("status")?.trim() || "";

    const where: Prisma.SuratAhliWarisWhereInput = {
      ...(q
        ? {
            OR: [
              { nomorPengajuan: { contains: q, mode: "insensitive" } },
              { nomorSurat: { contains: q, mode: "insensitive" } },
              { pewaris: { namaLengkap: { contains: q, mode: "insensitive" } } },
              { pemohon: { namaLengkap: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {}),
      ...(VALID_STAGES.has(status) ? { statusTerkini: status as TahapSkaw } : {}),
    };

    const [total, rows] = await Promise.all([
      prisma.suratAhliWaris.count({ where }),
      prisma.suratAhliWaris.findMany({
        where,
        include: {
          pewaris: { select: { id: true, namaLengkap: true } },
          pemohon: { select: { id: true, namaLengkap: true } },
          _count: { select: { ahliWaris: true, dokumen: true } },
        },
        orderBy: [{ tanggalPengajuan: "desc" }, { id: "desc" }],
        skip,
        take: limit,
      }),
    ]);

    return paginated(rows, {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return apiError(401, "UNAUTHORIZED", "Sesi tidak valid.");
    }

    const body = await request.json();
    const parsed = createSkawSchema.parse(body);

    // Deduplicate ahliWaris by pendudukId
    const uniqueHeirsMap = new Map<number, { pendudukId: number; hubungan: string }>();
    for (const item of parsed.ahliWaris) {
      uniqueHeirsMap.set(item.pendudukId, item);
    }
    const uniqueHeirs = Array.from(uniqueHeirsMap.values());

    // NFR-04.3: Verify all referenced penduduk IDs exist
    const allPendudukIds = Array.from(
      new Set([
        parsed.pewarisId,
        parsed.pemohonId,
        ...uniqueHeirs.map((h) => h.pendudukId),
      ])
    );

    const foundCount = await prisma.penduduk.count({
      where: { id: { in: allPendudukIds } },
    });

    if (foundCount !== allPendudukIds.length) {
      return apiError(
        400,
        "PENDUDUK_NOT_FOUND",
        "Pewaris, pemohon, dan seluruh ahli waris harus berasal dari Data Penduduk yang terdaftar."
      );
    }

    const year = parsed.tanggalPengajuan.slice(0, 4);
    const prefix = `AW-${year}`;
    const lastRecord = await prisma.suratAhliWaris.findFirst({
      where: { nomorPengajuan: { startsWith: `${prefix}-` } },
      orderBy: { nomorPengajuan: "desc" },
      select: { nomorPengajuan: true },
    });
    const nomorPengajuan = formatSequentialCode(prefix, lastRecord?.nomorPengajuan, 3);

    const record = await prisma.suratAhliWaris.create({
      data: {
        nomorPengajuan,
        nomorSurat: parsed.nomorSurat,
        pewarisId: parsed.pewarisId,
        pemohonId: parsed.pemohonId,
        hubunganPemohon: parsed.hubunganPemohon,
        tanggalPengajuan: parseDateOnlyUtc(parsed.tanggalPengajuan),
        statusTerkini: "DITERIMA_PELAYANAN",
        catatan: parsed.catatan,
        ahliWaris: {
          create: uniqueHeirs.map((h) => ({
            pendudukId: h.pendudukId,
            hubungan: h.hubungan,
          })),
        },
        tracking: {
          create: {
            tahap: "DITERIMA_PELAYANAN",
            keterangan: "Berkas pengajuan SKAW diterima di loket pelayanan kelurahan.",
            updatedById: session.userId,
          },
        },
      },
      include: {
        pewaris: { select: { id: true, namaLengkap: true } },
        pemohon: { select: { id: true, namaLengkap: true } },
        ahliWaris: { include: { penduduk: { select: { id: true, namaLengkap: true } } } },
        tracking: true,
      },
    });

    return created(record);
  } catch (error) {
    return handleApiError(error);
  }
}
