import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { apiError, handleApiError } from "@/lib/api-response";
import {
  getTodayJakartaDateString,
  getTomorrowJakartaDateString,
  parseDateOnlyUtc,
} from "@/lib/agenda-reminder";

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return apiError(401, "UNAUTHORIZED", "Sesi tidak valid.");
    }

    const includeToday =
      request.nextUrl.searchParams.get("includeToday") === "true";

    const todayStr = getTodayJakartaDateString();
    const tomorrowStr = getTomorrowJakartaDateString();
    const targetDates = includeToday
      ? [parseDateOnlyUtc(todayStr), parseDateOnlyUtc(tomorrowStr)]
      : [parseDateOnlyUtc(tomorrowStr)];

    const agendas = await prisma.agenda.findMany({
      where: {
        status: "TERJADWAL",
        tanggal: { in: targetDates },
      },
      orderBy: [{ tanggal: "asc" }, { jam: "asc" }],
    });

    return NextResponse.json({
      data: agendas,
      targetDate: tomorrowStr,
      todayDate: todayStr,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
