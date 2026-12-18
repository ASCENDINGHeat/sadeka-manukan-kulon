"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Eye, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { RequiredLabel } from "@/components/common/RequiredLabel";
import { ConfirmDeleteModal } from "@/components/common/ConfirmDeleteModal";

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

const JENIS_USAHA_PRESETS = [
  "Kuliner",
  "Kerajinan",
  "Jasa",
  "Ritel",
  "Fashion",
  "Lainnya",
];

const EMPTY_FORM = {
  namaUsaha: "",
  pemilik: "",
  jenisUsaha: "Kuliner",
  nib: "",
  noKontak: "",
  status: "AKTIF" as "AKTIF" | "NONAKTIF",
  alamat: "",
  rtRwId: "",
};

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

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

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

  function openCreate() {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      rtRwId: rtRwList[0] ? String(rtRwList[0].id) : "",
    });
    setModalOpen(true);
  }

  function openEdit(row: UmkmRow) {
    setEditingId(row.id);
    setForm({
      namaUsaha: row.namaUsaha,
      pemilik: row.pemilik,
      jenisUsaha: row.jenisUsaha,
      nib: row.nib ?? "",
      noKontak: row.noKontak ?? "",
      status: row.status,
      alamat: row.alamat,
      rtRwId: String(row.rtRwId),
    });
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const url = editingId ? `/api/umkm/${editingId}` : "/api/umkm";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          rtRwId: Number(form.rtRwId),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message ?? "Gagal menyimpan data UMKM.");
      }

      setModalOpen(false);
      setFeedback({
        type: "success",
        text: editingId
          ? "Data UMKM berhasil diperbarui."
          : "Data UMKM berhasil ditambahkan.",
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
      header: "Kode",
      render: (r) => (
        <span className="font-mono text-xs font-semibold text-gray-800">
          {r.kodeUmkm}
        </span>
      ),
    },
    {
      key: "namaUsaha",
      header: "Usaha & Pemilik",
      render: (r) => (
        <div>
          <p className="font-medium text-gray-900">{r.namaUsaha}</p>
          <p className="text-xs text-gray-500">Pemilik: {r.pemilik}</p>
        </div>
      ),
    },
    {
      key: "jenisUsaha",
      header: "Jenis Usaha",
      render: (r) => (
        <span className="inline-flex rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
          {r.jenisUsaha}
        </span>
      ),
    },
    {
      key: "rtrw",
      header: "Wilayah",
      render: (r) => (
        <span className="text-xs text-gray-700">
          RT {r.rtRw.rt}/RW {r.rtRw.rw}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
            r.status === "AKTIF"
              ? "bg-emerald-100 text-emerald-800"
              : "bg-gray-200 text-gray-700"
          }`}
        >
          {r.status}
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
            href={`/umkm/${r.id}`}
            className="rounded-lg p-1.5 text-blue-600 hover:bg-blue-50"
            title="Detail"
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
          <h1 className="text-2xl font-bold text-gray-900">Data UMKM</h1>
          <p className="text-sm text-gray-600 mt-0.5">
            Direktori Usaha Mikro, Kecil, dan Menengah di wilayah Kelurahan Manukan Kulon.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
        >
          <Plus className="h-4 w-4" />
          Tambah UMKM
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

      {/* Filters */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Cari nama usaha, pemilik, kode, atau NIB..."
              className="w-full rounded-lg border border-gray-300 pl-9 pr-3 py-2 text-sm"
            />
          </div>
          <select
            value={jenisUsaha}
            onChange={(e) => {
              setJenisUsaha(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">Semua Jenis Usaha</option>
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
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">Semua Status</option>
            <option value="AKTIF">Aktif</option>
            <option value="NONAKTIF">Nonaktif</option>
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
        emptyMessage="Belum ada data UMKM."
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
                {editingId ? "Edit Data UMKM" : "Tambah Data UMKM"}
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
                  <RequiredLabel required>Nama Usaha</RequiredLabel>
                  <input
                    type="text"
                    required
                    value={form.namaUsaha}
                    onChange={(e) =>
                      setForm({ ...form, namaUsaha: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <RequiredLabel required>Nama Pemilik</RequiredLabel>
                  <input
                    type="text"
                    required
                    value={form.pemilik}
                    onChange={(e) =>
                      setForm({ ...form, pemilik: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <RequiredLabel required>Jenis Usaha</RequiredLabel>
                  <input
                    type="text"
                    required
                    list="jenis-usaha-options"
                    value={form.jenisUsaha}
                    onChange={(e) =>
                      setForm({ ...form, jenisUsaha: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                  <datalist id="jenis-usaha-options">
                    {JENIS_USAHA_PRESETS.map((j) => (
                      <option key={j} value={j} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <RequiredLabel required>Status Usaha</RequiredLabel>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as "AKTIF" | "NONAKTIF",
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="AKTIF">Aktif</option>
                    <option value="NONAKTIF">Nonaktif</option>
                  </select>
                </div>
                <div>
                  <RequiredLabel>NIB (Opsional)</RequiredLabel>
                  <input
                    type="text"
                    value={form.nib}
                    onChange={(e) => setForm({ ...form, nib: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <RequiredLabel>No. Kontak</RequiredLabel>
                  <input
                    type="text"
                    value={form.noKontak}
                    onChange={(e) =>
                      setForm({ ...form, noKontak: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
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
              </div>

              <div>
                <RequiredLabel required>Alamat Usaha</RequiredLabel>
                <textarea
                  rows={2}
                  required
                  value={form.alamat}
                  onChange={(e) => setForm({ ...form, alamat: e.target.value })}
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
        title="Hapus Data UMKM"
        itemName={deleteTarget?.namaUsaha ?? ""}
        description={`Yakin ingin menghapus data UMKM "${deleteTarget?.namaUsaha}" (${deleteTarget?.kodeUmkm})?`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
