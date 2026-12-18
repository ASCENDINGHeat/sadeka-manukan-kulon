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

interface PendudukRow {
  id: number;
  nik: string; // masked in list response
  namaLengkap: string;
  tempatLahir: string;
  tanggalLahir: string;
  jenisKelamin: "L" | "P";
  alamat: string;
  rtRwId: number;
  rtRw: RtRwItem;
  statusPenduduk: "TETAP" | "SEMENTARA" | "PINDAH" | "MENINGGAL";
}

const STATUS_BADGE: Record<PendudukRow["statusPenduduk"], string> = {
  TETAP: "bg-emerald-100 text-emerald-800",
  SEMENTARA: "bg-blue-100 text-blue-800",
  PINDAH: "bg-amber-100 text-amber-800",
  MENINGGAL: "bg-gray-200 text-gray-700",
};

const EMPTY_FORM = {
  nik: "",
  namaLengkap: "",
  tempatLahir: "",
  tanggalLahir: "",
  jenisKelamin: "L" as "L" | "P",
  alamat: "",
  rtRwId: "",
  statusPenduduk: "TETAP" as PendudukRow["statusPenduduk"],
};

export default function PendudukPage() {
  const [rows, setRows] = useState<PendudukRow[]>([]);
  const [rtRwList, setRtRwList] = useState<RtRwItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [jenisKelamin, setJenisKelamin] = useState("");
  const [rtRwId, setRtRwId] = useState("");

  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<PendudukRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetch("/api/master/rtrw", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.data) setRtRwList(json.data);
      })
      .catch(() => {});
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
      });
      if (q.trim()) params.set("q", q.trim());
      if (status) params.set("status", status);
      if (jenisKelamin) params.set("jenisKelamin", jenisKelamin);
      if (rtRwId) params.set("rtRwId", rtRwId);

      const res = await fetch(`/api/penduduk?${params.toString()}`, {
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
  }, [page, q, status, jenisKelamin, rtRwId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openCreate() {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      rtRwId: rtRwList[0] ? String(rtRwList[0].id) : "",
    });
    setModalOpen(true);
  }

  async function openEdit(row: PendudukRow) {
    setFeedback(null);
    const res = await fetch(`/api/penduduk/${row.id}`, { cache: "no-store" });
    if (!res.ok) return;
    const json = await res.json();
    const detail = json.data;
    setEditingId(row.id);
    setForm({
      nik: detail.nik,
      namaLengkap: detail.namaLengkap,
      tempatLahir: detail.tempatLahir,
      tanggalLahir: String(detail.tanggalLahir).slice(0, 10),
      jenisKelamin: detail.jenisKelamin,
      alamat: detail.alamat,
      rtRwId: String(detail.rtRwId),
      statusPenduduk: detail.statusPenduduk,
    });
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const url = editingId ? `/api/penduduk/${editingId}` : "/api/penduduk";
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
        setFeedback({
          type: "error",
          text: json?.error?.message || "Gagal menyimpan data penduduk.",
        });
        return;
      }

      setModalOpen(false);
      setFeedback({
        type: "success",
        text: editingId
          ? "Data penduduk berhasil diperbarui."
          : "Data penduduk berhasil ditambahkan.",
      });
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
      const res = await fetch(`/api/penduduk/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: json?.error?.message || "Gagal menghapus data penduduk.",
        });
        setDeleteTarget(null);
        return;
      }
      setDeleteTarget(null);
      setFeedback({ type: "success", text: "Data penduduk berhasil dihapus." });
      await loadData();
    } finally {
      setDeleting(false);
    }
  }

  const columns: DataTableColumn<PendudukRow>[] = [
    {
      key: "nik",
      header: "NIK (Disamarkan)",
      render: (r) => <span className="font-mono text-xs text-gray-700">{r.nik}</span>,
    },
    {
      key: "nama",
      header: "Nama Lengkap",
      render: (r) => (
        <div>
          <p className="font-medium text-gray-900">{r.namaLengkap}</p>
          <p className="text-xs text-gray-500">
            {r.jenisKelamin === "L" ? "Laki-laki" : "Perempuan"}
          </p>
        </div>
      ),
    },
    {
      key: "rtrw",
      header: "Wilayah",
      render: (r) => (
        <span className="text-xs font-medium text-gray-700">
          RT {r.rtRw.rt} / RW {r.rtRw.rw}
        </span>
      ),
    },
    {
      key: "alamat",
      header: "Alamat",
      render: (r) => <span className="text-xs text-gray-600 line-clamp-1">{r.alamat}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
            STATUS_BADGE[r.statusPenduduk]
          }`}
        >
          {r.statusPenduduk}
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
            href={`/penduduk/${r.id}`}
            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
          >
            <Eye className="h-3.5 w-3.5" />
            Detail
          </Link>
          <button
            type="button"
            onClick={() => openEdit(r)}
            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </button>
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
          <h2 className="text-lg font-semibold text-gray-900">Data Penduduk</h2>
          <p className="text-sm text-gray-600">
            NIK disamarkan pada daftar untuk privasi; buka Detail untuk melihat
            NIK penuh dan riwayat status.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" />
          Tambah Penduduk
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
            placeholder="Cari NIK, nama lengkap, atau alamat..."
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
          <option value="">Semua Status</option>
          <option value="TETAP">Tetap</option>
          <option value="SEMENTARA">Sementara</option>
          <option value="PINDAH">Pindah</option>
          <option value="MENINGGAL">Meninggal</option>
        </select>

        <select
          value={jenisKelamin}
          onChange={(e) => {
            setPage(1);
            setJenisKelamin(e.target.value);
          }}
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700"
        >
          <option value="">Semua Gender</option>
          <option value="L">Laki-laki</option>
          <option value="P">Perempuan</option>
        </select>

        <select
          value={rtRwId}
          onChange={(e) => {
            setPage(1);
            setRtRwId(e.target.value);
          }}
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700"
        >
          <option value="">Semua RT/RW</option>
          {rtRwList.map((item) => (
            <option key={item.id} value={item.id}>
              RT {item.rt} / RW {item.rw}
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
        emptyMessage="Belum ada data penduduk."
      />

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white shadow-xl border border-gray-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 sticky top-0 bg-white">
              <h3 className="text-base font-semibold text-gray-900">
                {editingId ? "Edit Data Penduduk" : "Tambah Data Penduduk"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
              <div>
                <RequiredLabel htmlFor="nik">NIK (16 Digit)</RequiredLabel>
                <input
                  id="nik"
                  required
                  maxLength={16}
                  pattern="\d{16}"
                  title="NIK harus tepat 16 digit angka"
                  value={form.nik}
                  onChange={(e) =>
                    setForm({ ...form, nik: e.target.value.replace(/\D/g, "") })
                  }
                  placeholder="3578xxxxxxxxxxxx"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <RequiredLabel htmlFor="namaLengkap">Nama Lengkap</RequiredLabel>
                <input
                  id="namaLengkap"
                  required
                  value={form.namaLengkap}
                  onChange={(e) =>
                    setForm({ ...form, namaLengkap: e.target.value })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <RequiredLabel htmlFor="tempatLahir">Tempat Lahir</RequiredLabel>
                  <input
                    id="tempatLahir"
                    required
                    value={form.tempatLahir}
                    onChange={(e) =>
                      setForm({ ...form, tempatLahir: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <RequiredLabel htmlFor="tanggalLahir">Tanggal Lahir</RequiredLabel>
                  <input
                    id="tanggalLahir"
                    type="date"
                    required
                    value={form.tanggalLahir}
                    onChange={(e) =>
                      setForm({ ...form, tanggalLahir: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <RequiredLabel htmlFor="jenisKelamin">Jenis Kelamin</RequiredLabel>
                  <select
                    id="jenisKelamin"
                    value={form.jenisKelamin}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        jenisKelamin: e.target.value as "L" | "P",
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
                <div>
                  <RequiredLabel htmlFor="rtRwId">RT / RW</RequiredLabel>
                  <select
                    id="rtRwId"
                    required
                    value={form.rtRwId}
                    onChange={(e) => setForm({ ...form, rtRwId: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="">Pilih RT/RW</option>
                    {rtRwList.map((item) => (
                      <option key={item.id} value={item.id}>
                        RT {item.rt} / RW {item.rw}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <RequiredLabel htmlFor="alamat">Alamat</RequiredLabel>
                <textarea
                  id="alamat"
                  required
                  rows={2}
                  value={form.alamat}
                  onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              {!editingId && (
                <div>
                  <RequiredLabel htmlFor="statusPenduduk">Status Penduduk</RequiredLabel>
                  <select
                    id="statusPenduduk"
                    value={form.statusPenduduk}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        statusPenduduk: e.target
                          .value as PendudukRow["statusPenduduk"],
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="TETAP">Tetap</option>
                    <option value="SEMENTARA">Sementara</option>
                    <option value="PINDAH">Pindah</option>
                    <option value="MENINGGAL">Meninggal</option>
                  </select>
                </div>
              )}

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
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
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
        title="Hapus Data Penduduk"
        itemName={deleteTarget?.namaLengkap ?? ""}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
