import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { apiError, handleApiError, ok } from "@/lib/api-response";

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return apiError(401, "UNAUTHORIZED", "Sesi tidak valid.");
    }

    const currentYear = new Date().getFullYear();
    const rawYear = Number(
      request.nextUrl.searchParams.get("year") ?? currentYear
    );
    const year =
      Number.isInteger(rawYear) && rawYear >= 2000 && rawYear <= 2100
        ? rawYear
        : currentYear;

    const yearStart = new Date(Date.UTC(year, 0, 1));
    const yearEnd = new Date(Date.UTC(year + 1, 0, 1));

    const [
      totalPenduduk,
      totalPegawai,
      totalSuratMasuk,
      totalSuratKeluar,
      totalUmkm,
      totalAgenda,
      latestAgendas,
      suratInYear,
    ] = await prisma.$transaction([
      prisma.penduduk.count({
        where: { statusPenduduk: { in: ["TETAP", "SEMENTARA"] } },
      }),
      prisma.pegawai.count(),
      prisma.surat.count({ where: { jenis: "MASUK" } }),
      prisma.surat.count({ where: { jenis: "KELUAR" } }),
      prisma.umkm.count({ where: { status: "AKTIF" } }),
      prisma.agenda.count(),
      prisma.agenda.findMany({
        orderBy: [{ tanggal: "desc" }, { jam: "asc" }],
        take: 4,
      }),
      prisma.surat.findMany({
        where: {
          tanggalSurat: {
            gte: yearStart,
            lt: yearEnd,
          },
        },
        select: {
          jenis: true,
          tanggalSurat: true,
        },
      }),
    ]);

    const monthlySeries = MONTH_LABELS.map((bulan, idx) => ({
      bulan,
      monthIndex: idx + 1,
      suratMasuk: 0,
      suratKeluar: 0,
    }));

    for (const s of suratInYear) {
      const m = s.tanggalSurat.getUTCMonth();
      if (m >= 0 && m < 12) {
        if (s.jenis === "MASUK") {
          monthlySeries[m].suratMasuk += 1;
        } else {
          monthlySeries[m].suratKeluar += 1;
        }
      }
    }

    return ok({
      year,
      counts: {
        totalPenduduk,
        totalPegawai,
        totalSuratMasuk,
        totalSuratKeluar,
        totalUmkm,
        totalAgenda,
      },
      latestAgendas,
      monthlySurat: monthlySeries,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
