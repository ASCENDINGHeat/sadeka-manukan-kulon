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
import type {
  JenisInfrastruktur,
  KondisiInfrastruktur,
} from "@/components/infrastruktur/InfrastrukturForm";

interface RtRwItem {
  id: number;
  rt: string;
  rw: string;
}

interface InfrastrukturRow {
  id: number;
  kodeAset: string;
  jenis: JenisInfrastruktur;
  namaAset: string;
  alamat: string;
  rtRwId: number;
  rtRw: RtRwItem;
  latitude: number | null;
  longitude: number | null;
  kondisi: KondisiInfrastruktur;
  penanggungJawab: string | null;
  _count?: { dokumen: number };
}

const KONDISI_LABEL: Record<KondisiInfrastruktur, string> = {
  BAIK: "Baik",
  PEMELIHARAAN: "Pemeliharaan",
  PERLU_PERBAIKAN: "Perlu Perbaikan",
};

function isJenis(v: string | null): v is JenisInfrastruktur {
  return v === "SALURAN" || v === "PJU" || v === "CCTV";
}

function InfrastrukturContent() {
  const searchParams = useSearchParams();
  const paramJenis = searchParams.get("jenis");
  const [activeTab, setActiveTab] = useState<JenisInfrastruktur>(
    isJenis(paramJenis) ? paramJenis : "SALURAN"
  );
  const [rows, setRows] = useState<InfrastrukturRow[]>([]);
  const [rtRwList, setRtRwList] = useState<RtRwItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [q, setQ] = useState("");
  const [kondisi, setKondisi] = useState("");
  const [rtRwId, setRtRwId] = useState("");

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<InfrastrukturRow | null>(
    null
  );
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
        jenis: activeTab,
        page: String(page),
        limit: "10",
      });
      if (q.trim()) params.set("q", q.trim());
      if (kondisi) params.set("kondisi", kondisi);
      if (rtRwId) params.set("rtRwId", rtRwId);

      const res = await fetch(`/api/infrastruktur?${params.toString()}`, {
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
        text:
          err instanceof Error
            ? err.message
            : "Gagal memuat data infrastruktur.",
      });
    } finally {
      setLoading(false);
    }
  }, [activeTab, page, q, kondisi, rtRwId]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/infrastruktur/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message ?? "Gagal menghapus aset.");
      }
      setDeleteTarget(null);
      setFeedback({
        type: "success",
        text: "Data infrastruktur berhasil dihapus.",
      });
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

  const assetNameHeader =
    activeTab === "SALURAN"
      ? "Nama Saluran"
      : activeTab === "PJU"
      ? "Nama PJU"
      : "Nama CCTV";

  const columns: DataTableColumn<InfrastrukturRow>[] = [
    {
      key: "kodeAset",
      header: "ID Aset",
      render: (r) => (
        <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
          {r.kodeAset}
        </span>
      ),
    },
    {
      key: "namaAset",
      header: assetNameHeader,
      render: (r) => (
        <span className="font-semibold text-[var(--text-primary)]">
          {r.namaAset}
        </span>
      ),
    },
    {
      key: "alamat",
      header: "Lokasi",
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
      key: "kondisi",
      header: "Kondisi",
      render: (r) => (
        <StatusBadge
          label={KONDISI_LABEL[r.kondisi]}
          tone={
            r.kondisi === "BAIK"
              ? "success"
              : r.kondisi === "PEMELIHARAAN"
              ? "warning"
              : "danger"
          }
        />
      ),
    },
    {
      key: "koordinat",
      header: "Titik Peta",
      render: (r) => (
        <StatusBadge
          label={
            r.latitude !== null && r.longitude !== null
              ? "Tersedia"
              : "Belum diisi"
          }
          tone={
            r.latitude !== null && r.longitude !== null ? "success" : "default"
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
            href={`/infrastruktur/${r.id}`}
            className="font-semibold text-[var(--text-primary)] hover:underline"
          >
            Detail
          </Link>
          <Link
            href={`/infrastruktur/${r.id}/edit`}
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
        eyebrow="KETENTERAMAN, KETERTIBAN, DAN PEMBANGUNAN"
        title="Data Infrastruktur"
        subtitle="Inventarisasi aset lingkungan, kondisi, dan titik lokasi infrastruktur."
        action={
          <Link
            href={`/infrastruktur/tambah?jenis=${activeTab}`}
            className="btn-primary"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Infrastruktur</span>
          </Link>
        }
      />

      <ModuleTabs
        tabs={[
          { value: "SALURAN", label: "Saluran" },
          { value: "PJU", label: "PJU" },
          { value: "CCTV", label: "CCTV" },
        ]}
        active={activeTab}
        onChange={(next) => {
          setActiveTab(next);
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
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Cari nama aset atau lokasi..."
              className="input-field pl-9"
            />
          </div>
          <select
            value={kondisi}
            onChange={(e) => {
              setKondisi(e.target.value);
              setPage(1);
            }}
            className="input-field w-auto min-w-[140px]"
          >
            <option value="">Semua kondisi</option>
            <option value="BAIK">Baik</option>
            <option value="PEMELIHARAAN">Pemeliharaan</option>
            <option value="PERLU_PERBAIKAN">Perlu Perbaikan</option>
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
        emptyMessage="Belum ada data infrastruktur pada kategori ini."
        page={page}
        limit={10}
        totalPages={totalPages}
        total={total}
        onPageChange={setPage}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Hapus aset ini?"
        itemName={deleteTarget?.namaAset ?? ""}
        description={
          deleteTarget
            ? `Aset “${deleteTarget.namaAset}” (${deleteTarget.kodeAset}) beserta dokumentasinya akan dihapus secara permanen.`
            : undefined
        }
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}

export default function InfrastrukturPage() {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--text-muted)]">Memuat...</p>}>
      <InfrastrukturContent />
    </Suspense>
  );
}
