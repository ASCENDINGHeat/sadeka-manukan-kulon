import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { apiError, handleApiError, ok } from "@/lib/api-response";
import { getStorageAdapter, sanitizeDisplayFilename } from "@/lib/storage";
import { patchDocumentSchema } from "@/lib/validators/files";

type RouteContext = { params: Promise<{ id: string }> };

function parseDocId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const session = await getSession();
    if (!session) {
      return apiError(401, "UNAUTHORIZED", "Sesi tidak valid.");
    }

    const { id: rawId } = await context.params;
    const docId = parseDocId(rawId);
    if (!docId) {
      return apiError(400, "INVALID_ID", "ID dokumen tidak valid.");
    }

    const doc = await prisma.dokumen.findUnique({ where: { id: docId } });
    if (!doc) {
      return apiError(404, "NOT_FOUND", "Dokumen tidak ditemukan.");
    }

    const storage = getStorageAdapter();
    const { stream, contentLength } = await storage.getStream(doc.storageKey);
    const safeName = sanitizeDisplayFilename(doc.namaFile);

    const headers = new Headers({
      "Content-Type": doc.mimeType,
      "Content-Disposition": `inline; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(safeName)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    });

    if (contentLength !== undefined) {
      headers.set("Content-Length", String(contentLength));
    }

    return new NextResponse(stream, { status: 200, headers });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const session = await getSession();
    if (!session) {
      return apiError(401, "UNAUTHORIZED", "Sesi tidak valid.");
    }

    const { id: rawId } = await context.params;
    const docId = parseDocId(rawId);
    if (!docId) {
      return apiError(400, "INVALID_ID", "ID dokumen tidak valid.");
    }

    const body = await request.json();
    const parsed = patchDocumentSchema.parse(body);

    const updated = await prisma.dokumen.update({
      where: { id: docId },
      data: {
        ...(parsed.statusKelengkapan !== undefined
          ? { statusKelengkapan: parsed.statusKelengkapan }
          : {}),
        ...(parsed.jenisDokumen !== undefined
          ? { jenisDokumen: parsed.jenisDokumen }
          : {}),
      },
    });

    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const session = await getSession();
    if (!session) {
      return apiError(401, "UNAUTHORIZED", "Sesi tidak valid.");
    }

    const { id: rawId } = await context.params;
    const docId = parseDocId(rawId);
    if (!docId) {
      return apiError(400, "INVALID_ID", "ID dokumen tidak valid.");
    }

    const doc = await prisma.dokumen.findUnique({ where: { id: docId } });
    if (!doc) {
      return apiError(404, "NOT_FOUND", "Dokumen tidak ditemukan.");
    }

    await prisma.dokumen.delete({ where: { id: docId } });

    const storage = getStorageAdapter();
    await storage.delete(doc.storageKey).catch((err) => {
      console.error("[Storage] Failed to delete file blob:", err);
    });

    return ok({ deleted: true, id: docId });
  } catch (error) {
    return handleApiError(error);
  }
}
