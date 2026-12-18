"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Eye, MapPin, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { RequiredLabel } from "@/components/common/RequiredLabel";
import { ConfirmDeleteModal } from "@/components/common/ConfirmDeleteModal";

type JenisInfrastruktur = "SALURAN" | "PJU" | "CCTV";
type KondisiInfrastruktur = "BAIK" | "PEMELIHARAAN" | "PERLU_PERBAIKAN";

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
  noTelpPic: string | null;
  panjangMeter: number | null;
  lebarMeter: number | null;
  tanggalPengadaan: string | null;
  tanggalPemeriksaan: string | null;
  catatan: string | null;
  _count?: { dokumen: number };
}

const JENIS_TABS: { key: JenisInfrastruktur; label: string }[] = [
  { key: "SALURAN", label: "Saluran" },
  { key: "PJU", label: "PJU" },
  { key: "CCTV", label: "CCTV" },
];

const KONDISI_BADGE: Record<KondisiInfrastruktur, string> = {
  BAIK: "bg-emerald-100 text-emerald-800",
  PEMELIHARAAN: "bg-amber-100 text-amber-800",
  PERLU_PERBAIKAN: "bg-red-100 text-red-800",
};

const KONDISI_LABEL: Record<KondisiInfrastruktur, string> = {
  BAIK: "Baik",
  PEMELIHARAAN: "Pemeliharaan",
  PERLU_PERBAIKAN: "Perlu Perbaikan",
};

const EMPTY_FORM = {
  jenis: "SALURAN" as JenisInfrastruktur,
  namaAset: "",
  alamat: "",
  rtRwId: "",
  latitude: "",
  longitude: "",
  kondisi: "BAIK" as KondisiInfrastruktur,
  penanggungJawab: "",
  noTelpPic: "",
  panjangMeter: "",
  lebarMeter: "",
  tanggalPengadaan: "",
  tanggalPemeriksaan: "",
  catatan: "",
};

