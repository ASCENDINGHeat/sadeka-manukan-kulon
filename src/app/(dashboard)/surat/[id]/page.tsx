"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Trash2, Upload } from "lucide-react";
import { FilePreviewLink } from "@/components/files/FilePreviewLink";
import { FileUploadField } from "@/components/files/FileUploadField";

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
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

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
      fd.append("jenisDokumen", data.jenis === "MASUK" ? "SURAT_MASUK" : "SURAT_KELUAR");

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

  async function handleDeleteDoc(docId: number) {
    const res = await fetch(`/api/files/${docId}`, { method: "DELETE" });
    if (res.ok) await loadDetail();
  }

  if (loading) return <p className="text-sm text-gray-500">Memuat detail surat...</p>;
  if (!data) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-red-600">Data surat tidak ditemukan.</p>
        <Link href="/surat" className="text-sm text-blue-700 hover:underline">
          &larr; Kembali ke Pengelolaan Surat
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href="/surat"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke Pengelolaan Surat
      </Link>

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

      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 pb-4">
          <div>
            <p className="font-mono text-xs text-gray-500">
              {data.jenis === "MASUK" ? "SURAT MASUK" : "SURAT KELUAR"} &bull;{" "}
              {data.nomorSurat}
            </p>
            <h2 className="text-xl font-bold text-gray-900">{data.perihal}</h2>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800">
            {data.status}
          </span>
        </div>

        <dl className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <div>
            <dt className="text-xs text-gray-500">Tanggal Surat</dt>
            <dd className="font-medium text-gray-900">
              {String(data.tanggalSurat).slice(0, 10)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-gray-500">
              {data.jenis === "MASUK" ? "Pengirim" : "Tujuan"}
            </dt>
            <dd className="font-medium text-gray-900">
              {data.pengirimAtauTujuan}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-gray-500">Kategori Asal</dt>
            <dd className="font-medium text-gray-900">{data.kategoriAsal}</dd>
          </div>
        </dl>

        {data.keterangan && (
          <div>
            <p className="text-xs text-gray-500">Keterangan</p>
            <p className="text-sm text-gray-900">{data.keterangan}</p>
          </div>
        )}
      </div>

      {/* Lampiran PDF */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-xs space-y-4">
        <h3 className="text-base font-semibold text-gray-900">
          Lampiran PDF ({data.dokumen.length})
        </h3>
        <p className="text-xs text-gray-500">
          Klik nama berkas untuk membuka di PDF viewer bawaan browser (tersedia
          tombol Unduh dan Cetak bawaan browser).
        </p>

        {data.dokumen.length === 0 ? (
          <p className="text-sm text-gray-500">Belum ada lampiran PDF.</p>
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
                  onClick={() => handleDeleteDoc(doc.id)}
                  className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                  aria-label="Hapus lampiran"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleUpload} className="pt-4 border-t border-gray-100 space-y-3">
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
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            <Upload className="h-4 w-4" />
            {uploading ? "Mengunggah..." : "Unggah PDF"}
          </button>
        </form>
      </div>
    </div>
  );
}
