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
      className={`block text-sm font-medium text-gray-700 mb-1 ${className}`}
    >
      {children}
      {required && (
        <span className="text-red-600 ml-0.5" aria-hidden="true">
          *
        </span>
      )}
    </label>
  );
}
