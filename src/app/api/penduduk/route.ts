import { NextRequest } from "next/server";
import type { JenisKelamin, Prisma, StatusPenduduk } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import {
  apiError,
  created,
  handleApiError,
  paginated,
  parsePaginationParams,
} from "@/lib/api-response";
import { maskNik } from "@/lib/masking";
import { parseDateOnlyUtc } from "@/lib/agenda-reminder";
import { createPendudukSchema } from "@/lib/validators/penduduk";

const VALID_STATUS: Set<string> = new Set([
  "TETAP",
  "SEMENTARA",
  "PINDAH",
  "MENINGGAL",
]);
const VALID_GENDER: Set<string> = new Set(["L", "P"]);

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
    const rtRwId = Number(sp.get("rtRwId") || "0");
    const rw = sp.get("rw")?.trim() || "";
    const jenisKelamin = sp.get("jenisKelamin")?.trim() || "";

    const where: Prisma.PendudukWhereInput = {
      ...(q
        ? {
            OR: [
              { nik: { contains: q, mode: "insensitive" } },
              { namaLengkap: { contains: q, mode: "insensitive" } },
              { alamat: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(VALID_STATUS.has(status)
        ? { statusPenduduk: status as StatusPenduduk }
        : {}),
      ...(VALID_GENDER.has(jenisKelamin)
        ? { jenisKelamin: jenisKelamin as JenisKelamin }
        : {}),
      ...(Number.isInteger(rtRwId) && rtRwId > 0 ? { rtRwId } : {}),
      ...(rw ? { rtRw: { rw: rw.padStart(3, "0") } } : {}),
    };

    const [total, rows] = await Promise.all([
      prisma.penduduk.count({ where }),
      prisma.penduduk.findMany({
        where,
        include: { rtRw: true },
        orderBy: [{ namaLengkap: "asc" }],
        skip,
        take: limit,
      }),
    ]);

    const maskedRows = rows.map((row) => ({
      ...row,
      nik: maskNik(row.nik),
    }));

    return paginated(maskedRows, {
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
    const parsed = createPendudukSchema.parse(body);

    const duplicate = await prisma.penduduk.findUnique({
      where: { nik: parsed.nik },
      select: { id: true },
    });

    if (duplicate) {
      return apiError(
        409,
        "DUPLICATE_NIK",
        "NIK sudah terdaftar pada Data Penduduk.",
        { nik: ["NIK sudah digunakan."] }
      );
    }

    const rtRw = await prisma.rtRw.findUnique({
      where: { id: parsed.rtRwId },
      select: { id: true },
    });

    if (!rtRw) {
      return apiError(400, "INVALID_RTRW", "Master RT/RW tidak ditemukan.");
    }

    const record = await prisma.penduduk.create({
      data: {
        nik: parsed.nik,
        namaLengkap: parsed.namaLengkap,
        tempatLahir: parsed.tempatLahir,
        tanggalLahir: parseDateOnlyUtc(parsed.tanggalLahir),
        jenisKelamin: parsed.jenisKelamin,
        alamat: parsed.alamat,
        rtRwId: parsed.rtRwId,
        statusPenduduk: parsed.statusPenduduk,
      },
      include: { rtRw: true },
    });

    return created(record);
  } catch (error) {
    return handleApiError(error);
  }
}
