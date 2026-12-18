"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Eye, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { RequiredLabel } from "@/components/common/RequiredLabel";
import { ConfirmDeleteModal } from "@/components/common/ConfirmDeleteModal";
import {
  PendudukAutocomplete,
  type PendudukOption,
} from "@/components/penduduk/PendudukAutocomplete";

type KategoriKesejahteraan =
  | "STUNTING"
  | "IBU_HAMIL"
  | "RUTILAHU"
  | "PUTUS_SEKOLAH";

type StatusKesejahteraan =
  | "BELUM_DITANGANI"
  | "PEMANTAUAN"
  | "TINDAK_LANJUT"
  | "DIAJUKAN"
  | "VERIFIKASI"
  | "PENDAMPINGAN"
  | "SELESAI";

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
    nik: string; // masked
    namaLengkap: string; // masked initials
    alamat: string;
    rtRw: RtRwItem;
  };
}

const KATEGORI_TABS: { key: KategoriKesejahteraan; label: string }[] = [
  { key: "STUNTING", label: "Stunting" },
  { key: "IBU_HAMIL", label: "Ibu Hamil" },
  { key: "RUTILAHU", label: "Rutilahu" },
  { key: "PUTUS_SEKOLAH", label: "Putus Sekolah" },
];

const STATUS_OPTIONS: { value: StatusKesejahteraan; label: string }[] = [
  { value: "BELUM_DITANGANI", label: "Belum Ditangani" },
  { value: "PEMANTAUAN", label: "Pemantauan" },
  { value: "TINDAK_LANJUT", label: "Tindak Lanjut" },
  { value: "DIAJUKAN", label: "Diajukan" },
  { value: "VERIFIKASI", label: "Verifikasi" },
  { value: "PENDAMPINGAN", label: "Pendampingan" },
  { value: "SELESAI", label: "Selesai" },
];

const STATUS_BADGE: Record<StatusKesejahteraan, string> = {
  BELUM_DITANGANI: "bg-red-100 text-red-800",
  PEMANTAUAN: "bg-blue-100 text-blue-800",
  TINDAK_LANJUT: "bg-amber-100 text-amber-800",
  DIAJUKAN: "bg-indigo-100 text-indigo-800",
  VERIFIKASI: "bg-purple-100 text-purple-800",
  PENDAMPINGAN: "bg-cyan-100 text-cyan-800",
  SELESAI: "bg-emerald-100 text-emerald-800",
};

