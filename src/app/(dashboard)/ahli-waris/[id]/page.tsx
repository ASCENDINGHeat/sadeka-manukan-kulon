"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock, Trash2, Upload } from "lucide-react";
import { RequiredLabel } from "@/components/common/RequiredLabel";
import { FilePreviewLink } from "@/components/files/FilePreviewLink";
import { FileUploadField } from "@/components/files/FileUploadField";
import {
  SKAW_ALLOWED_TRANSITIONS,
  SKAW_STAGE_LABELS,
  type SkawStage,
} from "@/lib/skaw";

interface DokumenItem {
  id: number;
  jenisDokumen: string | null;
  statusKelengkapan: "DITERIMA" | "DIPERIKSA";
  namaFile: string;
  sizeBytes: number;
  uploadedAt: string;
}

interface TrackingItem {
  id: number;
  tahap: SkawStage;
  keterangan: string | null;
  waktu: string;
  updatedBy: { id: number; namaLengkap: string } | null;
}

interface SkawDetail {
  id: number;
  nomorPengajuan: string;
  nomorSurat: string | null;
  hubunganPemohon: string;
  tanggalPengajuan: string;
  tanggalSelesai: string | null;
  statusTerkini: SkawStage;
  catatan: string | null;
  pewaris: { id: number; nik: string; namaLengkap: string; alamat: string };
  pemohon: { id: number; nik: string; namaLengkap: string; alamat: string };
  ahliWaris: {
    id: number;
    hubungan: string;
    penduduk: { id: number; nik: string; namaLengkap: string };
  }[];
  tracking: TrackingItem[];
  dokumen: DokumenItem[];
}

