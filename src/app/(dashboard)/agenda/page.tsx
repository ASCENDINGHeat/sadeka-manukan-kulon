"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Eye, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { RequiredLabel } from "@/components/common/RequiredLabel";
import { ConfirmDeleteModal } from "@/components/common/ConfirmDeleteModal";

interface AgendaRow {
  id: number;
  kodeAgenda: string;
  kategori: "KELURAHAN" | "PKK";
  namaKegiatan: string;
  tanggal: string;
  jam: string;
  lokasi: string | null;
  pic: string;
  peserta: string | null;
  status: "TERJADWAL" | "SELESAI" | "DIBATALKAN";
  catatan: string | null;
}

const STATUS_BADGE: Record<AgendaRow["status"], string> = {
  TERJADWAL: "bg-blue-100 text-blue-800",
  SELESAI: "bg-emerald-100 text-emerald-800",
  DIBATALKAN: "bg-red-100 text-red-800",
};

const EMPTY_FORM = {
  namaKegiatan: "",
  kategori: "KELURAHAN" as "KELURAHAN" | "PKK",
  tanggal: new Date().toISOString().slice(0, 10),
  jam: "09:00",
  lokasi: "",
  pic: "",
  peserta: "",
  status: "TERJADWAL" as AgendaRow["status"],
  catatan: "",
};

