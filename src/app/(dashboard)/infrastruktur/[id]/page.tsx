"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { ExternalLink, MapPin, Pencil, Trash2, Upload } from "lucide-react";
import { RequiredLabel } from "@/components/common/RequiredLabel";
import { FileUploadField } from "@/components/files/FileUploadField";
import { FilePreviewLink } from "@/components/files/FilePreviewLink";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { ConfirmDeleteModal } from "@/components/common/ConfirmDeleteModal";

const InfraMapPreview = dynamic(
  () =>
    import("@/components/map/InfraMapPreview").then((m) => m.InfraMapPreview),
  {
    ssr: false,
    loading: () => (
      <div className="h-72 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] flex items-center justify-center text-sm text-[var(--text-muted)]">
        Memuat peta lokasi...
      </div>
    ),
  }
);

interface DokumenItem {
  id: number;
  jenisDokumen: string | null;
  namaFile: string;
  mimeType: string;
  sizeBytes: number;
}

interface InfrastrukturDetail {
  id: number;
  kodeAset: string;
  jenis: "SALURAN" | "PJU" | "CCTV";
  namaAset: string;
  alamat: string;
  rtRw: { rt: string; rw: string };
  latitude: number | null;
  longitude: number | null;
  googleMapsUrl: string | null;
  kondisi: "BAIK" | "PEMELIHARAAN" | "PERLU_PERBAIKAN";
  penanggungJawab: string | null;
  noTelpPic: string | null;
  panjangMeter: number | null;
  lebarMeter: number | null;
  tanggalPengadaan: string | null;
  tanggalPemeriksaan: string | null;
  catatan: string | null;
  dokumen: DokumenItem[];
}

