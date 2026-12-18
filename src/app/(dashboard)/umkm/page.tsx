"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { ConfirmDeleteModal } from "@/components/common/ConfirmDeleteModal";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { JENIS_USAHA_PRESETS } from "@/components/umkm/UmkmForm";

interface RtRwItem {
  id: number;
  rt: string;
  rw: string;
}

interface UmkmRow {
  id: number;
  kodeUmkm: string;
  namaUsaha: string;
  pemilik: string;
  jenisUsaha: string;
  nib: string | null;
  noKontak: string | null;
  status: "AKTIF" | "NONAKTIF";
  alamat: string;
  rtRwId: number;
  rtRw: RtRwItem;
}

function maskPhone(phone: string | null): string {
  if (!phone) return "-";
  const digits = phone.replace(/\s+/g, "");
  if (digits.length <= 6) return digits;
  return `${digits.slice(0, 2)}•• •••• ${digits.slice(-4)}`;
}

export default function UmkmPage() {
  const [rows, setRows] = useState<UmkmRow[]>([]);
  const [rtRwList, setRtRwList] = useState<RtRwItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [q, setQ] = useState("");
  const [jenisUsaha, setJenisUsaha] = useState("");
  const [status, setStatus] = useState("");
  const [rtRwId, setRtRwId] = useState("");

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<UmkmRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetch("/api/master/rtrw", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.data) setRtRwList(json.data);
      })
      .catch(() => {});
  }, []);

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
      });
      if (q.trim()) params.set("q", q.trim());
      if (jenisUsaha) params.set("jenisUsaha", jenisUsaha);
      if (status) params.set("status", status);
      if (rtRwId) params.set("rtRwId", rtRwId);

      const res = await fetch(`/api/umkm?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Gagal memuat data.");

      setRows(json.data ?? []);
      setTotal(json.meta?.total ?? 0);
      setTotalPages(json.meta?.totalPages ?? 1);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal memuat data UMKM.",
      });
    } finally {
      setLoading(false);
    }
  }, [page, q, jenisUsaha, status, rtRwId]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/umkm/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message ?? "Gagal menghapus UMKM.");
      }
      setDeleteTarget(null);
      setFeedback({ type: "success", text: "Data UMKM berhasil dihapus." });
      fetchList();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Terjadi kesalahan.",
      });
    } finally {
      setDeleting(false);
    }
  }

  const columns: DataTableColumn<UmkmRow>[] = [
    {
      key: "kodeUmkm",
      header: "ID UMKM",
      render: (r) => (
        <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
          {r.kodeUmkm}
        </span>
      ),
    },
    {
      key: "namaUsaha",
      header: "Nama Usaha",
      render: (r) => (
        <span className="font-semibold text-[var(--text-primary)]">
          {r.namaUsaha}
        </span>
      ),
    },
    {
      key: "pemilik",
      header: "Pemilik",
      render: (r) => (
        <span className="text-[var(--text-secondary)]">{r.pemilik}</span>
      ),
    },
    {
      key: "jenisUsaha",
      header: "Jenis Usaha",
      render: (r) => (
        <span className="text-[var(--text-secondary)]">{r.jenisUsaha}</span>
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
      key: "noKontak",
      header: "Nomor Telepon",
      render: (r) => (
        <span className="text-xs text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
          {maskPhone(r.noKontak)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <StatusBadge
          label={r.status === "AKTIF" ? "Aktif" : "Nonaktif"}
          tone={r.status === "AKTIF" ? "success" : "danger"}
        />
      ),
    },
    {
      key: "aksi",
      header: "Aksi",
      render: (r) => (
        <div className="flex items-center gap-3 text-xs">
          <Link
            href={`/umkm/${r.id}`}
            className="font-semibold text-[var(--text-primary)] hover:underline"
          >
            Detail
          </Link>
          <Link
            href={`/umkm/${r.id}/edit`}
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
        eyebrow="KESEJAHTERAAN RAKYAT DAN PEREKONOMIAN"
        title="Data UMKM"
        subtitle="Kelola profil usaha, kategori, dan status UMKM di wilayah kelurahan."
        action={
          <Link href="/umkm/tambah" className="btn-primary">
            <Plus className="h-4 w-4" />
            <span>Tambah UMKM</span>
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
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Cari nama usaha atau pemilik..."
              className="input-field pl-9"
            />
          </div>
          <select
            value={jenisUsaha}
            onChange={(e) => {
              setJenisUsaha(e.target.value);
              setPage(1);
            }}
            className="input-field w-auto min-w-[140px]"
          >
            <option value="">Semua kategori</option>
            {JENIS_USAHA_PRESETS.map((j) => (
              <option key={j} value={j}>
                {j}
              </option>
            ))}
          </select>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="input-field w-auto min-w-[130px]"
          >
            <option value="">Semua status</option>
            <option value="AKTIF">Aktif</option>
            <option value="NONAKTIF">Nonaktif</option>
          </select>
          <select
            value={rtRwId}
            onChange={(e) => {
              setRtRwId(e.target.value);
              setPage(1);
            }}
            className="input-field w-auto min-w-[130px]"
          >
            <option value="">Semua RT/RW</option>
            {rtRwList.map((item) => (
              <option key={item.id} value={item.id}>
                RT {item.rt} / RW {item.rw}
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
        emptyMessage="Belum ada data UMKM."
        page={page}
        limit={10}
        totalPages={totalPages}
        total={total}
        onPageChange={setPage}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Hapus data UMKM ini?"
        itemName={deleteTarget?.namaUsaha ?? ""}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
