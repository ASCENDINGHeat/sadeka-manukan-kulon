"use client";

import React from "react";
import { Info, Lock } from "lucide-react";
import { PageHeader } from "./PageHeader";

interface FormPageLayoutProps {
  backHref: string;
  backLabel: string;
  title: string;
  subtitle: string;
  sectionTitle: string;
  sectionHint?: string;
  guideTitle?: string;
  guideText: string;
  guideExtra?: React.ReactNode;
  children: React.ReactNode;
}

export function FormPageLayout({
  backHref,
  backLabel,
  title,
  subtitle,
  sectionTitle,
  sectionHint = "Tanda * menunjukkan kolom yang wajib diisi.",
  guideTitle = "Panduan pengisian",
  guideText,
  guideExtra,
  children,
}: FormPageLayoutProps) {
  return (
    <div className="space-y-6">
      <PageHeader
        backHref={backHref}
        backLabel={backLabel}
        title={title}
        subtitle={subtitle}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              {sectionTitle}
            </h2>
            {sectionHint && (
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                {sectionHint}
              </p>
            )}
          </div>
          {children}
        </div>

        <aside className="lg:col-span-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
            <Info className="h-4 w-4 text-[var(--text-secondary)] shrink-0" />
            <span>{guideTitle}</span>
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            {guideText}
          </p>
          {guideExtra}
          <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            <span>Hanya untuk pegawai internal</span>
          </div>
        </aside>
      </div>
    </div>
  );
}
