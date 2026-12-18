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
import {
  KESEJAHTERAAN_STATUS_OPTIONS,
  KESEJAHTERAAN_TABS,
  type KategoriKesejahteraan,
  type StatusKesejahteraan,
} from "@/components/kesejahteraan/KesejahteraanForm";

interface RtRwItem {
  id: number;
  rt: string;
  rw: string;
}

interface KesejahteraanRow {
  id: number;
  kodeData: string;
  pendudukId: number;
  kategori: KategoriKesejahteraan;
  status: StatusKesejahteraan;
  tanggalPendataan: string;
  usiaBulan: number | null;
  usiaKehamilanMinggu: number | null;
  jenjangTerakhir: string | null;
  catatan: string | null;
  penduduk: {
    id: number;
    nik: string;
    namaLengkap: string;
    alamat: string;
    rtRw: RtRwItem;
  };
}

function isKategori(v: string | null): v is KategoriKesejahteraan {
  return (
    v === "STUNTING" ||
    v === "IBU_HAMIL" ||
    v === "RUTILAHU" ||
    v === "PUTUS_SEKOLAH"
  );
}

function KesejahteraanContent() {
  const searchParams = useSearchParams();
  const paramKat = searchParams.get("kategori");
  const [activeTab, setActiveTab] = useState<KategoriKesejahteraan>(
    isKategori(paramKat) ? paramKat : "STUNTING"
  );
  const [rows, setRows] = useState<KesejahteraanRow[]>([]);
  const [rtRwList, setRtRwList] = useState<RtRwItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [rtRwFilter, setRtRwFilter] = useState("");

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<KesejahteraanRow | null>(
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
        kategori: activeTab,
        page: String(page),
        limit: "10",
      });
      if (q.trim()) params.set("q", q.trim());
      if (statusFilter) params.set("status", statusFilter);
      if (rtRwFilter) params.set("rtRwId", rtRwFilter);

      const res = await fetch(`/api/kesejahteraan?${params.toString()}`, {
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
            : "Gagal memuat data kesejahteraan.",
      });
    } finally {
      setLoading(false);
    }
  }, [activeTab, page, q, statusFilter, rtRwFilter]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/kesejahteraan/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message ?? "Gagal menghapus data.");
      }
      setDeleteTarget(null);
      setFeedback({
        type: "success",
        text: "Data kesejahteraan berhasil dihapus.",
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

  const programColumn: DataTableColumn<KesejahteraanRow> =
    activeTab === "STUNTING"
      ? {
          key: "usiaBulan",
          header: "Usia",
          render: (r) => (
            <span className="text-[var(--text-secondary)]">
              {r.usiaBulan !== null ? `${r.usiaBulan} bulan` : "-"}
            </span>
          ),
        }
      : activeTab === "IBU_HAMIL"
      ? {
          key: "usiaKehamilanMinggu",
          header: "Usia Kehamilan",
          render: (r) => (
            <span className="text-[var(--text-secondary)]">
              {r.usiaKehamilanMinggu !== null
                ? `${r.usiaKehamilanMinggu} minggu`
                : "-"}
            </span>
          ),
        }
      : activeTab === "PUTUS_SEKOLAH"
      ? {
          key: "jenjangTerakhir",
          header: "Jenjang Terakhir",
          render: (r) => (
            <span className="text-[var(--text-secondary)]">
              {r.jenjangTerakhir ?? "-"}
            </span>
          ),
        }
      : {
          key: "alamat",
          header: "Alamat",
          render: (r) => (
            <span className="text-[var(--text-secondary)] line-clamp-1 max-w-xs">
              {r.penduduk.alamat}
            </span>
          ),
        };

  const nameHeader =
    activeTab === "STUNTING"
      ? "Nama Anak"
      : activeTab === "IBU_HAMIL"
      ? "Nama Ibu"
      : "Nama Warga";

  const columns: DataTableColumn<KesejahteraanRow>[] = [
    {
      key: "kodeData",
      header: "ID Data",
      render: (r) => (
        <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
          {r.kodeData}
        </span>
      ),
    },
    {
      key: "penduduk",
      header: nameHeader,
      render: (r) => (
        <span className="font-semibold text-[var(--text-primary)]">
          {r.penduduk.namaLengkap}
        </span>
      ),
    },
    programColumn,
    {
      key: "rtrw",
      header: "RT / RW",
      render: (r) => (
        <span className="text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
          {r.penduduk.rtRw.rt} / {r.penduduk.rtRw.rw}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <StatusBadge
          label={
            KESEJAHTERAAN_STATUS_OPTIONS.find((s) => s.value === r.status)
              ?.label ?? r.status
          }
          tone={
            r.status === "SELESAI"
              ? "success"
              : r.status === "BELUM_DITANGANI"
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
            href={`/kesejahteraan/${r.id}`}
            className="font-semibold text-[var(--text-primary)] hover:underline"
          >
            Detail
          </Link>
          <Link
            href={`/kesejahteraan/${r.id}/edit`}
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
        title="Data Kesejahteraan"
        subtitle="Pantau pendataan dan tindak lanjut program kesejahteraan warga."
        action={
          <Link
            href={`/kesejahteraan/tambah?kategori=${activeTab}`}
            className="btn-primary"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Data</span>
          </Link>
        }
      />

      <ModuleTabs
        tabs={KESEJAHTERAAN_TABS}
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
              placeholder="Cari ID atau nama..."
              className="input-field pl-9"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="input-field w-auto min-w-[140px]"
          >
            <option value="">Semua status</option>
            {KESEJAHTERAAN_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <select
            value={rtRwFilter}
            onChange={(e) => {
              setRtRwFilter(e.target.value);
              setPage(1);
            }}
            className="input-field w-auto min-w-[130px]"
          >
            <option value="">Semua RW</option>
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
        emptyMessage="Belum ada data pada kategori ini."
        page={page}
        limit={10}
        totalPages={totalPages}
        total={total}
        onPageChange={setPage}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Hapus data kesejahteraan ini?"
        itemName={deleteTarget?.kodeData ?? ""}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}

export default function KesejahteraanPage() {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--text-muted)]">Memuat...</p>}>
      <KesejahteraanContent />
    </Suspense>
  );
}
