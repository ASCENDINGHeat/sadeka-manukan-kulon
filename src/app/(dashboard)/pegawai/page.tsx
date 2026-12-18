"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { ConfirmDeleteModal } from "@/components/common/ConfirmDeleteModal";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";

interface PegawaiRow {
  id: number;
  nip: string;
  nama: string;
  jabatan: string;
  penempatan: string | null;
  statusKepegawaian: "ASN" | "PPPK";
  statusAktif: "AKTIF" | "CUTI" | "NONAKTIF";
  emailDinas: string | null;
  noTelepon: string | null;
  _count?: { diklat: number; dokumen: number };
}

function maskPhone(phone: string | null): string {
  if (!phone) return "-";
  const digits = phone.replace(/\s+/g, "");
  if (digits.length <= 6) return digits;
  return `${digits.slice(0, 2)}•• •••• ${digits.slice(-4)}`;
}

export default function PegawaiPage() {
  const [rows, setRows] = useState<PegawaiRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [q, setQ] = useState("");
  const [statusKepegawaian, setStatusKepegawaian] = useState("");
  const [statusAktif, setStatusAktif] = useState("");

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<PegawaiRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
      });
      if (q.trim()) params.set("q", q.trim());
      if (statusKepegawaian) params.set("statusKepegawaian", statusKepegawaian);
      if (statusAktif) params.set("statusAktif", statusAktif);

      const res = await fetch(`/api/pegawai?${params.toString()}`, {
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
        text: err instanceof Error ? err.message : "Gagal memuat data pegawai.",
      });
    } finally {
      setLoading(false);
    }
  }, [page, q, statusKepegawaian, statusAktif]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/pegawai/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message ?? "Gagal menghapus pegawai.");
      }
      setDeleteTarget(null);
      setFeedback({ type: "success", text: "Data pegawai berhasil dihapus." });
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

  const columns: DataTableColumn<PegawaiRow>[] = [
    {
      key: "nip",
      header: "NIP",
      render: (r) => (
        <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
          {r.nip}
        </span>
      ),
    },
    {
      key: "nama",
      header: "Nama Pegawai",
      render: (r) => (
        <span className="font-semibold text-[var(--text-primary)]">{r.nama}</span>
      ),
    },
    {
      key: "jabatan",
      header: "Jabatan",
      render: (r) => (
        <span className="text-[var(--text-secondary)]">{r.jabatan}</span>
      ),
    },
    {
      key: "penempatan",
      header: "Penempatan",
      render: (r) => (
        <span className="text-[var(--text-secondary)]">
          {r.penempatan || "-"}
        </span>
      ),
    },
    {
      key: "noTelepon",
      header: "Nomor Telepon",
      render: (r) => (
        <span className="text-xs text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
          {maskPhone(r.noTelepon)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <StatusBadge
          label={
            r.statusAktif === "AKTIF"
              ? "Aktif"
              : r.statusAktif === "CUTI"
              ? "Cuti"
              : "Nonaktif"
          }
          tone={
            r.statusAktif === "AKTIF"
              ? "success"
              : r.statusAktif === "CUTI"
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
            href={`/pegawai/${r.id}`}
            className="font-semibold text-[var(--text-primary)] hover:underline"
          >
            Detail
          </Link>
          <Link
            href={`/pegawai/${r.id}/edit`}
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
        title="Data Pegawai"
        subtitle="Kelola profil, jabatan, dan penempatan pegawai kelurahan."
        action={
          <Link href="/pegawai/tambah" className="btn-primary">
            <Plus className="h-4 w-4" />
            <span>Tambah Pegawai</span>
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
              placeholder="Cari nama atau NIP..."
              className="input-field pl-9"
            />
          </div>
          <select
            value={statusKepegawaian}
            onChange={(e) => {
              setStatusKepegawaian(e.target.value);
              setPage(1);
            }}
            className="input-field w-auto min-w-[140px]"
          >
            <option value="">ASN &amp; PPPK</option>
            <option value="ASN">ASN</option>
            <option value="PPPK">PPPK</option>
          </select>
          <select
            value={statusAktif}
            onChange={(e) => {
              setStatusAktif(e.target.value);
              setPage(1);
            }}
            className="input-field w-auto min-w-[140px]"
          >
            <option value="">Semua status</option>
            <option value="AKTIF">Aktif</option>
            <option value="CUTI">Cuti</option>
            <option value="NONAKTIF">Nonaktif</option>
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
        emptyMessage="Belum ada data pegawai."
        page={page}
        limit={10}
        totalPages={totalPages}
        total={total}
        onPageChange={setPage}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Hapus data pegawai ini?"
        itemName={deleteTarget?.nama ?? ""}
        description={
          deleteTarget
            ? `“${deleteTarget.nama}” beserta seluruh riwayat diklat dan dokumennya akan dihapus. Tindakan ini tidak dapat dibatalkan.`
            : undefined
        }
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
