import React from "react";

export type StatusTone = "default" | "success" | "warning" | "danger";

interface StatusBadgeProps {
  label: string;
  tone?: StatusTone;
  showDot?: boolean;
  className?: string;
}

const DOT_VAR: Record<StatusTone, string> = {
  default: "var(--badge-dot)",
  success: "var(--badge-dot-success)",
  warning: "var(--badge-dot-warning)",
  danger: "var(--badge-dot-danger)",
};

export function StatusBadge({
  label,
  tone = "default",
  showDot = true,
  className = "",
}: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full bg-[var(--badge-bg)] px-2.5 py-0.5 text-xs font-medium text-[var(--badge-text)] whitespace-nowrap ${className}`}
    >
      {showDot && (
        <span
          className="h-1.5 w-1.5 rounded-full shrink-0"
          style={{ backgroundColor: DOT_VAR[tone] }}
        />
      )}
      <span>{label}</span>
    </span>
  );
}
