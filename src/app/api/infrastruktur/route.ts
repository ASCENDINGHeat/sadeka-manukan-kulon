import { NextRequest } from "next/server";
import { JenisInfrastruktur, Prisma } from "@prisma/client";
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
import {
  buildGoogleMapsUrl,
  createInfrastrukturSchema,
  jenisInfrastrukturEnum,
  kondisiInfrastrukturEnum,
} from "@/lib/validators/infrastruktur";

function getKodePrefix(jenis: JenisInfrastruktur): string {
  switch (jenis) {
    case "SALURAN":
      return "SL";
    case "PJU":
      return "PJ";
    case "CCTV":
      return "CC";
  }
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

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return apiError(401, "UNAUTHORIZED", "Sesi tidak valid.");
    }

    const { searchParams } = request.nextUrl;
    const { page, limit, skip } = parsePaginationParams(searchParams, 10, 100);
    const q = searchParams.get("q")?.trim();
    const rawJenis = searchParams.get("jenis");
    const rawKondisi = searchParams.get("kondisi");
    const rawRtRwId = searchParams.get("rtRwId");
    const rw = searchParams.get("rw")?.trim();

    const where: Prisma.InfrastrukturWhereInput = {};

    if (rawJenis && jenisInfrastrukturEnum.safeParse(rawJenis).success) {
      where.jenis = rawJenis as Prisma.EnumJenisInfrastrukturFilter["equals"];
    }

    if (rawKondisi && kondisiInfrastrukturEnum.safeParse(rawKondisi).success) {
      where.kondisi = rawKondisi as Prisma.EnumKondisiInfrastrukturFilter["equals"];
    }

    if (rawRtRwId) {
      const rtRwId = Number(rawRtRwId);
      if (Number.isInteger(rtRwId) && rtRwId > 0) {
        where.rtRwId = rtRwId;
      }
    }

    if (rw) {
      where.rtRw = { rw };
    }

    if (q) {
      where.OR = [
        { kodeAset: { contains: q, mode: "insensitive" } },
        { namaAset: { contains: q, mode: "insensitive" } },
        { alamat: { contains: q, mode: "insensitive" } },
        { penanggungJawab: { contains: q, mode: "insensitive" } },
      ];
    }

    const [total, rows] = await prisma.$transaction([
      prisma.infrastruktur.count({ where }),
      prisma.infrastruktur.findMany({
        where,
        orderBy: [{ kondisi: "desc" }, { kodeAset: "desc" }],
        skip,
        take: limit,
        include: {
          rtRw: true,
          _count: { select: { dokumen: true } },
        },
      }),
    ]);

    return paginated(rows.map(serializeInfrastruktur), {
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
    const parsed = createInfrastrukturSchema.parse(body);

    const rtRw = await prisma.rtRw.findUnique({
      where: { id: parsed.rtRwId },
      select: { id: true },
    });
    if (!rtRw) {
      return apiError(400, "INVALID_RTRW", "RT/RW yang dipilih tidak valid.");
    }

    const prefix = getKodePrefix(parsed.jenis);
    const last = await prisma.infrastruktur.findFirst({
      where: { kodeAset: { startsWith: `${prefix}-` } },
      orderBy: { kodeAset: "desc" },
      select: { kodeAset: true },
    });
    const kodeAset = formatSequentialCode(prefix, last?.kodeAset, 3);

    const record = await prisma.infrastruktur.create({
      data: {
        kodeAset,
        jenis: parsed.jenis,
        namaAset: parsed.namaAset,
        alamat: parsed.alamat,
        rtRwId: parsed.rtRwId,
        latitude: parsed.latitude ?? null,
        longitude: parsed.longitude ?? null,
        kondisi: parsed.kondisi,
        penanggungJawab: parsed.penanggungJawab,
        noTelpPic: parsed.noTelpPic,
        panjangMeter: parsed.panjangMeter ?? null,
        lebarMeter: parsed.lebarMeter ?? null,
        tanggalPengadaan: parsed.tanggalPengadaan
          ? parseDateOnlyUtc(parsed.tanggalPengadaan)
          : null,
        tanggalPemeriksaan: parsed.tanggalPemeriksaan
          ? parseDateOnlyUtc(parsed.tanggalPemeriksaan)
          : null,
        catatan: parsed.catatan,
      },
      include: {
        rtRw: true,
        dokumen: { orderBy: { uploadedAt: "desc" } },
      },
    });

    return created(serializeInfrastruktur(record));
  } catch (error) {
    return handleApiError(error);
  }
}
