"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Eye, FileText, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { RequiredLabel } from "@/components/common/RequiredLabel";
import { ConfirmDeleteModal } from "@/components/common/ConfirmDeleteModal";
import { FileUploadField } from "@/components/files/FileUploadField";

type JenisSurat = "MASUK" | "KELUAR";
type KategoriAsal = "INTERNAL_PEMKOT" | "LUAR_PEMKOT" | "SURAT_KELUAR";
type StatusSurat = "DITERIMA" | "DIPROSES" | "DRAF" | "TERKIRIM" | "DIARSIPKAN";

interface SuratRow {
  id: number;
  jenis: JenisSurat;
  kategoriAsal: KategoriAsal;
  nomorSurat: string;
  tanggalSurat: string;
  pengirimAtauTujuan: string;
  perihal: string;
  status: StatusSurat;
  keterangan: string | null;
  _count: { dokumen: number };
}

export default function SuratPage() {
  const [tab, setTab] = useState<JenisSurat>("MASUK");
  const [rows, setRows] = useState<SuratRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({
    jenis: "MASUK" as JenisSurat,
    kategoriAsal: "INTERNAL_PEMKOT" as KategoriAsal,
    nomorSurat: "",
    tanggalSurat: new Date().toISOString().slice(0, 10),
    pengirimAtauTujuan: "",
    perihal: "",
    status: "DITERIMA" as StatusSurat,
    keterangan: "",
  });
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<SuratRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        jenis: tab,
        page: String(page),
        limit: "10",
      });
      if (q.trim()) params.set("q", q.trim());
      if (status) params.set("status", status);
      if (dateFrom) params.set("dateFrom", dateFrom);
      if (dateTo) params.set("dateTo", dateTo);

      const res = await fetch(`/api/surat?${params.toString()}`, {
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
  }, [tab, page, q, status, dateFrom, dateTo]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openCreate() {
    setEditingId(null);
    setPdfFile(null);
    setForm({
      jenis: tab,
      kategoriAsal: tab === "MASUK" ? "INTERNAL_PEMKOT" : "SURAT_KELUAR",
      nomorSurat: "",
      tanggalSurat: new Date().toISOString().slice(0, 10),
      pengirimAtauTujuan: "",
      perihal: "",
      status: tab === "MASUK" ? "DITERIMA" : "DRAF",
      keterangan: "",
    });
    setModalOpen(true);
  }

  function openEdit(row: SuratRow) {
    setEditingId(row.id);
    setPdfFile(null);
    setForm({
      jenis: row.jenis,
      kategoriAsal: row.kategoriAsal,
      nomorSurat: row.nomorSurat,
      tanggalSurat: String(row.tanggalSurat).slice(0, 10),
      pengirimAtauTujuan: row.pengirimAtauTujuan,
      perihal: row.perihal,
      status: row.status,
      keterangan: row.keterangan ?? "",
    });
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const url = editingId ? `/api/surat/${editingId}` : "/api/surat";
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
          text: json?.error?.message || "Gagal menyimpan data surat.",
        });
        return;
      }

      const savedId: number = json.data?.id ?? editingId;
      if (pdfFile && savedId) {
        const fd = new FormData();
        fd.append("file", pdfFile);
        fd.append("moduleType", "SURAT");
        fd.append("entityId", String(savedId));
        fd.append("jenisDokumen", form.jenis === "MASUK" ? "SURAT_MASUK" : "SURAT_KELUAR");

        const upRes = await fetch("/api/files/upload", {
          method: "POST",
          body: fd,
        });
        if (!upRes.ok) {
          const upJson = await upRes.json();
          setFeedback({
            type: "error",
            text: `Surat tersimpan, tetapi unggah PDF gagal: ${
              upJson?.error?.message || "kesalahan tidak diketahui"
            }`,
          });
          setModalOpen(false);
          await loadData();
          return;
        }
      }

      setModalOpen(false);
      setFeedback({
        type: "success",
        text: editingId
          ? "Data surat berhasil diperbarui."
          : "Data surat berhasil ditambahkan.",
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
      const res = await fetch(`/api/surat/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const json = await res.json();
        setFeedback({
          type: "error",
          text: json?.error?.message || "Gagal menghapus surat.",
        });
        return;
      }
      setDeleteTarget(null);
      setFeedback({ type: "success", text: "Data surat berhasil dihapus." });
      await loadData();
    } finally {
      setDeleting(false);
    }
  }

  const columns: DataTableColumn<SuratRow>[] = [
    {
      key: "nomor",
      header: "Nomor & Tanggal",
      render: (r) => (
        <div>
          <p className="font-mono text-xs font-semibold text-gray-900">
            {r.nomorSurat}
          </p>
          <p className="text-xs text-gray-500">
            {String(r.tanggalSurat).slice(0, 10)}
          </p>
        </div>
      ),
    },
    {
      key: "pihak",
      header: tab === "MASUK" ? "Pengirim" : "Tujuan",
      render: (r) => (
        <span className="font-medium text-gray-900">{r.pengirimAtauTujuan}</span>
      ),
    },
    {
      key: "perihal",
      header: "Perihal",
      render: (r) => <span className="text-xs text-gray-700">{r.perihal}</span>,
    },
    {
      key: "lampiran",
      header: "PDF",
      render: (r) => (
        <span className="inline-flex items-center gap-1 text-xs text-gray-600">
          <FileText className="h-3.5 w-3.5 text-blue-600" />
          {r._count.dokumen}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-800">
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
            href={`/surat/${r.id}`}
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
            Pengelolaan Surat
          </h2>
          <p className="text-sm text-gray-600">
            Nomor surat unik per kategori dengan arsip PDF yang dibuka langsung
            di viewer bawaan browser.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" />
          Catat {tab === "MASUK" ? "Surat Masuk" : "Surat Keluar"}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-200">
        {(["MASUK", "KELUAR"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setTab(t);
              setPage(1);
            }}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              tab === t
                ? "border-slate-900 text-slate-900"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            {t === "MASUK" ? "Surat Masuk" : "Surat Keluar"}
          </button>
        ))}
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
            placeholder="Cari nomor surat, pengirim/tujuan, atau perihal..."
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
          <option value="DITERIMA">Diterima</option>
          <option value="DIPROSES">Diproses</option>
          <option value="DRAF">Draf</option>
          <option value="TERKIRIM">Terkirim</option>
          <option value="DIARSIPKAN">Diarsipkan</option>
        </select>
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => {
            setPage(1);
            setDateFrom(e.target.value);
          }}
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700"
          title="Tanggal mulai"
        />
        <input
          type="date"
          value={dateTo}
          onChange={(e) => {
            setPage(1);
            setDateTo(e.target.value);
          }}
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700"
          title="Tanggal akhir"
        />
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
        emptyMessage={`Belum ada data ${
          tab === "MASUK" ? "surat masuk" : "surat keluar"
        }.`}
      />

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white shadow-xl border border-gray-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 sticky top-0 bg-white">
              <h3 className="text-base font-semibold text-gray-900">
                {editingId ? "Edit Surat" : "Catat Surat Baru"}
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
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <RequiredLabel htmlFor="jenisSurat">Jenis</RequiredLabel>
                  <select
                    id="jenisSurat"
                    value={form.jenis}
                    onChange={(e) => {
                      const nextJenis = e.target.value as JenisSurat;
                      setForm({
                        ...form,
                        jenis: nextJenis,
                        kategoriAsal:
                          nextJenis === "MASUK" ? "INTERNAL_PEMKOT" : "SURAT_KELUAR",
                      });
                    }}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="MASUK">Surat Masuk</option>
                    <option value="KELUAR">Surat Keluar</option>
                  </select>
                </div>
                <div>
                  <RequiredLabel htmlFor="asalSurat">Kategori Asal</RequiredLabel>
                  <select
                    id="asalSurat"
                    value={form.kategoriAsal}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        kategoriAsal: e.target.value as KategoriAsal,
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
                  >
                    {form.jenis === "MASUK" ? (
                      <>
                        <option value="INTERNAL_PEMKOT">Internal Pemkot</option>
                        <option value="LUAR_PEMKOT">Luar Pemkot</option>
                      </>
                    ) : (
                      <option value="SURAT_KELUAR">Surat Keluar</option>
                    )}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <RequiredLabel htmlFor="nomorSurat">Nomor Surat</RequiredLabel>
                  <input
                    id="nomorSurat"
                    required
                    value={form.nomorSurat}
                    onChange={(e) =>
                      setForm({ ...form, nomorSurat: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <RequiredLabel htmlFor="tglSurat">Tanggal Surat</RequiredLabel>
                  <input
                    id="tglSurat"
                    type="date"
                    required
                    value={form.tanggalSurat}
                    onChange={(e) =>
                      setForm({ ...form, tanggalSurat: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <RequiredLabel htmlFor="pihakSurat">
                  {form.jenis === "MASUK" ? "Pengirim" : "Tujuan Surat"}
                </RequiredLabel>
                <input
                  id="pihakSurat"
                  required
                  value={form.pengirimAtauTujuan}
                  onChange={(e) =>
                    setForm({ ...form, pengirimAtauTujuan: e.target.value })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <RequiredLabel htmlFor="perihalSurat">Perihal</RequiredLabel>
                <input
                  id="perihalSurat"
                  required
                  value={form.perihal}
                  onChange={(e) =>
                    setForm({ ...form, perihal: e.target.value })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <RequiredLabel htmlFor="statusSurat">Status</RequiredLabel>
                <select
                  id="statusSurat"
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as StatusSurat })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="DITERIMA">Diterima</option>
                  <option value="DIPROSES">Diproses</option>
                  <option value="DRAF">Draf</option>
                  <option value="TERKIRIM">Terkirim</option>
                  <option value="DIARSIPKAN">Diarsipkan</option>
                </select>
              </div>

              <div>
                <RequiredLabel htmlFor="ketSurat" required={false}>
                  Keterangan
                </RequiredLabel>
                <textarea
                  id="ketSurat"
                  rows={2}
                  value={form.keterangan}
                  onChange={(e) =>
                    setForm({ ...form, keterangan: e.target.value })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>

              <FileUploadField
                label="Lampiran PDF (Opsional)"
                accept="application/pdf"
                file={pdfFile}
                onChange={setPdfFile}
              />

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
        title="Hapus Data Surat"
        itemName={deleteTarget?.nomorSurat ?? ""}
        description="Lampiran PDF yang terhubung juga akan dihapus secara permanen."
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
