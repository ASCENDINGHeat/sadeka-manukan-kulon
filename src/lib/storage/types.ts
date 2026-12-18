import crypto from "crypto";
import path from "path";

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB per SRS 5.1.4

export const FILE_MODULE_TYPES = [
  "SURAT",
  "SKAW",
  "PEGAWAI",
  "DIKLAT",
  "INFRASTRUKTUR",
] as const;

export type FileModuleType = (typeof FILE_MODULE_TYPES)[number];

export const ALLOWED_MIME_TYPES_BY_MODULE: Record<FileModuleType, readonly string[]> = {
  SURAT: ["application/pdf"],
  SKAW: ["application/pdf", "image/jpeg", "image/png"],
  PEGAWAI: ["application/pdf", "image/jpeg", "image/png"],
  DIKLAT: ["application/pdf", "image/jpeg", "image/png"],
  INFRASTRUKTUR: ["image/jpeg", "image/png", "image/webp", "application/pdf"],
};

const MIME_TO_EXT: Record<string, string> = {
  "application/pdf": ".pdf",
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

export interface StorageAdapter {
  upload(params: {
    key: string;
    buffer: Buffer;
    contentType: string;
  }): Promise<{ storageKey: string; sizeBytes: number }>;

  getStream(storageKey: string): Promise<{
    stream: ReadableStream<Uint8Array>;
    contentType: string;
    contentLength?: number;
  }>;

  delete(storageKey: string): Promise<void>;
}

export function isAllowedMimeType(moduleType: FileModuleType, mimeType: string): boolean {
  return ALLOWED_MIME_TYPES_BY_MODULE[moduleType].includes(mimeType);
}

export function sanitizeDisplayFilename(filename: string): string {
  const base = path.basename(filename).replace(/[\r\n"\\]/g, "_").trim();
  return base.length > 0 ? base.slice(0, 180) : "dokumen";
}

export function generateStorageKey(
  moduleType: FileModuleType,
  mimeType: string,
  now: Date = new Date()
): string {
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const ext = MIME_TO_EXT[mimeType] ?? "";
  const uuid = crypto.randomUUID();
  return `${moduleType.toLowerCase()}/${yyyy}/${mm}/${uuid}${ext}`;
}