export default function SkawDetailPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<SkawDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  // Tracking form
  const [nextStage, setNextStage] = useState<SkawStage | "">("");
  const [trackingNote, setTrackingNote] = useState("");
  const [updatingStage, setUpdatingStage] = useState(false);

  // Upload form
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [jenisDokumen, setJenisDokumen] = useState("KTP / KK");
  const [uploading, setUploading] = useState(false);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/skaw/${params.id}`, { cache: "no-store" });
      if (!res.ok) {
        setData(null);
        return;
      }
      const json = await res.json();
      const detail: SkawDetail = json.data;
      setData(detail);
      const allowed = SKAW_ALLOWED_TRANSITIONS[detail.statusTerkini];
      setNextStage(allowed[0] ?? "");
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  async function handleAdvanceStage(e: React.FormEvent) {
    e.preventDefault();
    if (!nextStage) return;
    setUpdatingStage(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/skaw/${params.id}/tracking`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tahap: nextStage, keterangan: trackingNote }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: json?.error?.message || "Gagal memperbarui tahap SKAW.",
        });
        return;
      }
      setTrackingNote("");
      setFeedback({ type: "success", text: "Tahap tracking SKAW berhasil diperbarui." });
      await loadDetail();
    } finally {
      setUpdatingStage(false);
    }
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!uploadFile || !data) return;
    setUploading(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append("file", uploadFile);
      fd.append("moduleType", "SKAW");
      fd.append("entityId", String(data.id));
      fd.append("jenisDokumen", jenisDokumen);

      const res = await fetch("/api/files/upload", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: json?.error?.message || "Gagal mengunggah berkas.",
        });
        return;
      }
      setUploadFile(null);
      setFeedback({ type: "success", text: "Berkas persyaratan berhasil diunggah." });
      await loadDetail();
    } finally {
      setUploading(false);
    }
  }

  async function toggleDocStatus(doc: DokumenItem) {
    const nextStatus =
      doc.statusKelengkapan === "DITERIMA" ? "DIPERIKSA" : "DITERIMA";
    const res = await fetch(`/api/files/${doc.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ statusKelengkapan: nextStatus }),
    });
    if (res.ok) {
      await loadDetail();
    }
  }

  async function deleteDoc(docId: number) {
    const res = await fetch(`/api/files/${docId}`, { method: "DELETE" });
    if (res.ok) {
      await loadDetail();
    }
  }

  if (loading) return <p className="text-sm text-gray-500">Memuat detail SKAW...</p>;
  if (!data) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-red-600">Data SKAW tidak ditemukan.</p>
        <Link href="/ahli-waris" className="text-sm text-blue-700 hover:underline">
          &larr; Kembali ke daftar SKAW
        </Link>
      </div>
    );
  }

  const allowedNext = SKAW_ALLOWED_TRANSITIONS[data.statusTerkini];

  return (
    <div className="space-y-6">
      <Link
        href="/ahli-waris"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke Daftar SKAW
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

      {/* Summary Card */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 pb-4">
          <div>
            <p className="text-xs font-mono text-gray-500">
              {data.nomorPengajuan}
              {data.nomorSurat ? ` • No. Surat: ${data.nomorSurat}` : ""}
            </p>
            <h2 className="text-xl font-bold text-gray-900">
              Pewaris: {data.pewaris.namaLengkap}
            </h2>
          </div>
          <span className="inline-flex rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800">
            {SKAW_STAGE_LABELS[data.statusTerkini]}
          </span>
        </div>

        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-sm">
          <div>
            <dt className="text-xs text-gray-500">Pemohon</dt>
            <dd className="font-medium text-gray-900">
              {data.pemohon.namaLengkap} ({data.hubunganPemohon})
            </dd>
          </div>
          <div>
            <dt className="text-xs text-gray-500">Tanggal Pengajuan</dt>
            <dd className="font-medium text-gray-900">
              {String(data.tanggalPengajuan).slice(0, 10)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-gray-500">Tanggal Selesai</dt>
            <dd className="font-medium text-gray-900">
              {data.tanggalSelesai ? String(data.tanggalSelesai).slice(0, 10) : "-"}
            </dd>
          </div>
        </dl>

        <div>
          <p className="text-xs font-semibold uppercase text-gray-500 mb-2">
            Daftar Ahli Waris ({data.ahliWaris.length})
          </p>
          <div className="grid sm:grid-cols-2 gap-2">
            {data.ahliWaris.map((aw) => (
              <div
                key={aw.id}
                className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-sm"
              >
                <p className="font-medium text-gray-900">
                  {aw.penduduk.namaLengkap}
                </p>
                <p className="text-xs text-gray-600">
                  {aw.hubungan} &bull; NIK: {aw.penduduk.nik}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 6-Stage Tracking Update + Timeline */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-blue-600" />
            <h3 className="text-base font-semibold text-gray-900">
              Riwayat Tracking (6 Tahap Kelurahan–Kecamatan)
            </h3>
          </div>

          <ol className="space-y-3 border-l-2 border-blue-200 pl-4">
            {data.tracking.map((t) => (
              <li key={t.id} className="space-y-0.5">
                <p className="text-sm font-semibold text-gray-900">
                  {SKAW_STAGE_LABELS[t.tahap]}
                </p>
                <p className="text-xs text-gray-500">
                  {new Date(t.waktu).toLocaleString("id-ID")}
                  {t.updatedBy ? ` • ${t.updatedBy.namaLengkap}` : ""}
                </p>
                {t.keterangan && (
                  <p className="text-xs text-gray-700">{t.keterangan}</p>
                )}
              </li>
            ))}
          </ol>

          {allowedNext.length > 0 ? (
            <form
              onSubmit={handleAdvanceStage}
              className="pt-4 border-t border-gray-100 space-y-3"
            >
              <p className="text-sm font-semibold text-gray-900">
                Perbarui Tahap Proses
              </p>
              <div>
                <RequiredLabel htmlFor="nextStage">Tahap Berikutnya</RequiredLabel>
                <select
                  id="nextStage"
                  value={nextStage}
                  onChange={(e) => setNextStage(e.target.value as SkawStage)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
                >
                  {allowedNext.map((stage) => (
                    <option key={stage} value={stage}>
                      {SKAW_STAGE_LABELS[stage]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <RequiredLabel htmlFor="trackingNote" required={false}>
                  Keterangan / Catatan Petugas
                </RequiredLabel>
                <textarea
                  id="trackingNote"
                  rows={2}
                  value={trackingNote}
                  onChange={(e) => setTrackingNote(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={updatingStage}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {updatingStage ? "Memperbarui..." : "Simpan Tahap"}
              </button>
            </form>
          ) : (
            <div className="flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2.5 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Pengajuan SKAW telah mencapai tahap akhir (Selesai di Kelurahan).
            </div>
          )}
        </div>

        {/* Berkas Persyaratan */}
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-xs space-y-4">
          <h3 className="text-base font-semibold text-gray-900">
            Berkas Persyaratan ({data.dokumen.length})
          </h3>

          {data.dokumen.length === 0 ? (
            <p className="text-sm text-gray-500">
              Belum ada berkas persyaratan yang diunggah.
            </p>
          ) : (
            <div className="space-y-2.5">
              {data.dokumen.map((doc) => (
                <div
                  key={doc.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 p-3"
                >
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs font-semibold text-gray-700">
                      {doc.jenisDokumen || "Berkas Persyaratan"}
                    </p>
                    <FilePreviewLink
                      documentId={doc.id}
                      fileName={doc.namaFile}
                      sizeBytes={doc.sizeBytes}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleDocStatus(doc)}
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        doc.statusKelengkapan === "DIPERIKSA"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {doc.statusKelengkapan}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteDoc(doc.id)}
                      className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                      aria-label="Hapus berkas"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <form
            onSubmit={handleUpload}
            className="pt-4 border-t border-gray-100 space-y-3"
          >
            <div>
              <RequiredLabel htmlFor="jenisDok">Jenis Berkas</RequiredLabel>
              <select
                id="jenisDok"
                value={jenisDokumen}
                onChange={(e) => setJenisDokumen(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
              >
                <option value="KTP / KK">KTP / KK</option>
                <option value="Akta Kematian">Akta Kematian</option>
                <option value="Surat Pengantar RT/RW">Surat Pengantar RT/RW</option>
                <option value="Surat Pernyataan Ahli Waris">
                  Surat Pernyataan Ahli Waris
                </option>
                <option value="Berkas Lainnya">Berkas Lainnya</option>
              </select>
            </div>
            <FileUploadField
              label="Unggah Berkas (PDF / JPG / PNG)"
              required
              accept="application/pdf,image/jpeg,image/png"
              helperText="Format: PDF, JPG, PNG (maks. 10 MB)"
              file={uploadFile}
              onChange={setUploadFile}
            />
            <button
              type="submit"
              disabled={!uploadFile || uploading}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              {uploading ? "Mengunggah..." : "Unggah Berkas"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
