import { NextRequest } from "next/server";
import type { KategoriAgenda, Prisma, StatusAgenda } from "@prisma/client";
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
import { formatSequentialCode } from "@/lib/code-generator";
import { createAgendaSchema } from "@/lib/validators/agenda";

const VALID_KATEGORI = new Set<string>(["KELURAHAN", "PKK"]);
const VALID_STATUS = new Set<string>(["TERJADWAL", "SELESAI", "DIBATALKAN"]);

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return apiError(401, "UNAUTHORIZED", "Sesi tidak valid.");
    }

    const sp = request.nextUrl.searchParams;
    const { page, limit, skip } = parsePaginationParams(sp, 10);
    const q = sp.get("q")?.trim() || "";
    const kategori = sp.get("kategori")?.trim() || "";
    const status = sp.get("status")?.trim() || "";

    const where: Prisma.AgendaWhereInput = {
      ...(q
        ? {
            OR: [
              { kodeAgenda: { contains: q, mode: "insensitive" } },
              { namaKegiatan: { contains: q, mode: "insensitive" } },
              { lokasi: { contains: q, mode: "insensitive" } },
              { pic: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(VALID_KATEGORI.has(kategori)
        ? { kategori: kategori as KategoriAgenda }
        : {}),
      ...(VALID_STATUS.has(status) ? { status: status as StatusAgenda } : {}),
    };

    const [total, rows] = await Promise.all([
      prisma.agenda.count({ where }),
      prisma.agenda.findMany({
        where,
        orderBy: [{ tanggal: "desc" }, { jam: "asc" }],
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
    const parsed = createAgendaSchema.parse(body);

    const lastAgenda = await prisma.agenda.findFirst({
      where: { kodeAgenda: { startsWith: "AG-" } },
      orderBy: { kodeAgenda: "desc" },
      select: { kodeAgenda: true },
    });
    const kodeAgenda = formatSequentialCode("AG", lastAgenda?.kodeAgenda, 3);

    const record = await prisma.agenda.create({
      data: {
        kodeAgenda,
        namaKegiatan: parsed.namaKegiatan,
        kategori: parsed.kategori,
        tanggal: parseDateOnlyUtc(parsed.tanggal),
        jam: parsed.jam,
        lokasi: parsed.lokasi,
        pic: parsed.pic,
        peserta: parsed.peserta,
        status: parsed.status,
        catatan: parsed.catatan,
      },
    });

    return created(record);
  } catch (error) {
    return handleApiError(error);
  }
}