export default function AgendaPage() {
  const [rows, setRows] = useState<AgendaRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [q, setQ] = useState("");
  const [kategori, setKategori] = useState("");
  const [status, setStatus] = useState("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AgendaRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
      });
      if (q.trim()) params.set("q", q.trim());
      if (kategori) params.set("kategori", kategori);
      if (status) params.set("status", status);

      const res = await fetch(`/api/agenda?${params.toString()}`, {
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
  }, [page, q, kategori, status]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(row: AgendaRow) {
    setEditingId(row.id);
    setForm({
      namaKegiatan: row.namaKegiatan,
      kategori: row.kategori,
      tanggal: String(row.tanggal).slice(0, 10),
      jam: row.jam,
      lokasi: row.lokasi ?? "",
      pic: row.pic,
      peserta: row.peserta ?? "",
      status: row.status,
      catatan: row.catatan ?? "",
    });
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const url = editingId ? `/api/agenda/${editingId}` : "/api/agenda";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: json?.error?.message || "Gagal menyimpan agenda.",
        });
        return;
      }

      setModalOpen(false);
      setFeedback({
        type: "success",
        text: editingId
          ? "Agenda berhasil diperbarui."
          : "Agenda baru berhasil ditambahkan.",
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
      const res = await fetch(`/api/agenda/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const json = await res.json();
        setFeedback({
          type: "error",
          text: json?.error?.message || "Gagal menghapus agenda.",
        });
        return;
      }
      setDeleteTarget(null);
      setFeedback({ type: "success", text: "Agenda berhasil dihapus." });
      await loadData();
    } finally {
      setDeleting(false);
    }
  }

  const columns: DataTableColumn<AgendaRow>[] = [
    {
      key: "kode",
      header: "Kode / Waktu",
      render: (r) => (
        <div>
          <p className="font-mono text-xs font-semibold text-gray-900">
            {r.kodeAgenda}
          </p>
          <p className="text-xs text-gray-500">
            {String(r.tanggal).slice(0, 10)} &bull; {r.jam} WIB
          </p>
        </div>
      ),
    },
    {
      key: "kegiatan",
      header: "Kegiatan & Lokasi",
      render: (r) => (
        <div>
          <p className="font-medium text-gray-900">{r.namaKegiatan}</p>
          <p className="text-xs text-gray-500">{r.lokasi || "-"}</p>
        </div>
      ),
    },
    {
      key: "kategori",
      header: "Kategori",
      render: (r) => (
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
            r.kategori === "PKK"
              ? "bg-purple-100 text-purple-800"
              : "bg-slate-100 text-slate-800"
          }`}
        >
          {r.kategori}
        </span>
      ),
    },
    {
      key: "pic",
      header: "PIC",
      render: (r) => <span className="text-xs text-gray-700">{r.pic}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
            STATUS_BADGE[r.status]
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
        <div className="inline-flex items-center justify-end gap-1.5">
          <Link
            href={`/agenda/${r.id}`}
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
          <h2 className="text-lg font-semibold text-gray-900">
            Agenda &amp; Pengingat H-1
          </h2>
          <p className="text-sm text-gray-600">
            Agenda berstatus <strong>Terjadwal</strong> untuk besok otomatis
            muncul pada pop-up pengingat H-1.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" />
          Tambah Agenda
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
            placeholder="Cari kode, nama kegiatan, lokasi, atau PIC..."
            className="w-full rounded-lg border border-gray-300 bg-white pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <select
          value={kategori}
          onChange={(e) => {
            setPage(1);
            setKategori(e.target.value);
          }}
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700"
        >
          <option value="">Semua Kategori</option>
          <option value="KELURAHAN">Kelurahan</option>
          <option value="PKK">PKK</option>
        </select>
        <select
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700"
        >
          <option value="">Semua Status</option>
          <option value="TERJADWAL">Terjadwal</option>
          <option value="SELESAI">Selesai</option>
          <option value="DIBATALKAN">Dibatalkan</option>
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
        emptyMessage="Belum ada agenda kegiatan."
      />

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white shadow-xl border border-gray-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 sticky top-0 bg-white">
              <h3 className="text-base font-semibold text-gray-900">
                {editingId ? "Edit Agenda" : "Tambah Agenda Baru"}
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
                <RequiredLabel htmlFor="namaKegiatan">Nama Kegiatan</RequiredLabel>
                <input
                  id="namaKegiatan"
                  required
                  value={form.namaKegiatan}
                  onChange={(e) =>
                    setForm({ ...form, namaKegiatan: e.target.value })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <RequiredLabel htmlFor="kategoriAgenda">Kategori</RequiredLabel>
                  <select
                    id="kategoriAgenda"
                    value={form.kategori}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        kategori: e.target.value as "KELURAHAN" | "PKK",
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="KELURAHAN">Kelurahan</option>
                    <option value="PKK">PKK</option>
                  </select>
                </div>
                <div>
                  <RequiredLabel htmlFor="statusAgenda">Status</RequiredLabel>
                  <select
                    id="statusAgenda"
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as AgendaRow["status"],
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="TERJADWAL">Terjadwal</option>
                    <option value="SELESAI">Selesai</option>
                    <option value="DIBATALKAN">Dibatalkan</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <RequiredLabel htmlFor="tglAgenda">Tanggal</RequiredLabel>
                  <input
                    id="tglAgenda"
                    type="date"
                    required
                    value={form.tanggal}
                    onChange={(e) =>
                      setForm({ ...form, tanggal: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <RequiredLabel htmlFor="jamAgenda">Jam (WIB)</RequiredLabel>
                  <input
                    id="jamAgenda"
                    type="time"
                    required
                    value={form.jam}
                    onChange={(e) => setForm({ ...form, jam: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <RequiredLabel htmlFor="picAgenda">PIC</RequiredLabel>
                  <input
                    id="picAgenda"
                    required
                    value={form.pic}
                    onChange={(e) => setForm({ ...form, pic: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <RequiredLabel htmlFor="lokasiAgenda" required={false}>
                    Lokasi
                  </RequiredLabel>
                  <input
                    id="lokasiAgenda"
                    value={form.lokasi}
                    onChange={(e) =>
                      setForm({ ...form, lokasi: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <RequiredLabel htmlFor="pesertaAgenda" required={false}>
                  Peserta
                </RequiredLabel>
                <input
                  id="pesertaAgenda"
                  value={form.peserta}
                  onChange={(e) =>
                    setForm({ ...form, peserta: e.target.value })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <RequiredLabel htmlFor="catatanAgenda" required={false}>
                  Catatan
                </RequiredLabel>
                <textarea
                  id="catatanAgenda"
                  rows={2}
                  value={form.catatan}
                  onChange={(e) =>
                    setForm({ ...form, catatan: e.target.value })
                  }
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
        title="Hapus Agenda"
        itemName={deleteTarget?.namaKegiatan ?? ""}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
