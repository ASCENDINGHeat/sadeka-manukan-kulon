"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  FileText,
  Trash2,
  Upload,
} from "lucide-react";
import { RequiredLabel } from "@/components/common/RequiredLabel";
import { FilePreviewLink } from "@/components/files/FilePreviewLink";
import { FileUploadField } from "@/components/files/FileUploadField";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { ConfirmDeleteModal } from "@/components/common/ConfirmDeleteModal";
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

const REQUIRED_SKAW_DOCS = [
  "Identitas pemohon",
  "Kartu keluarga",
  "Akta kematian",
] as const;

export default function SkawDetailPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<SkawDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [nextStage, setNextStage] = useState<SkawStage | "">("");
  const [trackingNote, setTrackingNote] = useState("");
  const [updatingStage, setUpdatingStage] = useState(false);

  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [jenisDokumen, setJenisDokumen] = useState("Identitas pemohon");
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DokumenItem | null>(null);
  const [deleting, setDeleting] = useState(false);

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
      setFeedback({
        type: "success",
        text: "Tahap tracking SKAW berhasil diperbarui.",
      });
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
      setFeedback({
        type: "success",
        text: "Berkas persyaratan berhasil diunggah.",
      });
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
          text: json?.error?.message || "Gagal menghapus berkas.",
        });
        return;
      }
      setDeleteTarget(null);
      setFeedback({ type: "success", text: "Berkas persyaratan berhasil dihapus." });
      await loadDetail();
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <p className="text-sm text-[var(--text-muted)]">Memuat tracking SKAW...</p>
    );
  }
  if (!data) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-red-600">Data SKAW tidak ditemukan.</p>
        <Link
          href="/ahli-waris"
          className="text-sm font-medium text-[var(--text-primary)] underline"
        >
          Kembali ke Surat Keterangan Ahli Waris
        </Link>
      </div>
    );
  }

  const allowedNext = SKAW_ALLOWED_TRANSITIONS[data.statusTerkini];
  const lastUpdate = data.tracking[data.tracking.length - 1]?.waktu;
  const uploadedTypes = new Set(
    data.dokumen.map((d) => (d.jenisDokumen ?? "").trim().toLowerCase())
  );
  const missingRequiredDocs = REQUIRED_SKAW_DOCS.filter(
    (req) => !uploadedTypes.has(req.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader
        backHref="/ahli-waris"
        backLabel="Surat Keterangan Ahli Waris"
        title="Tracking Pengajuan Ahli Waris"
        subtitle={`Pantau tahapan verifikasi dan penerbitan surat · ${data.nomorPengajuan}`}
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

      {/* Ringkasan Pengajuan */}
      <section className="surface-card p-6 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Ringkasan pengajuan
          </h2>
          <StatusBadge
            label={SKAW_STAGE_LABELS[data.statusTerkini]}
            showDot={false}
          />
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-y-4 gap-x-8 text-sm">
          <div>
            <dt className="text-xs text-[var(--text-muted)]">Nama pemohon</dt>
            <dd className="mt-1 font-semibold text-[var(--text-primary)]">
              {data.pemohon.namaLengkap}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--text-muted)]">Nama pewaris</dt>
            <dd className="mt-1 font-semibold text-[var(--text-primary)]">
              {data.pewaris.namaLengkap}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--text-muted)]">Tanggal masuk</dt>
            <dd className="mt-1 font-semibold text-[var(--text-primary)]">
              {String(data.tanggalPengajuan).slice(0, 10)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--text-muted)]">
              Pembaruan terakhir
            </dt>
            <dd className="mt-1 font-semibold text-[var(--text-primary)]">
              {lastUpdate ? new Date(lastUpdate).toLocaleString("id-ID") : "-"}
            </dd>
          </div>
        </dl>

        <div className="pt-4 border-t border-[var(--border-subtle)]">
          <p className="text-xs text-[var(--text-muted)] mb-2.5">
            Daftar ahli waris ({data.ahliWaris.length})
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {data.ahliWaris.map((aw) => (
              <div
                key={aw.id}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs"
              >
                <p className="font-semibold text-[var(--text-primary)]">
                  {aw.penduduk.namaLengkap}
                </p>
                <p className="text-[var(--text-muted)] mt-0.5">
                  {aw.hubungan} · NIK {aw.penduduk.nik}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Lini Masa Pengajuan + Dokumen Pendukung */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Lini Masa Pengajuan */}
        <section className="lg:col-span-7 surface-card p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Lini masa pengajuan
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Urutan proses dari penerimaan hingga penerbitan.
            </p>
          </div>

          <ol className="space-y-4">
            {data.tracking.map((t, idx) => {
              const isLatest = idx === data.tracking.length - 1;
              return (
                <li key={t.id} className="flex items-start gap-3.5">
                  <div
                    className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
                    style={{
                      backgroundColor: "var(--brand-primary)",
                      color: "var(--brand-primary-text)",
                    }}
                  >
                    {isLatest && data.statusTerkini !== "SELESAI_DI_KELURAHAN" ? (
                      idx + 1
                    ) : (
                      <Check className="h-3.5 w-3.5" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        {SKAW_STAGE_LABELS[t.tahap]}
                      </p>
                      <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                        {new Date(t.waktu).toLocaleString("id-ID")}
                      </span>
                    </div>
                    {t.keterangan && (
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                        {t.keterangan}
                      </p>
                    )}
                    {t.updatedBy && (
                      <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                        Dicatat oleh {t.updatedBy.namaLengkap}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>

          {allowedNext.length > 0 ? (
            <form
              onSubmit={handleAdvanceStage}
              className="pt-5 border-t border-[var(--border-subtle)] space-y-3.5"
            >
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                Perbarui tahap proses
              </p>
              <div>
                <RequiredLabel htmlFor="nextStage">Tahap berikutnya</RequiredLabel>
                <select
                  id="nextStage"
                  value={nextStage}
                  onChange={(e) => setNextStage(e.target.value as SkawStage)}
                  className="input-field"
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
                  Keterangan petugas
                </RequiredLabel>
                <textarea
                  id="trackingNote"
                  rows={2}
                  value={trackingNote}
                  onChange={(e) => setTrackingNote(e.target.value)}
                  className="input-field"
                />
              </div>
              <button
                type="submit"
                disabled={updatingStage}
                className="btn-primary"
              >
                {updatingStage ? "Memperbarui..." : "Simpan Tahap"}
              </button>
            </form>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-3 text-xs font-medium text-[var(--text-primary)]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                Pengajuan SKAW telah mencapai tahap akhir (Selesai di Kelurahan).
              </span>
            </div>
          )}
        </section>

        {/* Right: Dokumen Pendukung */}
        <aside className="lg:col-span-5 surface-card p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Dokumen pendukung
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Kelengkapan berkas yang masuk ({data.dokumen.length}).
            </p>
          </div>

          {missingRequiredDocs.length > 0 ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-800"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
              <div className="space-y-1">
                <p className="font-semibold">Berkas persyaratan wajib belum lengkap</p>
                <p>
                  Belum diunggah: {missingRequiredDocs.join(", ")}.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>Seluruh berkas persyaratan wajib telah diunggah.</span>
            </div>
          )}

          {data.dokumen.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">
              Belum ada berkas persyaratan yang diunggah.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {data.dokumen.map((doc) => (
                <div
                  key={doc.id}
                  className="py-3 first:pt-0 last:pb-0 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
                      <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                        {doc.jenisDokumen || "Berkas Persyaratan"}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleDocStatus(doc)}
                        title="Klik untuk ubah status kelengkapan"
                      >
                        <StatusBadge
                          label={
                            doc.statusKelengkapan === "DIPERIKSA"
                              ? "Diperiksa"
                              : "Diterima"
                          }
                          tone={
                            doc.statusKelengkapan === "DIPERIKSA"
                              ? "success"
                              : "warning"
                          }
                          showDot={false}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(doc)}
                        className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                        aria-label="Hapus berkas"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <FilePreviewLink
                    documentId={doc.id}
                    fileName={doc.namaFile}
                    sizeBytes={doc.sizeBytes}
                  />
                </div>
              ))}
            </div>
          )}

          <form
            onSubmit={handleUpload}
            className="pt-4 border-t border-[var(--border-subtle)] space-y-3"
          >
            <div>
              <RequiredLabel htmlFor="jenisDok">Jenis berkas</RequiredLabel>
              <select
                id="jenisDok"
                value={jenisDokumen}
                onChange={(e) => setJenisDokumen(e.target.value)}
                className="input-field"
              >
                <option value="Identitas pemohon">Identitas pemohon</option>
                <option value="Kartu keluarga">Kartu keluarga</option>
                <option value="Akta kematian">Akta kematian</option>
                <option value="Surat Pengantar RT/RW">
                  Surat Pengantar RT/RW
                </option>
                <option value="Surat Pernyataan Ahli Waris">
                  Surat Pernyataan Ahli Waris
                </option>
                <option value="Berkas Lainnya">Berkas Lainnya</option>
              </select>
            </div>
            <FileUploadField
              label="Unggah berkas (PDF / JPG / PNG)"
              required
              accept="application/pdf,image/jpeg,image/png"
              helperText="Format: PDF, JPG, PNG"
              file={uploadFile}
              onChange={setUploadFile}
            />
            <button
              type="submit"
              disabled={!uploadFile || uploading}
              className="btn-primary w-full"
            >
              <Upload className="h-4 w-4" />
              <span>{uploading ? "Mengunggah..." : "Unggah Berkas"}</span>
            </button>
          </form>
        </aside>
      </div>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Hapus berkas persyaratan ini?"
        itemName={deleteTarget?.namaFile ?? ""}
        description={
          deleteTarget
            ? `Berkas “${deleteTarget.namaFile}” akan dihapus secara permanen. Tindakan ini tidak dapat dibatalkan.`
            : undefined
        }
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDeleteDoc}
      />
    </div>
  );
}
