"use client";

import React from "react";

export interface TabOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface ModuleTabsProps<T extends string> {
  tabs: TabOption<T>[];
  active: T;
  onChange: (value: T) => void;
}

export function ModuleTabs<T extends string>({
  tabs,
  active,
  onChange,
}: ModuleTabsProps<T>) {
  return (
    <div className="border-b border-[var(--border-subtle)] overflow-x-auto">
      <div className="flex items-center gap-6 min-w-max">
        {tabs.map((tab) => {
          const isActive = tab.value === active;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => onChange(tab.value)}
              className={`relative pb-3 text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? "text-[var(--text-primary)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <span>{tab.label}</span>
              {typeof tab.count === "number" && (
                <span className="ml-1.5 text-xs text-[var(--text-muted)] tabular-nums">
                  ({tab.count})
                </span>
              )}
              {isActive && (
                <span
                  className="absolute inset-x-0 bottom-0 h-0.5 rounded-full"
                  style={{ backgroundColor: "var(--brand-primary)" }}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
