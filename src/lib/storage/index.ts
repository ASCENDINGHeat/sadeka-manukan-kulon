import { LocalStorageAdapter } from "./local";
import { SupabaseStorageAdapter } from "./supabase";
import type { StorageAdapter } from "./types";

export * from "./types";

let cachedAdapter: StorageAdapter | null = null;

export function getStorageAdapter(): StorageAdapter {
  if (cachedAdapter) return cachedAdapter;

  const driver = (process.env.STORAGE_DRIVER || "local").toLowerCase();
  if (driver === "supabase") {
    cachedAdapter = new SupabaseStorageAdapter();
  } else {
    cachedAdapter = new LocalStorageAdapter();
  }

  return cachedAdapter;
}
