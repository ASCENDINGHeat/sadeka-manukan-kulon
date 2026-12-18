import React from "react";

interface ModulePlaceholderProps {
  title: string;
  sprint: string;
  description: string;
}

export function ModulePlaceholder({
  title,
  sprint,
  description,
}: ModulePlaceholderProps) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-xs space-y-2">
      <span className="inline-flex rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
        {sprint}
      </span>
      <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
      <p className="text-sm text-gray-600 max-w-2xl">{description}</p>
    </div>
  );
}
