/**
 * Helper to generate sequential human-readable codes like AG-001, AW-2026-001.
 */
export function formatSequentialCode(
  prefix: string,
  lastCode: string | null | undefined,
  padLength = 3
): string {
  if (!lastCode || !lastCode.startsWith(`${prefix}-`)) {
    return `${prefix}-${String(1).padStart(padLength, "0")}`;
  }
  const suffix = lastCode.slice(prefix.length + 1);
  const num = Number.parseInt(suffix, 10);
  const next = Number.isFinite(num) && num >= 0 ? num + 1 : 1;
  return `${prefix}-${String(next).padStart(padLength, "0")}`;
}
