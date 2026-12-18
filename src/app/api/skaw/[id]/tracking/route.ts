import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { apiError, created, handleApiError } from "@/lib/api-response";
import {
  isFinalSkawStage,
  isValidSkawTransition,
  SKAW_STAGE_LABELS,
  type SkawStage,
} from "@/lib/skaw";
import { createSkawTrackingSchema } from "@/lib/validators/skaw";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const session = await getSession();
    if (!session) {
      return apiError(401, "UNAUTHORIZED", "Sesi tidak valid.");
    }

    const { id: rawId } = await context.params;
    const id = Number(rawId);
    if (!Number.isInteger(id) || id <= 0) {
      return apiError(400, "INVALID_ID", "ID SKAW tidak valid.");
    }

    const body = await request.json();
    const parsed = createSkawTrackingSchema.parse(body);

    const existing = await prisma.suratAhliWaris.findUnique({
      where: { id },
      select: { id: true, statusTerkini: true },
    });

    if (!existing) {
      return apiError(404, "NOT_FOUND", "Data SKAW tidak ditemukan.");
    }

    const currentStage = existing.statusTerkini as SkawStage;
    const nextStage = parsed.tahap;

    if (!isValidSkawTransition(currentStage, nextStage)) {
      return apiError(
        400,
        "INVALID_STAGE_TRANSITION",
        `Transisi dari "${SKAW_STAGE_LABELS[currentStage]}" ke "${SKAW_STAGE_LABELS[nextStage]}" tidak diizinkan.`
      );
    }

    const [updatedSkaw, logEntry] = await prisma.$transaction([
      prisma.suratAhliWaris.update({
        where: { id },
        data: {
          statusTerkini: nextStage,
          ...(isFinalSkawStage(nextStage) ? { tanggalSelesai: new Date() } : {}),
        },
      }),
      prisma.trackingSkaw.create({
        data: {
          skawId: id,
          tahap: nextStage,
          keterangan: parsed.keterangan,
          updatedById: session.userId,
        },
        include: {
          updatedBy: {
            select: { id: true, namaLengkap: true, username: true },
          },
        },
      }),
    ]);

    return created({ skaw: updatedSkaw, tracking: logEntry });
  } catch (error) {
    return handleApiError(error);
  }
}
