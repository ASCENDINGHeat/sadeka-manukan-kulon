"use client";

import React, { useRef, useState } from "react";
import { Upload, FileText, X } from "lucide-react";
import { RequiredLabel } from "@/components/common/RequiredLabel";

const MAX_MB = 10;
const MAX_BYTES = MAX_MB * 1024 * 1024;

interface FileUploadFieldProps {
  label: string;
  required?: boolean;
  accept?: string;
  helperText?: string;
  file: File | null;
  onChange: (file: File | null) => void;
}

export function FileUploadField({
  label,
  required = false,
  accept = "application/pdf",
  helperText = `Pilih berkas PDF (maks. ${MAX_MB} MB)`,
  file,
  onChange,
}: FileUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleSelect(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    const selected = e.target.files?.[0] ?? null;
    if (!selected) {
      onChange(null);
      return;
    }

    if (selected.size > MAX_BYTES) {
      setError(`Ukuran berkas melebihi batas maksimal ${MAX_MB} MB.`);
      e.target.value = "";
      onChange(null);
      return;
    }

    onChange(selected);
  }

  function handleClear() {
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
    onChange(null);
  }

  return (
    <div>
      <RequiredLabel required={required}>{label}</RequiredLabel>
      <div className="rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 py-3.5 transition-colors hover:border-[var(--brand-primary)]">
        {file ? (
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <FileText className="h-4 w-4 text-[var(--text-primary)] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                  {file.name}
                </p>
                <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClear}
              className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
              aria-label="Hapus berkas"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className="text-xs text-[var(--text-muted)] truncate">
              {helperText}
            </span>
            <Upload className="h-4 w-4 text-[var(--text-secondary)] shrink-0" />
            <input
              ref={inputRef}
              type="file"
              accept={accept}
              onChange={handleSelect}
              className="hidden"
            />
          </label>
        )}
      </div>
      {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
    </div>
  );
}
