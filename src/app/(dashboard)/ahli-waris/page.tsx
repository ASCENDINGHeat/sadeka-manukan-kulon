"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Eye, Plus, Search, Trash2, X } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { RequiredLabel } from "@/components/common/RequiredLabel";
import { ConfirmDeleteModal } from "@/components/common/ConfirmDeleteModal";
import {
  PendudukAutocomplete,
  type PendudukOption,
} from "@/components/penduduk/PendudukAutocomplete";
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

interface HeirDraft {
  penduduk: PendudukOption | null;
  hubungan: string;
}

const STAGE_BADGE: Record<SkawStage, string> = {
  DITERIMA_PELAYANAN: "bg-slate-100 text-slate-800",
  VERIFIKASI_PELAYANAN: "bg-blue-100 text-blue-800",
  PERLU_REVISI: "bg-red-100 text-red-800",
  MENUNGGU_TTD_SEKRETARIS: "bg-amber-100 text-amber-800",
  DIKIRIM_KE_KECAMATAN: "bg-indigo-100 text-indigo-800",
  DIPROSES_KECAMATAN: "bg-purple-100 text-purple-800",
  SELESAI_DI_KELURAHAN: "bg-emerald-100 text-emerald-800",
};

export default function AhliWarisPage() {
  const [rows, setRows] = useState<SkawRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");

  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  // Create modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [pewaris, setPewaris] = useState<PendudukOption | null>(null);
  const [pemohon, setPemohon] = useState<PendudukOption | null>(null);
  const [hubunganPemohon, setHubunganPemohon] = useState("");
  const [tanggalPengajuan, setTanggalPengajuan] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [nomorSurat, setNomorSurat] = useState("");
  const [catatan, setCatatan] = useState("");
  const [heirs, setHeirs] = useState<HeirDraft[]>([{ penduduk: null, hubungan: "" }]);
  const [saving, setSaving] = useState(false);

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

  function resetCreateForm() {
    setPewaris(null);
    setPemohon(null);
    setHubunganPemohon("");
    setTanggalPengajuan(new Date().toISOString().slice(0, 10));
    setNomorSurat("");
    setCatatan("");
    setHeirs([{ penduduk: null, hubungan: "" }]);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);

    if (!pewaris || !pemohon) {
      setFeedback({
        type: "error",
        text: "Pewaris dan pemohon wajib dipilih dari Data Penduduk.",
      });
      return;
    }

    const validHeirs = heirs
      .filter((h) => h.penduduk && h.hubungan.trim())
      .map((h) => ({
        pendudukId: h.penduduk!.id,
        hubungan: h.hubungan.trim(),
      }));

    if (validHeirs.length === 0) {
      setFeedback({
        type: "error",
        text: "Minimal 1 ahli waris dari Data Penduduk wajib diisi lengkap.",
      });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/skaw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pewarisId: pewaris.id,
          pemohonId: pemohon.id,
          hubunganPemohon,
          tanggalPengajuan,
          nomorSurat,
          catatan,
          ahliWaris: validHeirs,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: json?.error?.message || "Gagal membuat pengajuan SKAW.",
        });
        return;
      }

      setCreateOpen(false);
      resetCreateForm();
      setFeedback({ type: "success", text: "Pengajuan SKAW berhasil dibuat." });
      await loadData();
    } finally {
      setSaving(false);
    }
  }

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
        <div>
          <p className="font-mono text-xs font-semibold text-gray-900">
            {r.nomorPengajuan}
          </p>
          <p className="text-[11px] text-gray-500">
            {String(r.tanggalPengajuan).slice(0, 10)}
          </p>
        </div>
      ),
    },
    {
      key: "pewaris",
      header: "Pewaris & Pemohon",
      render: (r) => (
        <div>
          <p className="font-medium text-gray-900">Pewaris: {r.pewaris.namaLengkap}</p>
          <p className="text-xs text-gray-500">Pemohon: {r.pemohon.namaLengkap}</p>
        </div>
      ),
    },
    {
      key: "ringkasan",
      header: "Ahli Waris / Berkas",
      render: (r) => (
        <span className="text-xs text-gray-700">
          {r._count.ahliWaris} ahli waris &bull; {r._count.dokumen} berkas
        </span>
      ),
    },
    {
      key: "tahap",
      header: "Tahap Terkini",
      render: (r) => (
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
            STAGE_BADGE[r.statusTerkini]
          }`}
        >
          {SKAW_STAGE_LABELS[r.statusTerkini]}
        </span>
      ),
    },
    {
      key: "aksi",
      header: "Aksi",
      className: "text-right",
      render: (r) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <Link
            href={`/ahli-waris/${r.id}`}
            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
          >
            <Eye className="h-3.5 w-3.5" />
            Tracking
          </Link>
          <button
            type="button"
            onClick={() => setDeleteTarget(r)}
            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Hapus
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            Surat Keterangan Ahli Waris (SKAW)
          </h2>
          <p className="text-sm text-gray-600">
            Pengajuan terhubung ke Data Penduduk dengan tracking 6 tahap
            Kelurahan–Kecamatan.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            resetCreateForm();
            setCreateOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" />
          Pengajuan SKAW Baru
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

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
            placeholder="Cari no. pengajuan, nama pewaris, atau pemohon..."
            className="w-full rounded-lg border border-gray-300 bg-white pl-9 pr-3 py-2 text-sm"
          />
        </div>

        <select
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700"
        >
          <option value="">Semua Tahap</option>
          {SKAW_STAGES.map((stage) => (
            <option key={stage} value={stage}>
              {SKAW_STAGE_LABELS[stage]}
            </option>
          ))}
        </select>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(r) => r.id}
        loading={loading}
        total={total}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        emptyMessage="Belum ada pengajuan SKAW."
      />

      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl rounded-xl bg-white shadow-xl border border-gray-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 sticky top-0 bg-white z-10">
              <h3 className="text-base font-semibold text-gray-900">
                Pengajuan SKAW Baru
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-5 space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <PendudukAutocomplete
                  label="Pewaris (Almarhum/Almarhumah)"
                  value={pewaris}
                  onChange={setPewaris}
                />
                <PendudukAutocomplete
                  label="Pemohon"
                  value={pemohon}
                  onChange={setPemohon}
                />
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <RequiredLabel htmlFor="hubunganPemohon">
                    Hubungan Pemohon
                  </RequiredLabel>
                  <input
                    id="hubunganPemohon"
                    required
                    placeholder="Contoh: Anak Kandung"
                    value={hubunganPemohon}
                    onChange={(e) => setHubunganPemohon(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <RequiredLabel htmlFor="tglPengajuan">
                    Tanggal Pengajuan
                  </RequiredLabel>
                  <input
                    id="tglPengajuan"
                    type="date"
                    required
                    value={tanggalPengajuan}
                    onChange={(e) => setTanggalPengajuan(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <RequiredLabel htmlFor="nomorSuratSkaw" required={false}>
                    Nomor Surat (Opsional)
                  </RequiredLabel>
                  <input
                    id="nomorSuratSkaw"
                    value={nomorSurat}
                    onChange={(e) => setNomorSurat(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-3 rounded-lg border border-gray-200 bg-gray-50/70 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-gray-900">
                    Daftar Ahli Waris <span className="text-red-600">*</span>
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setHeirs((prev) => [...prev, { penduduk: null, hubungan: "" }])
                    }
                    className="text-xs font-medium text-blue-700 hover:underline"
                  >
                    + Tambah Ahli Waris
                  </button>
                </div>

                {heirs.map((heir, idx) => (
                  <div
                    key={idx}
                    className="grid sm:grid-cols-12 gap-2.5 items-end bg-white p-3 rounded-lg border border-gray-200"
                  >
                    <div className="sm:col-span-7">
                      <PendudukAutocomplete
                        label={`Ahli Waris #${idx + 1}`}
                        value={heir.penduduk}
                        onChange={(opt) =>
                          setHeirs((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, penduduk: opt } : item
                            )
                          )
                        }
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <RequiredLabel>Hubungan</RequiredLabel>
                      <input
                        required
                        placeholder="Istri / Anak Kandung"
                        value={heir.hubungan}
                        onChange={(e) =>
                          setHeirs((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, hubungan: e.target.value }
                                : item
                            )
                          )
                        }
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      {heirs.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setHeirs((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                          aria-label="Hapus baris ahli waris"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <RequiredLabel htmlFor="catatanSkaw" required={false}>
                  Catatan
                </RequiredLabel>
                <textarea
                  id="catatanSkaw"
                  rows={2}
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Simpan Pengajuan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Hapus Pengajuan SKAW"
        itemName={deleteTarget?.nomorPengajuan ?? ""}
        description="Seluruh riwayat tracking dan berkas lampiran SKAW ini akan ikut terhapus."
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
