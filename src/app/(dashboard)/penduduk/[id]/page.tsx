"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, History, RefreshCw, X } from "lucide-react";
import { RequiredLabel } from "@/components/common/RequiredLabel";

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
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [statusBaru, setStatusBaru] = useState<StatusPenduduk>("TETAP");
  const [keterangan, setKeterangan] = useState("");
  const [saving, setSaving] = useState(false);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/penduduk/${params.id}`, { cache: "no-store" });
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
      setFeedback({ type: "success", text: "Status penduduk berhasil diperbarui." });
      await loadDetail();
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-gray-500">Memuat detail penduduk...</p>;
  }

  if (!data) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-red-600">Data penduduk tidak ditemukan.</p>
        <Link href="/penduduk" className="text-sm text-blue-700 hover:underline">
          &larr; Kembali ke Data Penduduk
        </Link>
      </div>
    );
  }

  const skawTotal =
    data._count.skawPewaris + data._count.skawPemohon + data._count.ahliWarisList;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/penduduk"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Data Penduduk
        </Link>

        <button
          type="button"
          onClick={() => {
            setStatusBaru(data.statusPenduduk);
            setKeterangan("");
            setStatusModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          <RefreshCw className="h-4 w-4" />
          Ubah Status Penduduk
        </button>
      </div>

      {feedback && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Biodata Card */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 pb-4">
          <div>
            <p className="text-xs font-mono text-gray-500">NIK: {data.nik}</p>
            <h2 className="text-xl font-bold text-gray-900">{data.namaLengkap}</h2>
          </div>
          <span className="inline-flex rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800">
            Status: {data.statusPenduduk}
          </span>
        </div>

        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-sm">
          <div>
            <dt className="text-xs text-gray-500">Tempat, Tanggal Lahir</dt>
            <dd className="font-medium text-gray-900">
              {data.tempatLahir}, {String(data.tanggalLahir).slice(0, 10)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-gray-500">Jenis Kelamin</dt>
            <dd className="font-medium text-gray-900">
              {data.jenisKelamin === "L" ? "Laki-laki" : "Perempuan"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-gray-500">Wilayah</dt>
            <dd className="font-medium text-gray-900">
              RT {data.rtRw.rt} / RW {data.rtRw.rw}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs text-gray-500">Alamat</dt>
            <dd className="font-medium text-gray-900">{data.alamat}</dd>
          </div>
          <div>
            <dt className="text-xs text-gray-500">Keterkaitan Modul</dt>
            <dd className="font-medium text-gray-900">
              {skawTotal} SKAW &bull; {data._count.kesejahteraan} Kesejahteraan
            </dd>
          </div>
        </dl>
      </div>

      {/* Status History Timeline */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-gray-500" />
          <h3 className="text-base font-semibold text-gray-900">
            Riwayat Perubahan Status
          </h3>
        </div>

        {data.statusHistory.length === 0 ? (
          <p className="text-sm text-gray-500">
            Belum ada riwayat perubahan status penduduk.
          </p>
        ) : (
          <ol className="space-y-3 border-l-2 border-gray-200 pl-4">
            {data.statusHistory.map((item) => (
              <li key={item.id} className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-semibold text-gray-900">
                    {item.statusLama} &rarr; {item.statusBaru}
                  </span>
                  <span className="text-xs text-gray-500">
                    {new Date(item.changedAt).toLocaleString("id-ID")}
                  </span>
                </div>
                {item.keterangan && (
                  <p className="text-xs text-gray-700">{item.keterangan}</p>
                )}
                {item.changedBy && (
                  <p className="text-[11px] text-gray-500">
                    Diubah oleh: {item.changedBy.namaLengkap}
                  </p>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>

      {statusModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white shadow-xl border border-gray-200 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h3 className="text-base font-semibold text-gray-900">
                Ubah Status Penduduk
              </h3>
              <button
                type="button"
                onClick={() => setStatusModalOpen(false)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleStatusSubmit} className="p-5 space-y-4">
              <div>
                <RequiredLabel htmlFor="statusBaru">Status Baru</RequiredLabel>
                <select
                  id="statusBaru"
                  value={statusBaru}
                  onChange={(e) =>
                    setStatusBaru(e.target.value as StatusPenduduk)
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="TETAP">Tetap</option>
                  <option value="SEMENTARA">Sementara</option>
                  <option value="PINDAH">Pindah</option>
                  <option value="MENINGGAL">Meninggal</option>
                </select>
              </div>
              <div>
                <RequiredLabel htmlFor="ketStatus" required={false}>
                  Keterangan Perubahan
                </RequiredLabel>
                <textarea
                  id="ketStatus"
                  rows={3}
                  value={keterangan}
                  onChange={(e) => setKeterangan(e.target.value)}
                  placeholder="Contoh: Pindah domisili sesuai surat pindah..."
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setStatusModalOpen(false)}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                >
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
