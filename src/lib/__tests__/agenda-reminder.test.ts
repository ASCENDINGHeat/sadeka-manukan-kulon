import { describe, expect, it } from "vitest";
import {
  getH1DismissalStorageKey,
  getTodayJakartaDateString,
  getTomorrowJakartaDateString,
} from "@/lib/agenda-reminder";

describe("H-1 agenda reminder WIB date helpers", () => {
  it("computes today and tomorrow accurately in Asia/Jakarta (UTC+7)", () => {
    // 2026-05-10 18:00 UTC = 2026-05-11 01:00 WIB
    const utcEvening = new Date("2026-05-10T18:00:00.000Z");
    expect(getTodayJakartaDateString(utcEvening)).toBe("2026-05-11");
    expect(getTomorrowJakartaDateString(utcEvening)).toBe("2026-05-12");
  });

  it("handles month rollover correctly", () => {
    // 2026-01-31 10:00 WIB
    const monthEnd = new Date("2026-01-31T03:00:00.000Z");
    expect(getTodayJakartaDateString(monthEnd)).toBe("2026-01-31");
    expect(getTomorrowJakartaDateString(monthEnd)).toBe("2026-02-01");
  });

  it("builds deterministic dismissal key per user and day", () => {
    expect(getH1DismissalStorageKey(42, "2026-05-11")).toBe(
      "sadeka_h1_dismissed_42_2026-05-11"
    );
  });
});
