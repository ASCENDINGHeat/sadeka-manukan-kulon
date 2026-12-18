export type ThemePresetId = "monokrom" | "navy" | "emerald";

export interface ThemePreset {
  id: ThemePresetId;
  label: string;
  description: string;
  swatch: string;
  accentSwatch: string;
}

export const THEME_STORAGE_KEY = "sadeka_theme";

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "monokrom",
    label: "Monokrom",
    description: "Default mockup hitam-putih",
    swatch: "#0d0d0d",
    accentSwatch: "#737373",
  },
  {
    id: "navy",
    label: "Pemkot Navy",
    description: "Biru gelap kedinasan",
    swatch: "#0f172a",
    accentSwatch: "#1d4ed8",
  },
  {
    id: "emerald",
    label: "Emerald",
    description: "Hijau pelayanan publik",
    swatch: "#052e2b",
    accentSwatch: "#047857",
  },
];

export function isValidTheme(value: string | null | undefined): value is ThemePresetId {
  return value === "monokrom" || value === "navy" || value === "emerald";
}

export function getStoredTheme(): ThemePresetId {
  if (typeof window === "undefined") return "monokrom";
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isValidTheme(raw) ? raw : "monokrom";
  } catch {
    return "monokrom";
  }
}

export function applyTheme(theme: ThemePresetId): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = theme;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    window.dispatchEvent(new CustomEvent("sadeka-theme-change", { detail: theme }));
  } catch {
    // ignore storage errors
  }
}
