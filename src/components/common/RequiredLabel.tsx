import React from "react";

interface RequiredLabelProps {
  htmlFor?: string;
  children: React.ReactNode;
  required?: boolean;
  className?: string;
}

export function RequiredLabel({
  htmlFor,
  children,
  required = true,
  className = "",
}: RequiredLabelProps) {
  return (
    <label
      htmlFor={htmlFor}
      className={`block text-xs font-semibold text-[var(--text-primary)] mb-1.5 ${className}`}
    >
      {children}
      {required && (
        <span className="text-[var(--text-primary)] ml-0.5" aria-hidden="true">
          *
        </span>
      )}
    </label>
  );
}