export default function KesejahteraanPage() {
  const [activeTab, setActiveTab] = useState<KategoriKesejahteraan>("STUNTING");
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

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [selectedPenduduk, setSelectedPenduduk] =
    useState<PendudukOption | null>(null);
  const [form, setForm] = useState({
    kategori: "STUNTING" as KategoriKesejahteraan,
    status: "PEMANTAUAN" as StatusKesejahteraan,
    tanggalPendataan: new Date().toISOString().slice(0, 10),
    usiaBulan: "",
    usiaKehamilanMinggu: "",
    jenjangTerakhir: "",
    catatan: "",
  });
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<KesejahteraanRow | null>(null);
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
        text: err instanceof Error ? err.message : "Gagal memuat data kesejahteraan.",
      });
    } finally {
      setLoading(false);
    }
  }, [activeTab, page, q, statusFilter, rtRwFilter]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  function openCreate() {
    setEditingId(null);
    setSelectedPenduduk(null);
    setForm({
      kategori: activeTab,
      status: "PEMANTAUAN",
      tanggalPendataan: new Date().toISOString().slice(0, 10),
      usiaBulan: "",
      usiaKehamilanMinggu: "",
      jenjangTerakhir: "",
      catatan: "",
    });
    setModalOpen(true);
  }

  async function openEdit(row: KesejahteraanRow) {
    setFeedback(null);
    try {
      const res = await fetch(`/api/kesejahteraan/${row.id}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Gagal memuat detail.");
      const d = json.data;
      setEditingId(row.id);
      setSelectedPenduduk({
        id: d.penduduk.id,
        nikMasked: `**** **** **** ${String(d.penduduk.nik).slice(-4)}`,
        namaLengkap: d.penduduk.namaLengkap,
        alamat: d.penduduk.alamat,
        rtRw: d.penduduk.rtRw,
        statusPenduduk: d.penduduk.statusPenduduk,
      });
      setForm({
        kategori: d.kategori,
        status: d.status,
        tanggalPendataan: String(d.tanggalPendataan).slice(0, 10),
        usiaBulan: d.usiaBulan !== null ? String(d.usiaBulan) : "",
        usiaKehamilanMinggu:
          d.usiaKehamilanMinggu !== null ? String(d.usiaKehamilanMinggu) : "",
        jenjangTerakhir: d.jenjangTerakhir ?? "",
        catatan: d.catatan ?? "",
      });
      setModalOpen(true);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal memuat data.",
      });
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPenduduk) {
      setFeedback({
        type: "error",
        text: "Penduduk wajib dipilih dari Data Penduduk.",
      });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const url = editingId
        ? `/api/kesejahteraan/${editingId}`
        : "/api/kesejahteraan";
      const method = editingId ? "PATCH" : "POST";

      const payload = {
        pendudukId: selectedPenduduk.id,
        kategori: form.kategori,
        status: form.status,
        tanggalPendataan: form.tanggalPendataan,
        usiaBulan: form.kategori === "STUNTING" ? form.usiaBulan : null,
        usiaKehamilanMinggu:
          form.kategori === "IBU_HAMIL" ? form.usiaKehamilanMinggu : null,
        jenjangTerakhir:
          form.kategori === "PUTUS_SEKOLAH" ? form.jenjangTerakhir : null,
        catatan: form.catatan,
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message ?? "Gagal menyimpan data.");
      }

      setModalOpen(false);
      setFeedback({
        type: "success",
        text: editingId
          ? "Data kesejahteraan berhasil diperbarui."
          : "Data kesejahteraan berhasil ditambahkan.",
      });
      fetchList();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Terjadi kesalahan.",
      });
    } finally {
      setSaving(false);
    }
  }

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
          header: "Usia Balita",
          render: (r) =>
            r.usiaBulan !== null ? `${r.usiaBulan} bulan` : "-",
        }
      : activeTab === "IBU_HAMIL"
        ? {
            key: "usiaKehamilanMinggu",
            header: "Usia Kehamilan",
            render: (r) =>
              r.usiaKehamilanMinggu !== null
                ? `${r.usiaKehamilanMinggu} minggu`
                : "-",
          }
        : activeTab === "PUTUS_SEKOLAH"
          ? {
              key: "jenjangTerakhir",
              header: "Jenjang Terakhir",
              render: (r) => r.jenjangTerakhir ?? "-",
            }
          : {
              key: "alamat",
              header: "Alamat",
              render: (r) => (
                <span className="text-xs text-gray-600 line-clamp-1 max-w-xs">
                  {r.penduduk.alamat}
                </span>
              ),
            };

  const columns: DataTableColumn<KesejahteraanRow>[] = [
    {
      key: "kodeData",
      header: "Kode",
      render: (r) => (
        <span className="font-mono text-xs font-semibold text-gray-800">
          {r.kodeData}
        </span>
      ),
    },
    {
      key: "penduduk",
      header: "Penduduk (Inisial)",
      render: (r) => (
        <div>
          <p className="font-medium text-gray-900">{r.penduduk.namaLengkap}</p>
          <p className="text-xs font-mono text-gray-500">{r.penduduk.nik}</p>
        </div>
      ),
    },
    {
      key: "rtrw",
      header: "RT/RW",
      render: (r) => (
        <span className="text-xs text-gray-700">
          RT {r.penduduk.rtRw.rt}/RW {r.penduduk.rtRw.rw}
        </span>
      ),
    },
    programColumn,
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE[r.status]}`}
        >
          {STATUS_OPTIONS.find((s) => s.value === r.status)?.label ?? r.status}
        </span>
      ),
    },
    {
      key: "aksi",
      header: "Aksi",
      className: "text-right",
      render: (r) => (
        <div className="flex items-center justify-end gap-1">
          <Link
            href={`/kesejahteraan/${r.id}`}
            className="rounded-lg p-1.5 text-blue-600 hover:bg-blue-50"
            title="Lihat Detail Lengkap"
          >
            <Eye className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => openEdit(r)}
            className="rounded-lg p-1.5 text-gray-600 hover:bg-gray-100"
            title="Edit"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(r)}
            className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
            title="Hapus"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Data Kesejahteraan
          </h1>
          <p className="text-sm text-gray-600 mt-0.5">
            Pendataan program kesejahteraan sosial terhubung langsung ke Data Penduduk (nama disamarkan menjadi inisial pada daftar).
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
        >
          <Plus className="h-4 w-4" />
          Tambah Data
        </button>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-2">
        {KATEGORI_TABS.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setActiveTab(tab.key);
                setPage(1);
              }}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                active
                  ? "bg-blue-700 text-white"
                  : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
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

      {/* Filters */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Cari kode data, nama penduduk, atau NIK..."
              className="w-full rounded-lg border border-gray-300 pl-9 pr-3 py-2 text-sm"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">Semua Status</option>
            {STATUS_OPTIONS.map((opt) => (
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
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">Semua RT/RW</option>
            {rtRwList.map((item) => (
              <option key={item.id} value={item.id}>
                RT {item.rt} / RW {item.rw}
              </option>
            ))}
          </select>
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(r) => r.id}
        loading={loading}
        emptyMessage="Belum ada data pada kategori ini."
        page={page}
        totalPages={totalPages}
        total={total}
        onPageChange={setPage}
      />

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="w-full max-w-xl rounded-2xl bg-white shadow-xl my-8">
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
              <h2 className="text-lg font-bold text-gray-900">
                {editingId
                  ? "Edit Data Kesejahteraan"
                  : "Tambah Data Kesejahteraan"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <PendudukAutocomplete
                label="Penduduk Terkait"
                required
                value={selectedPenduduk}
                onChange={setSelectedPenduduk}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <RequiredLabel required>Kategori Program</RequiredLabel>
                  <select
                    value={form.kategori}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        kategori: e.target.value as KategoriKesejahteraan,
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
                  >
                    {KATEGORI_TABS.map((t) => (
                      <option key={t.key} value={t.key}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <RequiredLabel required>Status Penanganan</RequiredLabel>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as StatusKesejahteraan,
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <RequiredLabel required>Tanggal Pendataan</RequiredLabel>
                  <input
                    type="date"
                    required
                    value={form.tanggalPendataan}
                    onChange={(e) =>
                      setForm({ ...form, tanggalPendataan: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>

                {form.kategori === "STUNTING" && (
                  <div>
                    <RequiredLabel>Usia Balita (Bulan)</RequiredLabel>
                    <input
                      type="number"
                      min={0}
                      max={120}
                      value={form.usiaBulan}
                      onChange={(e) =>
                        setForm({ ...form, usiaBulan: e.target.value })
                      }
                      placeholder="Contoh: 24"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    />
                  </div>
                )}

                {form.kategori === "IBU_HAMIL" && (
                  <div>
                    <RequiredLabel>Usia Kehamilan (Minggu)</RequiredLabel>
                    <input
                      type="number"
                      min={1}
                      max={45}
                      value={form.usiaKehamilanMinggu}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          usiaKehamilanMinggu: e.target.value,
                        })
                      }
                      placeholder="Contoh: 20"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    />
                  </div>
                )}

                {form.kategori === "PUTUS_SEKOLAH" && (
                  <div>
                    <RequiredLabel>Jenjang Pendidikan Terakhir</RequiredLabel>
                    <input
                      type="text"
                      value={form.jenjangTerakhir}
                      onChange={(e) =>
                        setForm({ ...form, jenjangTerakhir: e.target.value })
                      }
                      placeholder="SD / SMP / SMA"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    />
                  </div>
                )}
              </div>

              <div>
                <RequiredLabel>Catatan / Tindak Lanjut</RequiredLabel>
                <textarea
                  rows={3}
                  value={form.catatan}
                  onChange={(e) => setForm({ ...form, catatan: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Hapus Data Kesejahteraan"
        itemName={deleteTarget?.kodeData ?? ""}
        description={`Yakin ingin menghapus data kesejahteraan kode "${deleteTarget?.kodeData}"?`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
