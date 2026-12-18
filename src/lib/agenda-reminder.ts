/**
 * Pure date helpers for H-1 Agenda Reminder in Asia/Jakarta (WIB, UTC+7).
 */

const JAKARTA_TZ = "Asia/Jakarta";

/**
 * Formats a Date in Asia/Jakarta timezone as "YYYY-MM-DD".
 */
export function formatJakartaDate(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: JAKARTA_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";

  return `${year}-${month}-${day}`;
}

/**
 * Returns today's date in Asia/Jakarta as "YYYY-MM-DD".
 */
export function getTodayJakartaDateString(now: Date = new Date()): string {
  return formatJakartaDate(now);
}

/**
 * Returns tomorrow's date (H-1 reminder target) in Asia/Jakarta as "YYYY-MM-DD".
 */
export function getTomorrowJakartaDateString(now: Date = new Date()): string {
  const todayStr = formatJakartaDate(now);
  const [y, m, d] = todayStr.split("-").map(Number);
  const utcDate = new Date(Date.UTC(y, m - 1, d + 1));
  return utcDate.toISOString().slice(0, 10);
}

/**
 * Converts a "YYYY-MM-DD" string to a UTC midnight Date suitable for Prisma @db.Date queries.
 */
export function parseDateOnlyUtc(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00.000Z`);
}

/**
 * Builds the localStorage dismissal key for the H-1 modal.
 */
export function getH1DismissalStorageKey(userId: number, todayJakarta: string): string {
  return `sadeka_h1_dismissed_${userId}_${todayJakarta}`;
}
