"use client";

import React from "react";
import { ChevronLeft, ChevronRight, Inbox } from "lucide-react";

export interface DataTableColumn<T> {
  key: string;
  header: string;
  className?: string;
  render: (row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  loading?: boolean;
  emptyMessage?: string;
  total?: number;
  page?: number;
  limit?: number;
  totalPages?: number;
  onPageChange?: (page: number) => void;
}

function getVisiblePages(current: number, total: number): number[] {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const start = Math.max(1, Math.min(current - 2, total - 4));
  return Array.from({ length: 5 }, (_, i) => start + i);
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading = false,
  emptyMessage = "Belum ada data untuk ditampilkan.",
  total,
  page = 1,
  limit = 10,
  totalPages = 1,
  onPageChange,
}: DataTableProps<T>) {
  const startIdx = total && total > 0 ? (page - 1) * limit + 1 : 0;
  const endIdx = total && total > 0 ? Math.min(startIdx + rows.length - 1, total) : 0;
  const visiblePages = getVisiblePages(page, Math.max(1, totalPages));

  return (
    <div className="surface-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-[var(--border-subtle)] text-sm">
          <thead className="bg-[var(--bg-subtle)]/80">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`px-4 py-3 text-left text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap ${
                    col.className ?? ""
                  }`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)] bg-[var(--bg-surface)]">
            {loading ? (
              Array.from({ length: 5 }).map((_, rowIdx) => (
                <tr key={`skeleton-${rowIdx}`}>
                  {columns.map((col, colIdx) => (
                    <td
                      key={`skeleton-${rowIdx}-${col.key}`}
                      className={`px-4 py-3.5 align-middle ${col.className ?? ""}`}
                    >
                      <div
                        className="skeleton-bar h-4"
                        style={{
                          width: `${
                            colIdx === 0
                              ? 72
                              : colIdx === columns.length - 1
                              ? 48
                              : 52 + ((rowIdx * 17 + colIdx * 23) % 35)
                          }%`,
                        }}
                      />
                    </td>
                  ))}
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-14 text-center"
                >
                  <div className="mx-auto flex flex-col items-center gap-2.5 max-w-xs">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-muted)]">
                      <Inbox className="h-4 w-4" />
                    </div>
                    <p className="text-sm text-[var(--text-muted)]">
                      {emptyMessage}
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={rowKey(row)}
                  className="hover:bg-[var(--bg-subtle)]/65 transition-colors"
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3.5 text-[var(--text-primary)] align-middle ${
                        col.className ?? ""
                      }`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {(total !== undefined || (onPageChange && totalPages > 1)) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-xs text-[var(--text-muted)]">
          <div className="tabular-nums">
            {total !== undefined ? (
              total > 0 ? (
                <span>
                  Menampilkan {startIdx}–{endIdx} dari {total.toLocaleString("id-ID")} data
                </span>
              ) : (
                <span>Menampilkan 0 data</span>
              )
            ) : null}
          </div>

          {onPageChange && totalPages >= 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => onPageChange(page - 1)}
                aria-label="Halaman sebelumnya"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:border-[var(--border-strong)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>

              {visiblePages.map((p) => {
                const isActive = p === page;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onPageChange(p)}
                    className={`inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-medium tabular-nums transition-colors ${
                      isActive
                        ? "text-[var(--brand-primary-text)]"
                        : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:border-[var(--border-strong)] cursor-pointer"
                    }`}
                    style={
                      isActive
                        ? { backgroundColor: "var(--brand-primary)" }
                        : undefined
                    }
                  >
                    {p}
                  </button>
                );
              })}

              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => onPageChange(page + 1)}
                aria-label="Halaman berikutnya"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:border-[var(--border-strong)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
