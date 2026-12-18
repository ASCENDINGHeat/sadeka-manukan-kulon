"use client";

import React, { useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import { RequiredLabel } from "@/components/common/RequiredLabel";

export interface PendudukOption {
  id: number;
  nikMasked: string;
  namaLengkap: string;
  alamat: string;
  rtRw: { rt: string; rw: string };
  statusPenduduk: string;
}

interface PendudukAutocompleteProps {
  label: string;
  required?: boolean;
  value: PendudukOption | null;
  onChange: (option: PendudukOption | null) => void;
  placeholder?: string;
}

export function PendudukAutocomplete({
  label,
  required = true,
  value,
  onChange,
  placeholder = "Ketik minimal 2 karakter nama atau NIK...",
}: PendudukAutocompleteProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PendudukOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/penduduk/lookup?q=${encodeURIComponent(trimmed)}&limit=8`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const json = await res.json();
        if (!cancelled) {
          setResults(json.data ?? []);
          setOpen(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  return (
    <div className="relative">
      <RequiredLabel required={required}>{label}</RequiredLabel>

      {value ? (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-2 text-sm">
          <div className="min-w-0">
            <p className="font-medium text-gray-900 truncate">
              {value.namaLengkap}
            </p>
            <p className="text-xs text-gray-600 truncate">
              NIK: {value.nikMasked} &bull; RT {value.rtRw.rt}/RW {value.rtRw.rw}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onChange(null);
              setQuery("");
              setResults([]);
            }}
            className="rounded p-1 text-gray-500 hover:bg-blue-100 hover:text-gray-800"
            aria-label="Hapus pilihan"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => results.length > 0 && setOpen(true)}
            placeholder={placeholder}
            className="w-full rounded-lg border border-gray-300 bg-white pl-9 pr-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />

          {open && query.trim().length >= 2 && (
            <div className="absolute z-30 mt-1 w-full rounded-lg border border-gray-200 bg-white shadow-lg max-h-56 overflow-y-auto">
              {loading ? (
                <p className="px-3 py-2.5 text-xs text-gray-500">Mencari penduduk...</p>
              ) : results.length === 0 ? (
                <p className="px-3 py-2.5 text-xs text-gray-500">
                  Penduduk tidak ditemukan. Pastikan sudah terdaftar di Data Penduduk.
                </p>
              ) : (
                results.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onChange(item);
                      setOpen(false);
                      setQuery("");
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-blue-50 border-b last:border-b-0 border-gray-100"
                  >
                    <p className="text-sm font-medium text-gray-900">
                      {item.namaLengkap}
                    </p>
                    <p className="text-xs text-gray-500">
                      {item.nikMasked} &bull; RT {item.rtRw.rt}/RW {item.rtRw.rw} &bull;{" "}
                      {item.statusPenduduk}
                    </p>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
