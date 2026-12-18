import React from "react";

export type StatusTone = "default" | "success" | "warning" | "danger";

interface StatusBadgeProps {
  label: string;
  tone?: StatusTone;
  showDot?: boolean;
  className?: string;
}

const TONE_STYLES: Record<
  StatusTone,
  { bg: string; text: string; border: string; dot: string }
> = {
  default: {
    bg: "var(--badge-bg)",
    text: "var(--badge-text)",
    border: "var(--badge-border)",
    dot: "var(--badge-dot)",
  },
  success: {
    bg: "var(--badge-success-bg)",
    text: "var(--badge-success-text)",
    border: "var(--badge-success-border)",
    dot: "var(--badge-dot-success)",
  },
  warning: {
    bg: "var(--badge-warning-bg)",
    text: "var(--badge-warning-text)",
    border: "var(--badge-warning-border)",
    dot: "var(--badge-dot-warning)",
  },
  danger: {
    bg: "var(--badge-danger-bg)",
    text: "var(--badge-danger-text)",
    border: "var(--badge-danger-border)",
    dot: "var(--badge-dot-danger)",
  },
};

export function StatusBadge({
  label,
  tone = "default",
  showDot = true,
  className = "",
}: StatusBadgeProps) {
  const palette = TONE_STYLES[tone];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${className}`}
      style={{
        backgroundColor: palette.bg,
        color: palette.text,
        borderColor: palette.border,
      }}
    >
      {showDot && (
        <span
          className="h-1.5 w-1.5 rounded-full shrink-0"
          style={{ backgroundColor: palette.dot }}
        />
      )}
      <span>{label}</span>
    </span>
  );
}
