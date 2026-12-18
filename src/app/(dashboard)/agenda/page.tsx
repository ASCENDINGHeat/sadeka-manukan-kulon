"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { ConfirmDeleteModal } from "@/components/common/ConfirmDeleteModal";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";

interface AgendaRow {
  id: number;
  kodeAgenda: string;
  kategori: "KELURAHAN" | "PKK";
  namaKegiatan: string;
  tanggal: string;
  jam: string;
  lokasi: string | null;
  pic: string;
  peserta: string | null;
  status: "TERJADWAL" | "SELESAI" | "DIBATALKAN";
  catatan: string | null;
}

function formatDateID(iso: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(String(iso).slice(0, 10) + "T00:00:00"));
  } catch {
    return String(iso).slice(0, 10);
  }
}

export default function AgendaPage() {
  const [rows, setRows] = useState<AgendaRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [q, setQ] = useState("");
  const [kategori, setKategori] = useState("");
  const [status, setStatus] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<AgendaRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
      });
      if (q.trim()) params.set("q", q.trim());
      if (kategori) params.set("kategori", kategori);
      if (status) params.set("status", status);

      const res = await fetch(`/api/agenda?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const json = await res.json();
      setRows(json.data ?? []);
      setTotal(json.meta?.total ?? 0);
      setTotalPages(json.meta?.totalPages ?? 1);
    } finally {
      setLoading(false);
    }
  }, [page, q, kategori, status]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/agenda/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const json = await res.json();
        setFeedback({
          type: "error",
          text: json?.error?.message || "Gagal menghapus agenda.",
        });
        return;
      }
      setDeleteTarget(null);
      setFeedback({ type: "success", text: "Agenda berhasil dihapus." });
      await loadData();
    } finally {
      setDeleting(false);
    }
  }

  const columns: DataTableColumn<AgendaRow>[] = [
    {
      key: "kode",
      header: "ID Agenda",
      render: (r) => (
        <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
          {r.kodeAgenda}
        </span>
      ),
    },
    {
      key: "nama",
      header: "Nama Kegiatan",
      render: (r) => (
        <span className="font-semibold text-[var(--text-primary)]">
          {r.namaKegiatan}
        </span>
      ),
    },
    {
      key: "tanggal",
      header: "Tanggal",
      render: (r) => (
        <span className="text-[var(--text-secondary)] whitespace-nowrap">
          {formatDateID(r.tanggal)}
        </span>
      ),
    },
    {
      key: "waktu",
      header: "Waktu",
      render: (r) => (
        <span className="text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
          {r.jam} WIB
        </span>
      ),
    },
    {
      key: "lokasi",
      header: "Lokasi",
      render: (r) => (
        <span className="text-[var(--text-secondary)]">{r.lokasi || "-"}</span>
      ),
    },
    {
      key: "kategori",
      header: "Kategori",
      render: (r) => (
        <span className="text-[var(--text-secondary)]">
          {r.kategori === "KELURAHAN" ? "Kelurahan" : "PKK"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <StatusBadge
          label={
            r.status === "TERJADWAL"
              ? "Terjadwal"
              : r.status === "SELESAI"
              ? "Selesai"
              : "Dibatalkan"
          }
          tone={
            r.status === "TERJADWAL"
              ? "warning"
              : r.status === "SELESAI"
              ? "success"
              : "danger"
          }
        />
      ),
    },
    {
      key: "aksi",
      header: "Aksi",
      render: (r) => (
        <div className="flex items-center gap-3 text-xs">
          <Link
            href={`/agenda/${r.id}`}
            className="font-semibold text-[var(--text-primary)] hover:underline"
          >
            Detail
          </Link>
          <Link
            href={`/agenda/${r.id}/edit`}
            className="font-semibold text-[var(--text-primary)] hover:underline"
          >
            Edit
          </Link>
          <button
            type="button"
            onClick={() => setDeleteTarget(r)}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            Hapus
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="SEKRETARIAT"
        title="Agenda Kegiatan"
        subtitle="Kelola jadwal kegiatan, rapat, dan pelayanan kelurahan."
        action={
          <Link href="/agenda/tambah" className="btn-primary">
            <Plus className="h-4 w-4" />
            <span>Tambah Agenda</span>
          </Link>
        }
      />

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)]"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
            <input
              type="text"
              value={q}
              onChange={(e) => {
                setPage(1);
                setQ(e.target.value);
              }}
              placeholder="Cari nama kegiatan..."
              className="input-field pl-9"
            />
          </div>
          <select
            value={kategori}
            onChange={(e) => {
              setPage(1);
              setKategori(e.target.value);
            }}
            className="input-field w-auto min-w-[140px]"
          >
            <option value="">Semua kategori</option>
            <option value="KELURAHAN">Kelurahan</option>
            <option value="PKK">PKK</option>
          </select>
          <select
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
            }}
            className="input-field w-auto min-w-[140px]"
          >
            <option value="">Semua status</option>
            <option value="TERJADWAL">Terjadwal</option>
            <option value="SELESAI">Selesai</option>
            <option value="DIBATALKAN">Dibatalkan</option>
          </select>
        </div>

        <p className="text-xs text-[var(--text-muted)] tabular-nums">
          {total.toLocaleString("id-ID")} data tercatat
        </p>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(r) => r.id}
        loading={loading}
        total={total}
        page={page}
        limit={10}
        totalPages={totalPages}
        onPageChange={setPage}
        emptyMessage="Belum ada agenda kegiatan."
      />

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Hapus agenda ini?"
        itemName={deleteTarget?.namaKegiatan ?? ""}
        description={
          deleteTarget
            ? `“${deleteTarget.namaKegiatan}” akan dihapus dari daftar agenda. Tindakan ini tidak dapat dibatalkan.`
            : undefined
        }
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
