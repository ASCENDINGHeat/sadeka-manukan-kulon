"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { ConfirmDeleteModal } from "@/components/common/ConfirmDeleteModal";
import { PageHeader } from "@/components/common/PageHeader";
import { ModuleTabs } from "@/components/common/ModuleTabs";
import { StatusBadge } from "@/components/common/StatusBadge";
import type { JenisSurat, KategoriAsal, StatusSurat } from "@/components/surat/SuratForm";

interface SuratRow {
  id: number;
  jenis: JenisSurat;
  kategoriAsal: KategoriAsal;
  nomorSurat: string;
  tanggalSurat: string;
  pengirimAtauTujuan: string;
  perihal: string;
  status: StatusSurat;
  keterangan: string | null;
  _count: { dokumen: number };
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

const STATUS_LABELS: Record<StatusSurat, string> = {
  DITERIMA: "Diterima",
  DIPROSES: "Diproses",
  DRAF: "Draf",
  TERKIRIM: "Terkirim",
  DIARSIPKAN: "Diarsipkan",
};

function SuratContent() {
  const searchParams = useSearchParams();
  const initialTab: JenisSurat =
    searchParams.get("jenis") === "KELUAR" ? "KELUAR" : "MASUK";

  const [tab, setTab] = useState<JenisSurat>(initialTab);
  const [rows, setRows] = useState<SuratRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<SuratRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        jenis: tab,
        page: String(page),
        limit: "10",
      });
      if (q.trim()) params.set("q", q.trim());
      if (status) params.set("status", status);
      if (dateFrom) params.set("dateFrom", dateFrom);
      if (dateTo) params.set("dateTo", dateTo);

      const res = await fetch(`/api/surat?${params.toString()}`, {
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
  }, [tab, page, q, status, dateFrom, dateTo]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/surat/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const json = await res.json();
        setFeedback({
          type: "error",
          text: json?.error?.message || "Gagal menghapus surat.",
        });
        return;
      }
      setDeleteTarget(null);
      setFeedback({ type: "success", text: "Data surat berhasil dihapus." });
      await loadData();
    } finally {
      setDeleting(false);
    }
  }

  const columns: DataTableColumn<SuratRow>[] = [
    {
      key: "nomor",
      header: "No. Surat",
      render: (r) => (
        <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
          {r.nomorSurat}
        </span>
      ),
    },
    {
      key: "perihal",
      header: "Perihal",
      render: (r) => (
        <span className="font-semibold text-[var(--text-primary)]">
          {r.perihal}
        </span>
      ),
    },
    {
      key: "pihak",
      header: tab === "MASUK" ? "Pengirim" : "Tujuan",
      render: (r) => (
        <span className="text-[var(--text-secondary)]">
          {r.pengirimAtauTujuan}
        </span>
      ),
    },
    {
      key: "tanggal",
      header: "Tanggal",
      render: (r) => (
        <span className="text-[var(--text-secondary)] whitespace-nowrap">
          {formatDateID(r.tanggalSurat)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <StatusBadge
          label={STATUS_LABELS[r.status] ?? r.status}
          tone={
            r.status === "DIARSIPKAN" || r.status === "TERKIRIM"
              ? "success"
              : r.status === "DIPROSES"
              ? "warning"
              : "default"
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
            href={`/surat/${r.id}`}
            className="font-semibold text-[var(--text-primary)] hover:underline"
          >
            Detail
          </Link>
          <Link
            href={`/surat/${r.id}/edit`}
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
        title="Pengelolaan Surat"
        subtitle="Catat, telusuri, dan kelola arsip persuratan kelurahan."
        action={
          <Link href={`/surat/tambah?jenis=${tab}`} className="btn-primary">
            <Plus className="h-4 w-4" />
            <span>Tambah Surat</span>
          </Link>
        }
      />

      <ModuleTabs
        tabs={[
          { value: "MASUK", label: "Surat Masuk" },
          { value: "KELUAR", label: "Surat Keluar" },
        ]}
        active={tab}
        onChange={(next) => {
          setTab(next);
          setPage(1);
        }}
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
              placeholder="Cari nomor atau perihal..."
              className="input-field pl-9"
            />
          </div>
          <select
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
            }}
            className="input-field w-auto min-w-[140px]"
          >
            <option value="">Semua status</option>
            <option value="DITERIMA">Diterima</option>
            <option value="DIPROSES">Diproses</option>
            <option value="DRAF">Draf</option>
            <option value="TERKIRIM">Terkirim</option>
            <option value="DIARSIPKAN">Diarsipkan</option>
          </select>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setPage(1);
              setDateFrom(e.target.value);
            }}
            className="input-field w-auto"
            title="Tanggal mulai"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => {
              setPage(1);
              setDateTo(e.target.value);
            }}
            className="input-field w-auto"
            title="Tanggal akhir"
          />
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
        emptyMessage={`Belum ada data ${
          tab === "MASUK" ? "surat masuk" : "surat keluar"
        }.`}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Hapus surat ini?"
        itemName={deleteTarget?.nomorSurat ?? ""}
        description={
          deleteTarget
            ? `Surat “${deleteTarget.nomorSurat}” beserta lampiran PDF-nya akan dihapus secara permanen. Tindakan ini tidak dapat dibatalkan.`
            : undefined
        }
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}

export default function SuratPage() {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--text-muted)]">Memuat...</p>}>
      <SuratContent />
    </Suspense>
  );
}
