"use client";

import React from "react";
import { AlertCircle } from "lucide-react";

interface ConfirmDeleteModalProps {
  open: boolean;
  title?: string;
  itemName: string;
  description?: string;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
}

export function ConfirmDeleteModal({
  open,
  title = "Hapus data ini?",
  itemName,
  description,
  loading = false,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-title"
    >
      <div className="dropdown-enter w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-xl">
        <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)]">
          <AlertCircle className="h-5 w-5" />
        </div>

        <h2
          id="confirm-delete-title"
          className="text-lg font-bold tracking-tight text-[var(--text-primary)]"
        >
          {title}
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          {description ?? (
            <>
              &ldquo;{itemName}&rdquo; akan dihapus dari daftar data. Tindakan ini
              tidak dapat dibatalkan.
            </>
          )}
        </p>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="btn-secondary"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="btn-primary"
          >
            {loading ? "Menghapus..." : "Ya, Hapus"}
          </button>
        </div>
      </div>
    </div>
  );
}
