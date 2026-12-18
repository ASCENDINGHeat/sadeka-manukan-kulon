"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { ConfirmDeleteModal } from "@/components/common/ConfirmDeleteModal";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";

interface RtRwItem {
  id: number;
  rt: string;
  rw: string;
}

interface PendudukRow {
  id: number;
  nik: string;
  namaLengkap: string;
  tempatLahir: string;
  tanggalLahir: string;
  jenisKelamin: "L" | "P";
  alamat: string;
  rtRwId: number;
  rtRw: RtRwItem;
  statusPenduduk: "TETAP" | "SEMENTARA" | "PINDAH" | "MENINGGAL";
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

const STATUS_LABELS: Record<PendudukRow["statusPenduduk"], string> = {
  TETAP: "Aktif",
  SEMENTARA: "Sementara",
  PINDAH: "Pindah",
  MENINGGAL: "Meninggal",
};

export default function PendudukPage() {
  const [rows, setRows] = useState<PendudukRow[]>([]);
  const [rtRwList, setRtRwList] = useState<RtRwItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [jenisKelamin, setJenisKelamin] = useState("");
  const [rtRwId, setRtRwId] = useState("");

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<PendudukRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetch("/api/master/rtrw", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.data) setRtRwList(json.data);
      })
      .catch(() => {});
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
      });
      if (q.trim()) params.set("q", q.trim());
      if (status) params.set("status", status);
      if (jenisKelamin) params.set("jenisKelamin", jenisKelamin);
      if (rtRwId) params.set("rtRwId", rtRwId);

      const res = await fetch(`/api/penduduk?${params.toString()}`, {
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
  }, [page, q, status, jenisKelamin, rtRwId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/penduduk/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: json?.error?.message || "Gagal menghapus data penduduk.",
        });
        setDeleteTarget(null);
        return;
      }
      setDeleteTarget(null);
      setFeedback({ type: "success", text: "Data penduduk berhasil dihapus." });
      await loadData();
    } finally {
      setDeleting(false);
    }
  }

  const columns: DataTableColumn<PendudukRow>[] = [
    {
      key: "nik",
      header: "NIK",
      render: (r) => (
        <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
          {r.nik}
        </span>
      ),
    },
    {
      key: "nama",
      header: "Nama Penduduk",
      render: (r) => (
        <span className="font-semibold text-[var(--text-primary)]">
          {r.namaLengkap}
        </span>
      ),
    },
    {
      key: "alamat",
      header: "Alamat",
      render: (r) => (
        <span className="text-[var(--text-secondary)] line-clamp-1">
          {r.alamat}
        </span>
      ),
    },
    {
      key: "rtrw",
      header: "RT / RW",
      render: (r) => (
        <span className="text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
          {r.rtRw.rt} / {r.rtRw.rw}
        </span>
      ),
    },
    {
      key: "jk",
      header: "Jenis Kelamin",
      render: (r) => (
        <span className="text-[var(--text-secondary)]">
          {r.jenisKelamin === "L" ? "Laki-laki" : "Perempuan"}
        </span>
      ),
    },
    {
      key: "tglLahir",
      header: "Tanggal Lahir",
      render: (r) => (
        <span className="text-[var(--text-secondary)] whitespace-nowrap">
          {formatDateID(r.tanggalLahir)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <StatusBadge
          label={STATUS_LABELS[r.statusPenduduk] ?? r.statusPenduduk}
          tone={
            r.statusPenduduk === "TETAP"
              ? "success"
              : r.statusPenduduk === "PINDAH" || r.statusPenduduk === "SEMENTARA"
              ? "warning"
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
            href={`/penduduk/${r.id}`}
            className="font-semibold text-[var(--text-primary)] hover:underline"
          >
            Detail
          </Link>
          <Link
            href={`/penduduk/${r.id}/edit`}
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
        eyebrow="PEMERINTAHAN DAN PELAYANAN PUBLIK"
        title="Data Penduduk"
        subtitle="Telusuri dan perbarui data administrasi penduduk kelurahan."
        action={
          <Link href="/penduduk/tambah" className="btn-primary">
            <Plus className="h-4 w-4" />
            <span>Tambah Penduduk</span>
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
              placeholder="Cari nama atau NIK..."
              className="input-field pl-9"
            />
          </div>

          <select
            value={rtRwId}
            onChange={(e) => {
              setPage(1);
              setRtRwId(e.target.value);
            }}
            className="input-field w-auto min-w-[140px]"
          >
            <option value="">Semua RT/RW</option>
            {rtRwList.map((item) => (
              <option key={item.id} value={item.id}>
                RT {item.rt} / RW {item.rw}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
            }}
            className="input-field w-auto min-w-[130px]"
          >
            <option value="">Semua status</option>
            <option value="TETAP">Tetap</option>
            <option value="SEMENTARA">Sementara</option>
            <option value="PINDAH">Pindah</option>
            <option value="MENINGGAL">Meninggal</option>
          </select>

          <select
            value={jenisKelamin}
            onChange={(e) => {
              setPage(1);
              setJenisKelamin(e.target.value);
            }}
            className="input-field w-auto min-w-[130px]"
          >
            <option value="">Semua gender</option>
            <option value="L">Laki-laki</option>
            <option value="P">Perempuan</option>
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
        emptyMessage="Belum ada data penduduk."
      />

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Hapus data penduduk ini?"
        itemName={deleteTarget?.namaLengkap ?? ""}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
