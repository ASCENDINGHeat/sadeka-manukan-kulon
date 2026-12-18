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
import { maskNip } from "@/lib/masking";
import {
  createPegawaiSchema,
  statusAktifPegawaiEnum,
  statusKepegawaianEnum,
} from "@/lib/validators/pegawai";

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return apiError(401, "UNAUTHORIZED", "Sesi tidak valid.");
    }

    const { searchParams } = request.nextUrl;
    const { page, limit, skip } = parsePaginationParams(searchParams, 10, 100);
    const q = searchParams.get("q")?.trim();
    const rawKepegawaian = searchParams.get("statusKepegawaian");
    const rawAktif = searchParams.get("statusAktif");

    const where: Prisma.PegawaiWhereInput = {};

    if (rawKepegawaian && statusKepegawaianEnum.safeParse(rawKepegawaian).success) {
      where.statusKepegawaian = rawKepegawaian as Prisma.EnumStatusKepegawaianFilter["equals"];
    }

    if (rawAktif && statusAktifPegawaiEnum.safeParse(rawAktif).success) {
      where.statusAktif = rawAktif as Prisma.EnumStatusAktifPegawaiFilter["equals"];
    }

    if (q) {
      where.OR = [
        { nama: { contains: q, mode: "insensitive" } },
        { nip: { contains: q, mode: "insensitive" } },
        { jabatan: { contains: q, mode: "insensitive" } },
        { penempatan: { contains: q, mode: "insensitive" } },
      ];
    }

    const [total, rows] = await prisma.$transaction([
      prisma.pegawai.count({ where }),
      prisma.pegawai.findMany({
        where,
        orderBy: [{ statusAktif: "asc" }, { nama: "asc" }],
        skip,
        take: limit,
        include: {
          _count: { select: { diklat: true, dokumen: true } },
        },
      }),
    ]);

    const maskedRows = rows.map((row) => ({
      ...row,
      nip: maskNip(row.nip),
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
    const parsed = createPegawaiSchema.parse(body);

    const existing = await prisma.pegawai.findUnique({
      where: { nip: parsed.nip },
      select: { id: true },
    });

    if (existing) {
      return apiError(
        409,
        "DUPLICATE_NIP",
        "NIP sudah terdaftar pada data pegawai.",
        { nip: ["NIP sudah digunakan."] }
      );
    }

    const record = await prisma.pegawai.create({
      data: {
        nip: parsed.nip,
        nama: parsed.nama,
        jabatan: parsed.jabatan,
        penempatan: parsed.penempatan,
        statusKepegawaian: parsed.statusKepegawaian,
        statusAktif: parsed.statusAktif,
        emailDinas: parsed.emailDinas,
        emailPribadi: parsed.emailPribadi,
        noTelepon: parsed.noTelepon,
        alamatDomisili: parsed.alamatDomisili,
        catatan: parsed.catatan,
      },
    });

    return created(record);
  } catch (error) {
    return handleApiError(error);
  }
}
