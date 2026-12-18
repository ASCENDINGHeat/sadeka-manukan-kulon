/**
 * Privacy masking helpers per SRS 5.1 & IMPLEMENTATION_DRAFT.md Section 4.3.
 * Used in list tables only; Detail & Edit pages show full unmasked values.
 */

/**
 * Masks a 16-digit NIK to `**** **** **** 1042` (last 4 digits visible).
 */
export function maskNik(nik: string | null | undefined): string {
  if (!nik) return "-";
  const cleaned = nik.replace(/\s+/g, "");
  if (cleaned.length <= 4) return cleaned;
  const last4 = cleaned.slice(-4);
  return `**** **** **** ${last4}`;
}

/**
 * Masks a NIP to `**** **** 0012` (last 4 digits visible).
 */
export function maskNip(nip: string | null | undefined): string {
  if (!nip) return "-";
  const cleaned = nip.replace(/\s+/g, "");
  if (cleaned.length <= 4) return cleaned;
  const last4 = cleaned.slice(-4);
  return `**** **** ${last4}`;
}

/**
 * Masks a resident name to initials for Kesejahteraan list views.
 * Examples:
 * - "Budi Santoso" -> "B. S."
 * - "Siti Aminah Putri" -> "S. A. P."
 * - "Ahmad" -> "A."
 */
export function maskNameInitials(name: string | null | undefined): string {
  if (!name) return "-";
  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) return "-";

  return words
    .map((word) => `${word.charAt(0).toUpperCase()}.`)
    .join(" ");
}
