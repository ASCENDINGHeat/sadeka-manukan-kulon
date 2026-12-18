"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { ConfirmDeleteModal } from "@/components/common/ConfirmDeleteModal";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { SKAW_STAGE_LABELS, SKAW_STAGES, type SkawStage } from "@/lib/skaw";

interface SkawRow {
  id: number;
  nomorPengajuan: string;
  nomorSurat: string | null;
  tanggalPengajuan: string;
  statusTerkini: SkawStage;
  pewaris: { id: number; namaLengkap: string };
  pemohon: { id: number; namaLengkap: string };
  _count: { ahliWaris: number; dokumen: number };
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

export default function AhliWarisPage() {
  const [rows, setRows] = useState<SkawRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<SkawRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
      });
      if (q.trim()) params.set("q", q.trim());
      if (status) params.set("status", status);

      const res = await fetch(`/api/skaw?${params.toString()}`, {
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
  }, [page, q, status]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/skaw/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const json = await res.json();
        setFeedback({
          type: "error",
          text: json?.error?.message || "Gagal menghapus SKAW.",
        });
        return;
      }
      setDeleteTarget(null);
      setFeedback({ type: "success", text: "Pengajuan SKAW berhasil dihapus." });
      await loadData();
    } finally {
      setDeleting(false);
    }
  }

  const columns: DataTableColumn<SkawRow>[] = [
    {
      key: "nomor",
      header: "No. Pengajuan",
      render: (r) => (
        <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
          {r.nomorPengajuan}
        </span>
      ),
    },
    {
      key: "pemohon",
      header: "Nama Pemohon",
      render: (r) => (
        <span className="font-semibold text-[var(--text-primary)]">
          {r.pemohon.namaLengkap}
        </span>
      ),
    },
    {
      key: "pewaris",
      header: "Nama Pewaris",
      render: (r) => (
        <span className="text-[var(--text-secondary)]">
          {r.pewaris.namaLengkap}
        </span>
      ),
    },
    {
      key: "tanggal",
      header: "Tanggal Pengajuan",
      render: (r) => (
        <span className="text-[var(--text-secondary)] whitespace-nowrap">
          {formatDateID(r.tanggalPengajuan)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status Proses",
      render: (r) => (
        <StatusBadge
          label={SKAW_STAGE_LABELS[r.statusTerkini]}
          tone={
            r.statusTerkini === "SELESAI_DI_KELURAHAN"
              ? "success"
              : r.statusTerkini === "PERLU_REVISI"
              ? "danger"
              : "warning"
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
            href={`/ahli-waris/${r.id}`}
            className="font-semibold text-[var(--text-primary)] hover:underline"
          >
            Tracking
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
        eyebrow="PEMERINTAHAN DAN PELAYANAN PUBLIK"
        title="Surat Keterangan Ahli Waris"
        subtitle="Kelola pengajuan, verifikasi berkas, dan pantau penerbitan surat."
        action={
          <Link href="/ahli-waris/tambah" className="btn-primary">
            <Plus className="h-4 w-4" />
            <span>Tambah Pengajuan</span>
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
              placeholder="Cari nomor atau pemohon..."
              className="input-field pl-9"
            />
          </div>

          <select
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
            }}
            className="input-field w-auto min-w-[160px]"
          >
            <option value="">Semua status</option>
            {SKAW_STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {SKAW_STAGE_LABELS[stage]}
              </option>
            ))}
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
        emptyMessage="Belum ada pengajuan SKAW."
      />

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Hapus pengajuan ini?"
        itemName={deleteTarget?.nomorPengajuan ?? ""}
        description={
          deleteTarget
            ? `Pengajuan “${deleteTarget.nomorPengajuan}” beserta riwayat tracking dan berkas lampirannya akan dihapus permanen.`
            : undefined
        }
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
