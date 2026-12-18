import { NextRequest } from "next/server";
import { KategoriKesejahteraan, Prisma } from "@prisma/client";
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
import { maskNameInitials, maskNik } from "@/lib/masking";
import {
  createKesejahteraanSchema,
  kategoriKesejahteraanEnum,
  statusKesejahteraanEnum,
} from "@/lib/validators/kesejahteraan";

function getKodePrefix(kategori: KategoriKesejahteraan): string {
  switch (kategori) {
    case "STUNTING":
      return "ST";
    case "IBU_HAMIL":
      return "IH";
    case "RUTILAHU":
      return "RT";
    case "PUTUS_SEKOLAH":
      return "PS";
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return apiError(401, "UNAUTHORIZED", "Sesi tidak valid.");
    }

    const { searchParams } = request.nextUrl;
    const { page, limit, skip } = parsePaginationParams(searchParams, 10, 100);
    const q = searchParams.get("q")?.trim();
    const rawKategori = searchParams.get("kategori");
    const rawStatus = searchParams.get("status");
    const rawRtRwId = searchParams.get("rtRwId");
    const rw = searchParams.get("rw")?.trim();

    const where: Prisma.KesejahteraanWhereInput = {};

    if (rawKategori && kategoriKesejahteraanEnum.safeParse(rawKategori).success) {
      where.kategori = rawKategori as Prisma.EnumKategoriKesejahteraanFilter["equals"];
    }

    if (rawStatus && statusKesejahteraanEnum.safeParse(rawStatus).success) {
      where.status = rawStatus as Prisma.EnumStatusKesejahteraanFilter["equals"];
    }

    const pendudukFilter: Prisma.PendudukWhereInput = {};
    if (rawRtRwId) {
      const rtRwId = Number(rawRtRwId);
      if (Number.isInteger(rtRwId) && rtRwId > 0) {
        pendudukFilter.rtRwId = rtRwId;
      }
    }
    if (rw) {
      pendudukFilter.rtRw = { rw };
    }
    if (Object.keys(pendudukFilter).length > 0) {
      where.penduduk = pendudukFilter;
    }

    if (q) {
      where.OR = [
        { kodeData: { contains: q, mode: "insensitive" } },
        { catatan: { contains: q, mode: "insensitive" } },
        { penduduk: { namaLengkap: { contains: q, mode: "insensitive" } } },
        { penduduk: { nik: { contains: q, mode: "insensitive" } } },
      ];
    }

    const [total, rows] = await prisma.$transaction([
      prisma.kesejahteraan.count({ where }),
      prisma.kesejahteraan.findMany({
        where,
        orderBy: [{ tanggalPendataan: "desc" }, { id: "desc" }],
        skip,
        take: limit,
        include: {
          penduduk: {
            select: {
              id: true,
              nik: true,
              namaLengkap: true,
              jenisKelamin: true,
              alamat: true,
              rtRw: true,
            },
          },
        },
      }),
    ]);

    const maskedRows = rows.map((row) => ({
      ...row,
      penduduk: {
        ...row.penduduk,
        nik: maskNik(row.penduduk.nik),
        namaLengkap: maskNameInitials(row.penduduk.namaLengkap),
      },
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
    const parsed = createKesejahteraanSchema.parse(body);

    // NFR-04.3: Verify pendudukId exists in Data Penduduk
    const penduduk = await prisma.penduduk.findUnique({
      where: { id: parsed.pendudukId },
      select: { id: true },
    });

    if (!penduduk) {
      return apiError(
        400,
        "PENDUDUK_NOT_FOUND",
        "Penduduk yang dipilih tidak ditemukan pada Data Penduduk.",
        { pendudukId: ["Penduduk harus terdaftar di Data Penduduk terlebih dahulu."] }
      );
    }

    const prefix = getKodePrefix(parsed.kategori);
    const last = await prisma.kesejahteraan.findFirst({
      where: { kodeData: { startsWith: `${prefix}-` } },
      orderBy: { kodeData: "desc" },
      select: { kodeData: true },
    });
    const kodeData = formatSequentialCode(prefix, last?.kodeData, 3);

    const record = await prisma.kesejahteraan.create({
      data: {
        kodeData,
        pendudukId: parsed.pendudukId,
        kategori: parsed.kategori,
        status: parsed.status,
        tanggalPendataan: parseDateOnlyUtc(parsed.tanggalPendataan),
        usiaBulan: parsed.usiaBulan ?? null,
        usiaKehamilanMinggu: parsed.usiaKehamilanMinggu ?? null,
        jenjangTerakhir: parsed.jenjangTerakhir,
        catatan: parsed.catatan,
      },
      include: {
        penduduk: {
          include: { rtRw: true },
        },
      },
    });

    return created(record);
  } catch (error) {
    return handleApiError(error);
  }
}