export default function InfrastrukturPage() {
  const [activeTab, setActiveTab] = useState<JenisInfrastruktur>("SALURAN");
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

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<InfrastrukturRow | null>(null);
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
        text: err instanceof Error ? err.message : "Gagal memuat data infrastruktur.",
      });
    } finally {
      setLoading(false);
    }
  }, [activeTab, page, q, kondisi, rtRwId]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  function openCreate() {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      jenis: activeTab,
      rtRwId: rtRwList[0] ? String(rtRwList[0].id) : "",
    });
    setModalOpen(true);
  }

  function openEdit(row: InfrastrukturRow) {
    setEditingId(row.id);
    setForm({
      jenis: row.jenis,
      namaAset: row.namaAset,
      alamat: row.alamat,
      rtRwId: String(row.rtRwId),
      latitude: row.latitude !== null ? String(row.latitude) : "",
      longitude: row.longitude !== null ? String(row.longitude) : "",
      kondisi: row.kondisi,
      penanggungJawab: row.penanggungJawab ?? "",
      noTelpPic: row.noTelpPic ?? "",
      panjangMeter: row.panjangMeter !== null ? String(row.panjangMeter) : "",
      lebarMeter: row.lebarMeter !== null ? String(row.lebarMeter) : "",
      tanggalPengadaan: row.tanggalPengadaan
        ? String(row.tanggalPengadaan).slice(0, 10)
        : "",
      tanggalPemeriksaan: row.tanggalPemeriksaan
        ? String(row.tanggalPemeriksaan).slice(0, 10)
        : "",
      catatan: row.catatan ?? "",
    });
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const url = editingId
        ? `/api/infrastruktur/${editingId}`
        : "/api/infrastruktur";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          rtRwId: Number(form.rtRwId),
          panjangMeter: form.jenis === "SALURAN" ? form.panjangMeter : null,
          lebarMeter: form.jenis === "SALURAN" ? form.lebarMeter : null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message ?? "Gagal menyimpan data aset.");
      }

      setModalOpen(false);
      setFeedback({
        type: "success",
        text: editingId
          ? "Data infrastruktur berhasil diperbarui."
          : "Data infrastruktur berhasil ditambahkan.",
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

  const columns: DataTableColumn<InfrastrukturRow>[] = [
    {
      key: "kodeAset",
      header: "Kode Aset",
      render: (r) => (
        <span className="font-mono text-xs font-semibold text-gray-800">
          {r.kodeAset}
        </span>
      ),
    },
    {
      key: "namaAset",
      header: "Nama Aset & Lokasi",
      render: (r) => (
        <div>
          <p className="font-medium text-gray-900">{r.namaAset}</p>
          <p className="text-xs text-gray-500">
            {r.alamat} &bull; RT {r.rtRw.rt}/RW {r.rtRw.rw}
          </p>
        </div>
      ),
    },
    {
      key: "koordinat",
      header: "Koordinat",
      render: (r) =>
        r.latitude !== null && r.longitude !== null ? (
          <span className="inline-flex items-center gap-1 text-xs text-emerald-700">
            <MapPin className="h-3.5 w-3.5" />
            Tersedia
          </span>
        ) : (
          <span className="text-xs text-gray-400">Belum diisi</span>
        ),
    },
    {
      key: "kondisi",
      header: "Kondisi",
      render: (r) => (
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${KONDISI_BADGE[r.kondisi]}`}
        >
          {KONDISI_LABEL[r.kondisi]}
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
            href={`/infrastruktur/${r.id}`}
            className="rounded-lg p-1.5 text-blue-600 hover:bg-blue-50"
            title="Detail, Peta & Foto"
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
            Data Infrastruktur
          </h1>
          <p className="text-sm text-gray-600 mt-0.5">
            Inventarisasi aset Saluran, PJU, dan CCTV lengkap dengan titik lokasi peta dan dokumentasi.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
        >
          <Plus className="h-4 w-4" />
          Tambah Aset
        </button>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-2">
        {JENIS_TABS.map((tab) => {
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
              placeholder="Cari kode aset, nama aset, alamat, atau PIC..."
              className="w-full rounded-lg border border-gray-300 pl-9 pr-3 py-2 text-sm"
            />
          </div>
          <select
            value={kondisi}
            onChange={(e) => {
              setKondisi(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">Semua Kondisi</option>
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
        emptyMessage="Belum ada data infrastruktur pada kategori ini."
        page={page}
        totalPages={totalPages}
        total={total}
        onPageChange={setPage}
      />

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-xl my-8">
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
              <h2 className="text-lg font-bold text-gray-900">
                {editingId
                  ? "Edit Data Infrastruktur"
                  : "Tambah Aset Infrastruktur"}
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <RequiredLabel required>Jenis Aset</RequiredLabel>
                  <select
                    value={form.jenis}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        jenis: e.target.value as JenisInfrastruktur,
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="SALURAN">Saluran</option>
                    <option value="PJU">PJU</option>
                    <option value="CCTV">CCTV</option>
                  </select>
                </div>
                <div>
                  <RequiredLabel required>Kondisi</RequiredLabel>
                  <select
                    value={form.kondisi}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        kondisi: e.target.value as KondisiInfrastruktur,
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="BAIK">Baik</option>
                    <option value="PEMELIHARAAN">Pemeliharaan</option>
                    <option value="PERLU_PERBAIKAN">Perlu Perbaikan</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <RequiredLabel required>Nama Aset</RequiredLabel>
                  <input
                    type="text"
                    required
                    value={form.namaAset}
                    onChange={(e) =>
                      setForm({ ...form, namaAset: e.target.value })
                    }
                    placeholder="Contoh: Saluran Drainase Jl. Manukan Tengah"
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <RequiredLabel required>Alamat Lokasi</RequiredLabel>
                  <input
                    type="text"
                    required
                    value={form.alamat}
                    onChange={(e) =>
                      setForm({ ...form, alamat: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <RequiredLabel required>RT / RW</RequiredLabel>
                  <select
                    required
                    value={form.rtRwId}
                    onChange={(e) =>
                      setForm({ ...form, rtRwId: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="">-- Pilih RT/RW --</option>
                    {rtRwList.map((item) => (
                      <option key={item.id} value={item.id}>
                        RT {item.rt} / RW {item.rw}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <RequiredLabel>Penanggung Jawab (PIC)</RequiredLabel>
                  <input
                    type="text"
                    value={form.penanggungJawab}
                    onChange={(e) =>
                      setForm({ ...form, penanggungJawab: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <RequiredLabel>Latitude (Opsional)</RequiredLabel>
                  <input
                    type="number"
                    step="any"
                    value={form.latitude}
                    onChange={(e) =>
                      setForm({ ...form, latitude: e.target.value })
                    }
                    placeholder="-7.257472"
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <RequiredLabel>Longitude (Opsional)</RequiredLabel>
                  <input
                    type="number"
                    step="any"
                    value={form.longitude}
                    onChange={(e) =>
                      setForm({ ...form, longitude: e.target.value })
                    }
                    placeholder="112.669123"
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>

                {form.jenis === "SALURAN" && (
                  <>
                    <div>
                      <RequiredLabel>Panjang (Meter)</RequiredLabel>
                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        value={form.panjangMeter}
                        onChange={(e) =>
                          setForm({ ...form, panjangMeter: e.target.value })
                        }
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <RequiredLabel>Lebar (Meter)</RequiredLabel>
                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        value={form.lebarMeter}
                        onChange={(e) =>
                          setForm({ ...form, lebarMeter: e.target.value })
                        }
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </>
                )}

                <div>
                  <RequiredLabel>Tanggal Pengadaan</RequiredLabel>
                  <input
                    type="date"
                    value={form.tanggalPengadaan}
                    onChange={(e) =>
                      setForm({ ...form, tanggalPengadaan: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <RequiredLabel>Tanggal Pemeriksaan Terakhir</RequiredLabel>
                  <input
                    type="date"
                    value={form.tanggalPemeriksaan}
                    onChange={(e) =>
                      setForm({ ...form, tanggalPemeriksaan: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <RequiredLabel>Catatan Inspeksi / Keterangan</RequiredLabel>
                <textarea
                  rows={2}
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
        title="Hapus Aset Infrastruktur"
        itemName={deleteTarget?.namaAset ?? ""}
        description={`Yakin ingin menghapus aset "${deleteTarget?.namaAset}" (${deleteTarget?.kodeAset}) beserta dokumentasinya?`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
