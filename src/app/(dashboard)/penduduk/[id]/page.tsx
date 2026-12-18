"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { History, Pencil, RefreshCw, X } from "lucide-react";
import { RequiredLabel } from "@/components/common/RequiredLabel";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";

type StatusPenduduk = "TETAP" | "SEMENTARA" | "PINDAH" | "MENINGGAL";

interface StatusHistoryItem {
  id: number;
  statusLama: StatusPenduduk;
  statusBaru: StatusPenduduk;
  keterangan: string | null;
  changedAt: string;
  changedBy: { id: number; namaLengkap: string; username: string } | null;
}

interface PendudukDetail {
  id: number;
  nik: string;
  namaLengkap: string;
  tempatLahir: string;
  tanggalLahir: string;
  jenisKelamin: "L" | "P";
  alamat: string;
  rtRw: { rt: string; rw: string };
  statusPenduduk: StatusPenduduk;
  statusHistory: StatusHistoryItem[];
  _count: {
    kesejahteraan: number;
    skawPewaris: number;
    skawPemohon: number;
    ahliWarisList: number;
  };
}

export default function PendudukDetailPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<PendudukDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [statusBaru, setStatusBaru] = useState<StatusPenduduk>("TETAP");
  const [keterangan, setKeterangan] = useState("");
  const [saving, setSaving] = useState(false);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/penduduk/${params.id}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        setData(null);
        return;
      }
      const json = await res.json();
      setData(json.data);
      setStatusBaru(json.data.statusPenduduk);
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  async function handleStatusSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/penduduk/${params.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ statusBaru, keterangan }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: json?.error?.message || "Gagal memperbarui status penduduk.",
        });
        return;
      }
      setStatusModalOpen(false);
      setKeterangan("");
      setFeedback({
        type: "success",
        text: "Status penduduk berhasil diperbarui.",
      });
      await loadDetail();
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <p className="text-sm text-[var(--text-muted)]">
        Memuat detail penduduk...
      </p>
    );
  }
  if (!data) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-red-600">Data penduduk tidak ditemukan.</p>
        <Link
          href="/penduduk"
          className="text-sm font-medium text-[var(--text-primary)] underline"
        >
          Kembali ke Data Penduduk
        </Link>
      </div>
    );
  }

  const skawTotal =
    data._count.skawPewaris +
    data._count.skawPemohon +
    data._count.ahliWarisList;

  return (
    <div className="space-y-6">
      <PageHeader
        backHref="/penduduk"
        backLabel="Data Penduduk"
        title={data.namaLengkap}
        subtitle={`NIK ${data.nik}`}
        action={
          <div className="flex items-center gap-2">
            <Link href={`/penduduk/${data.id}/edit`} className="btn-secondary">
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit Data</span>
            </Link>
            <button
              type="button"
              onClick={() => {
                setStatusBaru(data.statusPenduduk);
                setKeterangan("");
                setStatusModalOpen(true);
              }}
              className="btn-primary"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Ubah Status</span>
            </button>
          </div>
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Rincian identitas
            </h2>
            <StatusBadge
              label={data.statusPenduduk}
              tone={
                data.statusPenduduk === "TETAP"
                  ? "success"
                  : data.statusPenduduk === "MENINGGAL"
                  ? "danger"
                  : "warning"
              }
            />
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-y-5 gap-x-8 text-sm">
            <div>
              <dt className="text-xs text-[var(--text-muted)]">
                Tempat, tanggal lahir
              </dt>
              <dd className="mt-1 font-semibold text-[var(--text-primary)]">
                {data.tempatLahir}, {String(data.tanggalLahir).slice(0, 10)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--text-muted)]">Jenis kelamin</dt>
              <dd className="mt-1 font-semibold text-[var(--text-primary)]">
                {data.jenisKelamin === "L" ? "Laki-laki" : "Perempuan"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--text-muted)]">Wilayah</dt>
              <dd className="mt-1 font-semibold text-[var(--text-primary)]">
                RT {data.rtRw.rt} / RW {data.rtRw.rw}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--text-muted)]">
                Keterkaitan modul
              </dt>
              <dd className="mt-1 font-semibold text-[var(--text-primary)]">
                {skawTotal} SKAW · {data._count.kesejahteraan} Kesejahteraan
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-[var(--text-muted)]">Alamat</dt>
              <dd className="mt-1 font-semibold text-[var(--text-primary)]">
                {data.alamat}
              </dd>
            </div>
          </dl>
        </div>

        <aside className="lg:col-span-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[var(--text-secondary)]" />
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Riwayat perubahan status
            </h2>
          </div>

          {data.statusHistory.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">
              Belum ada riwayat perubahan status penduduk.
            </p>
          ) : (
            <ol className="space-y-4 border-l border-[var(--border-subtle)] pl-4">
              {data.statusHistory.map((item) => (
                <li key={item.id} className="space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[var(--text-primary)]">
                      {item.statusLama} → {item.statusBaru}
                    </span>
                    <span className="text-[var(--text-muted)] tabular-nums">
                      {new Date(item.changedAt).toLocaleString("id-ID")}
                    </span>
                  </div>
                  {item.keterangan && (
                    <p className="text-xs text-[var(--text-secondary)]">
                      {item.keterangan}
                    </p>
                  )}
                  {item.changedBy && (
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Oleh: {item.changedBy.namaLengkap}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          )}
        </aside>
      </div>

      {statusModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-subtle)]">
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                Ubah Status Penduduk
              </h3>
              <button
                type="button"
                onClick={() => setStatusModalOpen(false)}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleStatusSubmit} className="p-6 space-y-4">
              <div>
                <RequiredLabel htmlFor="statusBaru">Status baru</RequiredLabel>
                <select
                  id="statusBaru"
                  value={statusBaru}
                  onChange={(e) =>
                    setStatusBaru(e.target.value as StatusPenduduk)
                  }
                  className="input-field"
                >
                  <option value="TETAP">Tetap</option>
                  <option value="SEMENTARA">Sementara</option>
                  <option value="PINDAH">Pindah</option>
                  <option value="MENINGGAL">Meninggal</option>
                </select>
              </div>
              <div>
                <RequiredLabel htmlFor="ketStatus" required={false}>
                  Keterangan perubahan
                </RequiredLabel>
                <textarea
                  id="ketStatus"
                  rows={3}
                  value={keterangan}
                  onChange={(e) => setKeterangan(e.target.value)}
                  placeholder="Contoh: Pindah domisili sesuai surat pindah..."
                  className="input-field"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setStatusModalOpen(false)}
                  className="btn-secondary"
                >
                  Batal
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? "Menyimpan..." : "Simpan Status"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
