import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { apiError, handleApiError, ok } from "@/lib/api-response";
import { maskNik } from "@/lib/masking";

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return apiError(401, "UNAUTHORIZED", "Sesi tidak valid.");
    }

    const q = request.nextUrl.searchParams.get("q")?.trim() || "";
    const rawLimit = Number(request.nextUrl.searchParams.get("limit") || "10");
    const limit = Number.isFinite(rawLimit)
      ? Math.min(Math.max(Math.floor(rawLimit), 1), 25)
      : 10;

    if (q.length < 2) {
      return ok([]);
    }

    const matches = await prisma.penduduk.findMany({
      where: {
        OR: [
          { nik: { contains: q, mode: "insensitive" } },
          { namaLengkap: { contains: q, mode: "insensitive" } },
        ],
      },
      include: { rtRw: true },
      orderBy: { namaLengkap: "asc" },
      take: limit,
    });

    return ok(
      matches.map((p) => ({
        id: p.id,
        nikMasked: maskNik(p.nik),
        namaLengkap: p.namaLengkap,
        alamat: p.alamat,
        rtRw: p.rtRw,
        statusPenduduk: p.statusPenduduk,
      }))
    );
  } catch (error) {
    return handleApiError(error);
  }
}
