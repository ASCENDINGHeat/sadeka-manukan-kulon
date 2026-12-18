import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { apiError, created, handleApiError, ok } from "@/lib/api-response";
import { createRtRwSchema } from "@/lib/validators/rtrw";

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return apiError(401, "UNAUTHORIZED", "Sesi tidak valid.");
    }

    const rw = request.nextUrl.searchParams.get("rw")?.trim();

    const list = await prisma.rtRw.findMany({
      where: rw ? { rw: rw.padStart(3, "0") } : undefined,
      orderBy: [{ rw: "asc" }, { rt: "asc" }],
    });

    return ok(list);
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
    const parsed = createRtRwSchema.parse(body);

    const record = await prisma.rtRw.create({
      data: {
        rt: parsed.rt,
        rw: parsed.rw,
      },
    });

    return created(record);
  } catch (error) {
    return handleApiError(error);
  }
}
