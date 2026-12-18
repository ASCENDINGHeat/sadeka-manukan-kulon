import { describe, expect, it } from "vitest";
import { maskNameInitials, maskNik, maskNip } from "@/lib/masking";

describe("privacy masking helpers", () => {
  it("masks 16-digit NIK keeping only the last 4 digits", () => {
    expect(maskNik("3578091205951042")).toBe("**** **** **** 1042");
    expect(maskNik("3578 0912 0595 1042")).toBe("**** **** **** 1042");
    expect(maskNik(null)).toBe("-");
    expect(maskNik("")).toBe("-");
  });

  it("masks NIP keeping only the last 4 digits", () => {
    expect(maskNip("198504122010011012")).toBe("**** **** 1012");
    expect(maskNip(undefined)).toBe("-");
  });

  it("masks resident names to uppercase initials for Kesejahteraan lists", () => {
    expect(maskNameInitials("Budi Santoso")).toBe("B. S.");
    expect(maskNameInitials("siti aminah putri")).toBe("S. A. P.");
    expect(maskNameInitials("Ahmad")).toBe("A.");
    expect(maskNameInitials("   ")).toBe("-");
    expect(maskNameInitials(null)).toBe("-");
  });
});
