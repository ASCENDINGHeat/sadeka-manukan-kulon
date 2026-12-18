import fs from "fs";
import fsp from "fs/promises";
import path from "path";
import { Readable } from "stream";
import type { StorageAdapter } from "./types";

const EXT_TO_MIME: Record<string, string> = {
  ".pdf": "application/pdf",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

export class LocalStorageAdapter implements StorageAdapter {
  private readonly rootDir: string;

  constructor(rootDir?: string) {
    const resolved = path.resolve(
      rootDir || process.env.LOCAL_STORAGE_ROOT || "./storage"
    );
    const publicDir = path.resolve(process.cwd(), "public");
    if (resolved === publicDir || resolved.startsWith(`${publicDir}${path.sep}`)) {
      throw new Error(
        "LOCAL_STORAGE_ROOT must never be inside Next.js public/ directory."
      );
    }
    this.rootDir = resolved;
  }

  private resolveSafePath(storageKey: string): string {
    const normalized = storageKey.replace(/^\/+/, "");
    const targetPath = path.resolve(this.rootDir, normalized);
    if (!targetPath.startsWith(`${this.rootDir}${path.sep}`)) {
      throw new Error("Invalid storage key: path traversal blocked.");
    }
    return targetPath;
  }

  async upload(params: {
    key: string;
    buffer: Buffer;
    contentType: string;
  }): Promise<{ storageKey: string; sizeBytes: number }> {
    const fullPath = this.resolveSafePath(params.key);
    await fsp.mkdir(path.dirname(fullPath), { recursive: true });
    await fsp.writeFile(fullPath, params.buffer);
    return {
      storageKey: params.key,
      sizeBytes: params.buffer.byteLength,
    };
  }

  async getStream(storageKey: string): Promise<{
    stream: ReadableStream<Uint8Array>;
    contentType: string;
    contentLength?: number;
  }> {
    const fullPath = this.resolveSafePath(storageKey);
    const stat = await fsp.stat(fullPath);
    const nodeStream = fs.createReadStream(fullPath);
    const webStream = Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;
    const ext = path.extname(fullPath).toLowerCase();
    return {
      stream: webStream,
      contentType: EXT_TO_MIME[ext] ?? "application/octet-stream",
      contentLength: stat.size,
    };
  }

  async delete(storageKey: string): Promise<void> {
    const fullPath = this.resolveSafePath(storageKey);
    try {
      await fsp.unlink(fullPath);
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT") {
        throw err;
      }
    }
  }
}
