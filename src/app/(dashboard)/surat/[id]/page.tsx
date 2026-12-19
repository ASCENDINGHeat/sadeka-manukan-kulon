"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Pencil, Trash2, Upload } from "lucide-react";
import { FilePreviewLink } from "@/components/files/FilePreviewLink";
import { FileUploadField } from "@/components/files/FileUploadField";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { ConfirmDeleteModal } from "@/components/common/ConfirmDeleteModal";

interface DokumenItem {
  id: number;
  namaFile: string;
  sizeBytes: number;
  uploadedAt: string;
}

interface SuratDetail {
  id: number;
  jenis: "MASUK" | "KELUAR";
  kategoriAsal: string;
  nomorSurat: string;
  tanggalSurat: string;
  pengirimAtauTujuan: string;
  perihal: string;
  status: string;
  keterangan: string | null;
  dokumen: DokumenItem[];
}

export default function SuratDetailPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<SuratDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DokumenItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/surat/${params.id}`, { cache: "no-store" });
      if (!res.ok) {
        setData(null);
        return;
      }
      const json = await res.json();
      setData(json.data);
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!pdfFile || !data) return;
    setUploading(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append("file", pdfFile);
      fd.append("moduleType", "SURAT");
      fd.append("entityId", String(data.id));
      fd.append(
        "jenisDokumen",
        data.jenis === "MASUK" ? "SURAT_MASUK" : "SURAT_KELUAR"
      );

      const res = await fetch("/api/files/upload", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: json?.error?.message || "Gagal mengunggah lampiran PDF.",
        });
        return;
      }
      setPdfFile(null);
      setFeedback({ type: "success", text: "Lampiran PDF berhasil diunggah." });
      await loadDetail();
    } finally {
      setUploading(false);
    }
  }

  async function handleConfirmDeleteDoc() {
    if (!deleteTarget) return;
    setDeleting(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/files/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setFeedback({
          type: "error",
          text: json?.error?.message || "Gagal menghapus lampiran.",
        });
        return;
      }
      setDeleteTarget(null);
      setFeedback({ type: "success", text: "Lampiran PDF berhasil dihapus." });
      await loadDetail();
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-[var(--text-muted)]">Memuat detail surat...</p>;
  }
  if (!data) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-red-600">Data surat tidak ditemukan.</p>
        <Link
          href="/surat"
          className="text-sm font-medium text-[var(--text-primary)] underline"
        >
          Kembali ke Pengelolaan Surat
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        backHref="/surat"
        backLabel="Pengelolaan Surat"
        title={data.perihal}
        subtitle={`${
          data.jenis === "MASUK" ? "Surat Masuk" : "Surat Keluar"
        } · ${data.nomorSurat}`}
        action={
          <Link href={`/surat/${data.id}/edit`} className="btn-secondary">
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit Surat</span>
          </Link>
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
        <div className="lg:col-span-7 surface-card p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Rincian persuratan
            </h2>
            <StatusBadge label={data.status} showDot={false} />
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-y-5 gap-x-8 text-sm">
            <div>
              <dt className="text-xs text-[var(--text-muted)]">Nomor surat</dt>
              <dd className="mt-1 font-semibold text-[var(--text-primary)] tabular-nums">
                {data.nomorSurat}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--text-muted)]">Tanggal surat</dt>
              <dd className="mt-1 font-semibold text-[var(--text-primary)]">
                {String(data.tanggalSurat).slice(0, 10)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--text-muted)]">
                {data.jenis === "MASUK" ? "Pengirim" : "Tujuan surat"}
              </dt>
              <dd className="mt-1 font-semibold text-[var(--text-primary)]">
                {data.pengirimAtauTujuan}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--text-muted)]">Kategori asal</dt>
              <dd className="mt-1 font-semibold text-[var(--text-primary)]">
                {data.kategoriAsal.replace(/_/g, " ")}
              </dd>
            </div>
          </dl>

          {data.keterangan && (
            <div className="pt-4 border-t border-[var(--border-subtle)]">
              <p className="text-xs text-[var(--text-muted)]">Keterangan</p>
              <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                {data.keterangan}
              </p>
            </div>
          )}
        </div>

        <aside className="lg:col-span-5 surface-card p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Lampiran PDF ({data.dokumen.length})
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Klik berkas untuk membuka di PDF viewer browser.
            </p>
          </div>

          {data.dokumen.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">
              Belum ada lampiran PDF.
            </p>
          ) : (
            <div className="space-y-2">
              {data.dokumen.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between gap-2"
                >
                  <FilePreviewLink
                    documentId={doc.id}
                    fileName={doc.namaFile}
                    sizeBytes={doc.sizeBytes}
                  />
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(doc)}
                    className="rounded-lg p-2 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                    aria-label="Hapus lampiran"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <form
            onSubmit={handleUpload}
            className="pt-4 border-t border-[var(--border-subtle)] space-y-3"
          >
            <FileUploadField
              label="Tambah Lampiran PDF"
              required
              accept="application/pdf"
              file={pdfFile}
              onChange={setPdfFile}
            />
            <button
              type="submit"
              disabled={!pdfFile || uploading}
              className="btn-primary"
            >
              <Upload className="h-4 w-4" />
              <span>{uploading ? "Mengunggah..." : "Unggah PDF"}</span>
            </button>
          </form>
        </aside>
      </div>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Hapus lampiran ini?"
        itemName={deleteTarget?.namaFile ?? ""}
        description={
          deleteTarget
            ? `Lampiran “${deleteTarget.namaFile}” akan dihapus secara permanen. Tindakan ini tidak dapat dibatalkan.`
            : undefined
        }
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDeleteDoc}
      />
    </div>
  );
}