export default function InfrastrukturDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [data, setData] = useState<InfrastrukturDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [docJenis, setDocJenis] = useState("FOTO_ASET");
  const [docFile, setDocFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DokumenItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/infrastruktur/${id}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Gagal memuat detail.");
      setData(json.data);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal memuat data.",
      });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!data || !docFile) return;
    setUploading(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append("file", docFile);
      fd.append("moduleType", "INFRASTRUKTUR");
      fd.append("entityId", String(data.id));
      fd.append("jenisDokumen", docJenis);

      const res = await fetch("/api/files/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message ?? "Gagal mengunggah berkas.");
      }

      setDocFile(null);
      setFeedback({ type: "success", text: "Dokumentasi berhasil diunggah." });
      loadDetail();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal mengunggah berkas.",
      });
    } finally {
      setUploading(false);
    }
  }

  async function handleConfirmDeleteFile() {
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
          text: json?.error?.message ?? "Gagal menghapus berkas.",
        });
        return;
      }
      setDeleteTarget(null);
      setFeedback({ type: "success", text: "Berkas berhasil dihapus." });
      loadDetail();
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <p className="text-sm text-[var(--text-muted)]">
        Memuat detail infrastruktur...
      </p>
    );
  }
  if (!data) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-red-600">Data infrastruktur tidak ditemukan.</p>
        <Link
          href="/infrastruktur"
          className="text-sm font-medium text-[var(--text-primary)] underline"
        >
          Kembali ke Data Infrastruktur
        </Link>
      </div>
    );
  }

  const kondisiLabel =
    data.kondisi === "BAIK"
      ? "Baik"
      : data.kondisi === "PEMELIHARAAN"
      ? "Pemeliharaan"
      : "Perlu Perbaikan";

  return (
    <div className="space-y-6">
      <PageHeader
        backHref="/infrastruktur"
        backLabel="Data Infrastruktur"
        title="Detail Lokasi Infrastruktur"
        subtitle={`${data.kodeAset} · ${data.namaAset}`}
        action={
          <div className="flex items-center gap-2">
            {data.googleMapsUrl && (
              <a
                href={data.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary"
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>Google Maps</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
            <Link
              href={`/infrastruktur/${data.id}/edit`}
              className="btn-secondary"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit Infrastruktur</span>
            </Link>
          </div>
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

      {/* Map + Rincian Aset & Kondisi Terkini */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 surface-card p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Titik lokasi aset
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                {data.alamat} · RT {data.rtRw.rt} / RW {data.rtRw.rw}
              </p>
            </div>
            <StatusBadge
              label={
                data.latitude !== null && data.longitude !== null
                  ? "Peta interaktif"
                  : "Tanpa koordinat"
              }
              showDot={false}
            />
          </div>

          {data.latitude !== null && data.longitude !== null ? (
            <InfraMapPreview
              latitude={data.latitude}
              longitude={data.longitude}
              title={data.namaAset}
              subtitle={data.alamat}
              kondisi={data.kondisi}
            />
          ) : (
            <div className="h-64 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] flex flex-col items-center justify-center gap-2 text-center p-6">
              <MapPin className="h-6 w-6 text-[var(--text-muted)]" />
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Koordinat belum diisi
              </p>
              <p className="text-xs text-[var(--text-muted)] max-w-xs">
                Tambahkan latitude &amp; longitude melalui tombol Edit Infrastruktur
                untuk menampilkan titik lokasi pada peta.
              </p>
            </div>
          )}

          {data.latitude !== null && data.longitude !== null && (
            <p className="text-xs text-[var(--text-muted)] tabular-nums">
              Koordinat: {data.latitude}, {data.longitude}
            </p>
          )}
        </section>

        <aside className="lg:col-span-4 space-y-4">
          <div className="surface-card p-6 space-y-4">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Rincian aset
            </h2>

            <dl className="space-y-3.5 text-sm">
              <div>
                <dt className="text-xs text-[var(--text-muted)]">
                  Jenis infrastruktur
                </dt>
                <dd className="mt-0.5 font-semibold text-[var(--text-primary)]">
                  {data.jenis === "SALURAN"
                    ? "Saluran"
                    : data.jenis}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--text-muted)]">Alamat</dt>
                <dd className="mt-0.5 font-semibold text-[var(--text-primary)]">
                  {data.alamat}, RT {data.rtRw.rt} / RW {data.rtRw.rw}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--text-muted)]">Wilayah</dt>
                <dd className="mt-0.5 font-semibold text-[var(--text-primary)]">
                  Manukan Kulon, Tandes, Surabaya
                </dd>
              </div>
              {data.jenis === "SALURAN" &&
                (data.panjangMeter !== null || data.lebarMeter !== null) && (
                  <div>
                    <dt className="text-xs text-[var(--text-muted)]">Dimensi</dt>
                    <dd className="mt-0.5 font-semibold text-[var(--text-primary)]">
                      Panjang {data.panjangMeter ?? "-"} m · Lebar{" "}
                      {data.lebarMeter ?? "-"} m
                    </dd>
                  </div>
                )}
              <div>
                <dt className="text-xs text-[var(--text-muted)]">
                  Penanggung jawab
                </dt>
                <dd className="mt-0.5 font-semibold text-[var(--text-primary)]">
                  {data.penanggungJawab ?? "-"}
                  {data.noTelpPic ? ` (${data.noTelpPic})` : ""}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--text-muted)]">
                  Pemeriksaan terakhir
                </dt>
                <dd className="mt-0.5 font-semibold text-[var(--text-primary)]">
                  {data.tanggalPemeriksaan
                    ? String(data.tanggalPemeriksaan).slice(0, 10)
                    : "-"}
                </dd>
              </div>
            </dl>
          </div>

          <div className="surface-card p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Kondisi terkini
              </h2>
              <StatusBadge
                label={kondisiLabel}
                tone={
                  data.kondisi === "BAIK"
                    ? "success"
                    : data.kondisi === "PEMELIHARAAN"
                    ? "warning"
                    : "danger"
                }
                showDot={false}
              />
            </div>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)] whitespace-pre-wrap">
              {data.catatan || "Belum ada catatan inspeksi untuk aset ini."}
            </p>
          </div>
        </aside>
      </div>

      {/* Dokumentasi */}
      <section className="surface-card p-6 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Dokumentasi
          </h2>
          <StatusBadge
            label={`${data.dokumen.length} berkas`}
            showDot={false}
          />
        </div>

        {data.dokumen.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">
            Belum ada foto atau dokumen teknis yang diunggah.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data.dokumen.map((file) => (
              <div
                key={file.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3"
              >
                <div className="min-w-0 space-y-1">
                  <StatusBadge
                    label={(file.jenisDokumen ?? "FOTO").replace(/_/g, " ")}
                    showDot={false}
                  />
                  <FilePreviewLink
                    documentId={file.id}
                    fileName={file.namaFile}
                    sizeBytes={file.sizeBytes}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(file)}
                  className="rounded-lg p-2 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] cursor-pointer transition-colors shrink-0"
                  title="Hapus berkas"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        <form
          onSubmit={handleUpload}
          className="pt-4 border-t border-[var(--border-subtle)] grid grid-cols-1 md:grid-cols-3 gap-4 items-end"
        >
          <div>
            <RequiredLabel required>Jenis berkas</RequiredLabel>
            <select
              value={docJenis}
              onChange={(e) => setDocJenis(e.target.value)}
              className="input-field"
            >
              <option value="FOTO_ASET">Foto Aset</option>
              <option value="FOTO_INSPEKSI">Foto Inspeksi</option>
              <option value="DOKUMEN_TEKNIS">Dokumen Teknis (PDF)</option>
            </select>
          </div>
          <div>
            <FileUploadField
              label="Unggah Foto / PDF"
              required
              accept="image/jpeg,image/png,image/webp,application/pdf"
              helperText="JPG, PNG, WEBP, atau PDF"
              file={docFile}
              onChange={setDocFile}
            />
          </div>
          <div>
            <button
              type="submit"
              disabled={!docFile || uploading}
              className="btn-primary w-full"
            >
              <Upload className="h-4 w-4" />
              <span>{uploading ? "Mengunggah..." : "Unggah Berkas"}</span>
            </button>
          </div>
        </form>
      </section>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Hapus dokumentasi ini?"
        itemName={deleteTarget?.namaFile ?? ""}
        description={
          deleteTarget
            ? `Berkas “${deleteTarget.namaFile}” akan dihapus secara permanen. Tindakan ini tidak dapat dibatalkan.`
            : undefined
        }
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDeleteFile}
      />
    </div>
  );
}
