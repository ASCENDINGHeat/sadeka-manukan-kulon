import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { apiError, created, handleApiError } from "@/lib/api-response";
import {
  generateStorageKey,
  getStorageAdapter,
  isAllowedMimeType,
  MAX_FILE_SIZE_BYTES,
  sanitizeDisplayFilename,
  type FileModuleType,
} from "@/lib/storage";
import { uploadFileMetaSchema } from "@/lib/validators/files";

function buildEntityRelation(moduleType: FileModuleType, entityId: number) {
  switch (moduleType) {
    case "SURAT":
      return { suratId: entityId };
    case "SKAW":
      return { skawId: entityId };
    case "PEGAWAI":
      return { pegawaiId: entityId };
    case "DIKLAT":
      return { diklatId: entityId };
    case "INFRASTRUKTUR":
      return { infrastrukturId: entityId };
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return apiError(401, "UNAUTHORIZED", "Sesi tidak valid.");
    }

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return apiError(400, "FILE_REQUIRED", "Berkas unggahan wajib disertakan.");
    }

    const meta = uploadFileMetaSchema.parse({
      moduleType: formData.get("moduleType"),
      entityId: formData.get("entityId"),
      jenisDokumen: formData.get("jenisDokumen") ?? undefined,
    });

    if (file.size === 0) {
      return apiError(400, "EMPTY_FILE", "Berkas tidak boleh kosong.");
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return apiError(
        413,
        "FILE_TOO_LARGE",
        "Ukuran berkas melebihi batas maksimal 10 MB."
      );
    }

    const mimeType = file.type || "application/octet-stream";
    if (!isAllowedMimeType(meta.moduleType, mimeType)) {
      return apiError(
        415,
        "UNSUPPORTED_MEDIA_TYPE",
        `Format berkas (${mimeType}) tidak diizinkan untuk modul ${meta.moduleType}.`
      );
    }

    const storageKey = generateStorageKey(meta.moduleType, mimeType);
    const buffer = Buffer.from(await file.arrayBuffer());
    const storage = getStorageAdapter();

    await storage.upload({
      key: storageKey,
      buffer,
      contentType: mimeType,
    });

    try {
      const dokumen = await prisma.dokumen.create({
        data: {
          moduleType: meta.moduleType,
          jenisDokumen: meta.jenisDokumen,
          namaFile: sanitizeDisplayFilename(file.name),
          storageKey,
          mimeType,
          sizeBytes: buffer.byteLength,
          ...buildEntityRelation(meta.moduleType, meta.entityId),
        },
      });

      return created(dokumen);
    } catch (dbError) {
      // Roll back uploaded blob if DB insert fails (e.g., invalid entityId FK)
      await storage.delete(storageKey).catch(() => {});
      throw dbError;
    }
  } catch (error) {
    return handleApiError(error);
  }
}
