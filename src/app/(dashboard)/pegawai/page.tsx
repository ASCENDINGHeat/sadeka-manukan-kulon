"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Eye, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { RequiredLabel } from "@/components/common/RequiredLabel";
import { ConfirmDeleteModal } from "@/components/common/ConfirmDeleteModal";

interface PegawaiRow {
  id: number;
  nip: string; // masked in list response
  nama: string;
  jabatan: string;
  penempatan: string | null;
  statusKepegawaian: "ASN" | "PPPK";
  statusAktif: "AKTIF" | "CUTI" | "NONAKTIF";
  emailDinas: string | null;
  noTelepon: string | null;
  _count?: { diklat: number; dokumen: number };
}

const STATUS_AKTIF_BADGE: Record<PegawaiRow["statusAktif"], string> = {
  AKTIF: "bg-emerald-100 text-emerald-800",
  CUTI: "bg-amber-100 text-amber-800",
  NONAKTIF: "bg-gray-200 text-gray-700",
};

const EMPTY_FORM = {
  nip: "",
  nama: "",
  jabatan: "",
  penempatan: "",
  statusKepegawaian: "ASN" as "ASN" | "PPPK",
  statusAktif: "AKTIF" as "AKTIF" | "CUTI" | "NONAKTIF",
  emailDinas: "",
  emailPribadi: "",
  noTelepon: "",
  alamatDomisili: "",
  catatan: "",
};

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

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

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

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  async function openEdit(row: PegawaiRow) {
    setFeedback(null);
    try {
      const res = await fetch(`/api/pegawai/${row.id}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Gagal memuat detail.");
      const d = json.data;
      setEditingId(row.id);
      setForm({
        nip: d.nip ?? "",
        nama: d.nama ?? "",
        jabatan: d.jabatan ?? "",
        penempatan: d.penempatan ?? "",
        statusKepegawaian: d.statusKepegawaian ?? "ASN",
        statusAktif: d.statusAktif ?? "AKTIF",
        emailDinas: d.emailDinas ?? "",
        emailPribadi: d.emailPribadi ?? "",
        noTelepon: d.noTelepon ?? "",
        alamatDomisili: d.alamatDomisili ?? "",
        catatan: d.catatan ?? "",
      });
      setModalOpen(true);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal memuat data pegawai.",
      });
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const url = editingId ? `/api/pegawai/${editingId}` : "/api/pegawai";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message ?? "Gagal menyimpan data pegawai.");
      }

      setModalOpen(false);
      setFeedback({
        type: "success",
        text: editingId
          ? "Data pegawai berhasil diperbarui."
          : "Data pegawai berhasil ditambahkan.",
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
      render: (r) => <span className="font-mono text-xs text-gray-700">{r.nip}</span>,
    },
    {
      key: "nama",
      header: "Nama & Jabatan",
      render: (r) => (
        <div>
          <p className="font-medium text-gray-900">{r.nama}</p>
          <p className="text-xs text-gray-500">
            {r.jabatan}
            {r.penempatan ? ` • ${r.penempatan}` : ""}
          </p>
        </div>
      ),
    },
    {
      key: "statusKepegawaian",
      header: "Status",
      render: (r) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-800">
            {r.statusKepegawaian}
          </span>
          <span
            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_AKTIF_BADGE[r.statusAktif]}`}
          >
            {r.statusAktif}
          </span>
        </div>
      ),
    },
    {
      key: "diklat",
      header: "Diklat / Berkas",
      render: (r) => (
        <span className="text-xs text-gray-600">
          {r._count?.diklat ?? 0} diklat &bull; {r._count?.dokumen ?? 0} berkas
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
            href={`/pegawai/${r.id}`}
            className="rounded-lg p-1.5 text-blue-600 hover:bg-blue-50"
            title="Detail & Riwayat Diklat"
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
          <h1 className="text-2xl font-bold text-gray-900">Data Pegawai</h1>
          <p className="text-sm text-gray-600 mt-0.5">
            Daftar pegawai Kelurahan Manukan Kulon beserta riwayat diklat dan dokumen pendukung.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
        >
          <Plus className="h-4 w-4" />
          Tambah Pegawai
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
              placeholder="Cari nama, NIP, jabatan, atau penempatan..."
              className="w-full rounded-lg border border-gray-300 pl-9 pr-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>
          <select
            value={statusKepegawaian}
            onChange={(e) => {
              setStatusKepegawaian(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">Semua Status Kepegawaian</option>
            <option value="ASN">ASN</option>
            <option value="PPPK">PPPK</option>
          </select>
          <select
            value={statusAktif}
            onChange={(e) => {
              setStatusAktif(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">Semua Status Aktif</option>
            <option value="AKTIF">Aktif</option>
            <option value="CUTI">Cuti</option>
            <option value="NONAKTIF">Nonaktif</option>
          </select>
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(r) => r.id}
        loading={loading}
        emptyMessage="Belum ada data pegawai."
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
                {editingId ? "Edit Data Pegawai" : "Tambah Pegawai Baru"}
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
                  <RequiredLabel required>NIP</RequiredLabel>
                  <input
                    type="text"
                    required
                    value={form.nip}
                    onChange={(e) => setForm({ ...form, nip: e.target.value })}
                    placeholder="198501012010011001"
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <RequiredLabel required>Nama Lengkap</RequiredLabel>
                  <input
                    type="text"
                    required
                    value={form.nama}
                    onChange={(e) => setForm({ ...form, nama: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <RequiredLabel required>Jabatan</RequiredLabel>
                  <input
                    type="text"
                    required
                    value={form.jabatan}
                    onChange={(e) => setForm({ ...form, jabatan: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <RequiredLabel>Penempatan / Seksi</RequiredLabel>
                  <input
                    type="text"
                    value={form.penempatan}
                    onChange={(e) => setForm({ ...form, penempatan: e.target.value })}
                    placeholder="Sekretariat / Pemerintahan / Kesejahteraan / Pembangunan"
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <RequiredLabel required>Status Kepegawaian</RequiredLabel>
                  <select
                    value={form.statusKepegawaian}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        statusKepegawaian: e.target.value as "ASN" | "PPPK",
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="ASN">ASN</option>
                    <option value="PPPK">PPPK</option>
                  </select>
                </div>
                <div>
                  <RequiredLabel required>Status Aktif</RequiredLabel>
                  <select
                    value={form.statusAktif}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        statusAktif: e.target.value as "AKTIF" | "CUTI" | "NONAKTIF",
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="AKTIF">Aktif</option>
                    <option value="CUTI">Cuti</option>
                    <option value="NONAKTIF">Nonaktif</option>
                  </select>
                </div>
                <div>
                  <RequiredLabel>Email Dinas</RequiredLabel>
                  <input
                    type="email"
                    value={form.emailDinas}
                    onChange={(e) => setForm({ ...form, emailDinas: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <RequiredLabel>No. Telepon</RequiredLabel>
                  <input
                    type="text"
                    value={form.noTelepon}
                    onChange={(e) => setForm({ ...form, noTelepon: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <RequiredLabel>Alamat Domisili</RequiredLabel>
                <input
                  type="text"
                  value={form.alamatDomisili}
                  onChange={(e) => setForm({ ...form, alamatDomisili: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <RequiredLabel>Catatan</RequiredLabel>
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
        title="Hapus Data Pegawai"
        itemName={deleteTarget?.nama ?? ""}
        description={`Yakin ingin menghapus data pegawai "${deleteTarget?.nama}" beserta seluruh riwayat diklat dan berkasnya?`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
