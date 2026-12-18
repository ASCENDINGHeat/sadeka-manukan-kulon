import { NextRequest } from "next/server";
import type {
  JenisSurat,
  KategoriAsalSurat,
  Prisma,
  StatusSurat,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import {
  apiError,
  created,
  handleApiError,
  paginated,
  parsePaginationParams,
} from "@/lib/api-response";
import { parseDateOnlyUtc } from "@/lib/agenda-reminder";
import { createSuratSchema } from "@/lib/validators/surat";

const VALID_JENIS = new Set<string>(["MASUK", "KELUAR"]);
const VALID_ASAL = new Set<string>([
  "INTERNAL_PEMKOT",
  "LUAR_PEMKOT",
  "SURAT_KELUAR",
]);
const VALID_STATUS = new Set<string>([
  "DITERIMA",
  "DIPROSES",
  "DRAF",
  "TERKIRIM",
  "DIARSIPKAN",
]);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return apiError(401, "UNAUTHORIZED", "Sesi tidak valid.");
    }

    const sp = request.nextUrl.searchParams;
    const { page, limit, skip } = parsePaginationParams(sp, 10);
    const q = sp.get("q")?.trim() || "";
    const jenis = sp.get("jenis")?.trim() || "";
    const kategoriAsal = sp.get("kategoriAsal")?.trim() || "";
    const status = sp.get("status")?.trim() || "";
    const dateFrom = sp.get("dateFrom")?.trim() || "";
    const dateTo = sp.get("dateTo")?.trim() || "";

    const tanggalFilter: Prisma.DateTimeFilter = {};
    if (DATE_RE.test(dateFrom)) tanggalFilter.gte = parseDateOnlyUtc(dateFrom);
    if (DATE_RE.test(dateTo)) tanggalFilter.lte = parseDateOnlyUtc(dateTo);

    const where: Prisma.SuratWhereInput = {
      ...(q
        ? {
            OR: [
              { nomorSurat: { contains: q, mode: "insensitive" } },
              { pengirimAtauTujuan: { contains: q, mode: "insensitive" } },
              { perihal: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(VALID_JENIS.has(jenis) ? { jenis: jenis as JenisSurat } : {}),
      ...(VALID_ASAL.has(kategoriAsal)
        ? { kategoriAsal: kategoriAsal as KategoriAsalSurat }
        : {}),
      ...(VALID_STATUS.has(status) ? { status: status as StatusSurat } : {}),
      ...(Object.keys(tanggalFilter).length > 0
        ? { tanggalSurat: tanggalFilter }
        : {}),
    };

    const [total, rows] = await Promise.all([
      prisma.surat.count({ where }),
      prisma.surat.findMany({
        where,
        include: {
          _count: { select: { dokumen: true } },
        },
        orderBy: [{ tanggalSurat: "desc" }, { id: "desc" }],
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
    const parsed = createSuratSchema.parse(body);

    const duplicate = await prisma.surat.findUnique({
      where: {
        jenis_nomorSurat: {
          jenis: parsed.jenis,
          nomorSurat: parsed.nomorSurat,
        },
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

    const record = await prisma.surat.create({
      data: {
        jenis: parsed.jenis,
        kategoriAsal: parsed.kategoriAsal,
        nomorSurat: parsed.nomorSurat,
        tanggalSurat: parseDateOnlyUtc(parsed.tanggalSurat),
        pengirimAtauTujuan: parsed.pengirimAtauTujuan,
        perihal: parsed.perihal,
        status: parsed.status,
        keterangan: parsed.keterangan,
      },
    });

    return created(record);
  } catch (error) {
    return handleApiError(error);
  }
}
