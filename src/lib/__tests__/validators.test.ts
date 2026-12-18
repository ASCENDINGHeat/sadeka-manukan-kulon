import { describe, expect, it } from "vitest";
import { createUserSchema, loginSchema } from "@/lib/validators/auth";
import { createRtRwSchema } from "@/lib/validators/rtrw";
import { isAllowedMimeType, sanitizeDisplayFilename } from "@/lib/storage/types";

describe("core Sprint 1 validators & storage helpers", () => {
  it("validates login payload with rememberMe default", () => {
    const parsed = loginSchema.parse({
      identifier: "admin@manukankulon.surabaya.go.id",
      password: "secret",
    });
    expect(parsed.rememberMe).toBe(false);
  });

  it("normalizes username and email to lowercase and enforces min 8 char password", () => {
    const parsed = createUserSchema.parse({
      username: "Budi.Staff",
      email: "Budi@ManukanKulon.surabaya.go.id",
      namaLengkap: "Budi Santoso",
      password: "Password123!",
    });
    expect(parsed.username).toBe("budi.staff");
    expect(parsed.email).toBe("budi@manukankulon.surabaya.go.id");

    expect(() =>
      createUserSchema.parse({
        username: "budi",
        email: "budi@example.com",
        namaLengkap: "Budi",
        password: "short",
      })
    ).toThrow();
  });

  it("zero-pads RT and RW values to 3 digits", () => {
    expect(createRtRwSchema.parse({ rt: "1", rw: "5" })).toEqual({
      rt: "001",
      rw: "005",
    });
  });

  it("enforces module MIME allowlist and sanitizes filenames", () => {
    expect(isAllowedMimeType("SURAT", "application/pdf")).toBe(true);
    expect(isAllowedMimeType("SURAT", "image/jpeg")).toBe(false);
    expect(isAllowedMimeType("INFRASTRUKTUR", "image/webp")).toBe(true);
    expect(sanitizeDisplayFilename("../../etc/passwd")).toBe("passwd");
  });
});
