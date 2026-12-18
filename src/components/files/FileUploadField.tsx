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
  helperText = `Format yang didukung: PDF (maks. ${MAX_MB} MB)`,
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
      <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50/70 p-4">
        {file ? (
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <FileText className="h-5 w-5 text-blue-600 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {file.name}
                </p>
                <p className="text-xs text-gray-500">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClear}
              className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-200 hover:text-gray-700"
              aria-label="Hapus berkas"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <label className="flex flex-col items-center justify-center gap-1.5 cursor-pointer text-center">
            <Upload className="h-6 w-6 text-gray-400" />
            <span className="text-sm font-medium text-blue-700 hover:underline">
              Pilih berkas untuk diunggah
            </span>
            <span className="text-xs text-gray-500">{helperText}</span>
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
