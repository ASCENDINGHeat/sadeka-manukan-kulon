import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import {
  apiError,
  created,
  handleApiError,
  paginated,
  parsePaginationParams,
} from "@/lib/api-response";
import { formatSequentialCode } from "@/lib/code-generator";
import { createUmkmSchema, statusUmkmEnum } from "@/lib/validators/umkm";

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return apiError(401, "UNAUTHORIZED", "Sesi tidak valid.");
    }

    const { searchParams } = request.nextUrl;
    const { page, limit, skip } = parsePaginationParams(searchParams, 10, 100);
    const q = searchParams.get("q")?.trim();
    const jenisUsaha = searchParams.get("jenisUsaha")?.trim();
    const rawStatus = searchParams.get("status");
    const rawRtRwId = searchParams.get("rtRwId");
    const rw = searchParams.get("rw")?.trim();

    const where: Prisma.UmkmWhereInput = {};

    if (jenisUsaha) {
      where.jenisUsaha = { equals: jenisUsaha, mode: "insensitive" };
    }

    if (rawStatus && statusUmkmEnum.safeParse(rawStatus).success) {
      where.status = rawStatus as Prisma.EnumStatusUmkmFilter["equals"];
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
        { kodeUmkm: { contains: q, mode: "insensitive" } },
        { namaUsaha: { contains: q, mode: "insensitive" } },
        { pemilik: { contains: q, mode: "insensitive" } },
        { jenisUsaha: { contains: q, mode: "insensitive" } },
        { nib: { contains: q, mode: "insensitive" } },
      ];
    }

    const [total, rows] = await prisma.$transaction([
      prisma.umkm.count({ where }),
      prisma.umkm.findMany({
        where,
        orderBy: [{ status: "asc" }, { namaUsaha: "asc" }],
        skip,
        take: limit,
        include: { rtRw: true },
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
    const parsed = createUmkmSchema.parse(body);

    const rtRw = await prisma.rtRw.findUnique({
      where: { id: parsed.rtRwId },
      select: { id: true },
    });
    if (!rtRw) {
      return apiError(400, "INVALID_RTRW", "RT/RW yang dipilih tidak valid.");
    }

    const last = await prisma.umkm.findFirst({
      where: { kodeUmkm: { startsWith: "UM-" } },
      orderBy: { kodeUmkm: "desc" },
      select: { kodeUmkm: true },
    });
    const kodeUmkm = formatSequentialCode("UM", last?.kodeUmkm, 3);

    const record = await prisma.umkm.create({
      data: {
        kodeUmkm,
        namaUsaha: parsed.namaUsaha,
        pemilik: parsed.pemilik,
        jenisUsaha: parsed.jenisUsaha,
        nib: parsed.nib,
        noKontak: parsed.noKontak,
        status: parsed.status,
        alamat: parsed.alamat,
        rtRwId: parsed.rtRwId,
      },
      include: { rtRw: true },
    });

    return created(record);
  } catch (error) {
    return handleApiError(error);
  }
}
