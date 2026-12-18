"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { ArrowLeft, ExternalLink, MapPin, Trash2, Upload } from "lucide-react";
import { RequiredLabel } from "@/components/common/RequiredLabel";
import { FileUploadField } from "@/components/files/FileUploadField";
import { FilePreviewLink } from "@/components/files/FilePreviewLink";

const InfraMapPreview = dynamic(
  () =>
    import("@/components/map/InfraMapPreview").then((m) => m.InfraMapPreview),
  {
    ssr: false,
    loading: () => (
      <div className="h-72 w-full rounded-xl border border-gray-200 bg-gray-100 flex items-center justify-center text-sm text-gray-500">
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

  async function handleDeleteFile(fileId: number) {
    setFeedback(null);
    const res = await fetch(`/api/files/${fileId}`, { method: "DELETE" });
    if (res.ok) {
      setFeedback({ type: "success", text: "Berkas berhasil dihapus." });
      loadDetail();
    }
  }

  if (loading) {
    return <p className="text-sm text-gray-500">Memuat detail infrastruktur...</p>;
  }

  if (!data) {
    return (
      <div className="space-y-4">
        <Link
          href="/infrastruktur"
          className="inline-flex items-center gap-1.5 text-sm text-blue-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Kembali ke Data Infrastruktur
        </Link>
        <p className="text-sm text-red-600">Data infrastruktur tidak ditemukan.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <Link
            href="/infrastruktur"
            className="inline-flex items-center gap-1.5 text-sm text-blue-700 hover:underline mb-2"
          >
            <ArrowLeft className="h-4 w-4" /> Kembali ke Data Infrastruktur
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">{data.namaAset}</h1>
          <p className="text-sm text-gray-600 mt-0.5">
            <span className="font-mono font-semibold">{data.kodeAset}</span>{" "}
            &bull; {data.jenis} &bull; RT {data.rtRw.rt}/RW {data.rtRw.rw}
          </p>
        </div>
        {data.googleMapsUrl && (
          <a
            href={data.googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 self-start rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            <MapPin className="h-4 w-4" />
            Buka di Google Maps
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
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

      {/* Details */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
        <h2 className="text-base font-semibold text-gray-900">
          Informasi Aset & Inspeksi
        </h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <div>
            <dt className="text-gray-500">Alamat Lokasi</dt>
            <dd className="font-medium text-gray-900 mt-0.5">{data.alamat}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Kondisi</dt>
            <dd className="font-medium text-gray-900 mt-0.5">
              {data.kondisi.replaceAll("_", " ")}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">Penanggung Jawab (PIC)</dt>
            <dd className="font-medium text-gray-900 mt-0.5">
              {data.penanggungJawab ?? "-"}
              {data.noTelpPic ? ` (${data.noTelpPic})` : ""}
            </dd>
          </div>
          {data.jenis === "SALURAN" && (
            <>
              <div>
                <dt className="text-gray-500">Panjang Saluran</dt>
                <dd className="font-medium text-gray-900 mt-0.5">
                  {data.panjangMeter !== null ? `${data.panjangMeter} m` : "-"}
                </dd>
              </div>
              <div>
                <dt className="text-gray-500">Lebar Saluran</dt>
                <dd className="font-medium text-gray-900 mt-0.5">
                  {data.lebarMeter !== null ? `${data.lebarMeter} m` : "-"}
                </dd>
              </div>
            </>
          )}
          <div>
            <dt className="text-gray-500">Tanggal Pengadaan</dt>
            <dd className="font-medium text-gray-900 mt-0.5">
              {data.tanggalPengadaan
                ? String(data.tanggalPengadaan).slice(0, 10)
                : "-"}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">Pemeriksaan Terakhir</dt>
            <dd className="font-medium text-gray-900 mt-0.5">
              {data.tanggalPemeriksaan
                ? String(data.tanggalPemeriksaan).slice(0, 10)
                : "-"}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">Koordinat</dt>
            <dd className="font-mono text-gray-900 mt-0.5">
              {data.latitude !== null && data.longitude !== null
                ? `${data.latitude}, ${data.longitude}`
                : "Belum diisi"}
            </dd>
          </div>
        </dl>

        {data.catatan && (
          <div className="pt-4 border-t border-gray-100 text-sm">
            <p className="text-gray-500">Catatan Inspeksi</p>
            <p className="text-gray-800 mt-1 whitespace-pre-wrap">
              {data.catatan}
            </p>
          </div>
        )}
      </div>

      {/* Map Preview */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-3">
        <h2 className="text-base font-semibold text-gray-900">Peta Lokasi</h2>
        {data.latitude !== null && data.longitude !== null ? (
          <InfraMapPreview
            latitude={data.latitude}
            longitude={data.longitude}
            title={data.namaAset}
            subtitle={data.alamat}
            kondisi={data.kondisi}
          />
        ) : (
          <p className="text-sm text-gray-500">
            Koordinat latitude & longitude belum diisi untuk aset ini.
          </p>
        )}
      </div>

      {/* Documentation & Photos */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
        <h2 className="text-base font-semibold text-gray-900">
          Foto & Dokumentasi Aset ({data.dokumen.length})
        </h2>

        {data.dokumen.length === 0 ? (
          <p className="text-sm text-gray-500">
            Belum ada foto atau dokumen yang diunggah.
          </p>
        ) : (
          <div className="flex flex-wrap gap-3">
            {data.dokumen.map((file) => (
              <div
                key={file.id}
                className="flex items-center gap-2 rounded-lg border border-gray-200 p-2 bg-gray-50"
              >
                <span className="rounded bg-blue-100 px-2 py-0.5 text-[11px] font-medium text-blue-800">
                  {file.jenisDokumen ?? "FOTO"}
                </span>
                <FilePreviewLink
                  documentId={file.id}
                  fileName={file.namaFile}
                  sizeBytes={file.sizeBytes}
                />
                <button
                  type="button"
                  onClick={() => handleDeleteFile(file.id)}
                  className="rounded p-1 text-red-600 hover:bg-red-50"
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
          className="pt-4 border-t border-gray-100 grid grid-cols-1 md:grid-cols-3 gap-4 items-end"
        >
          <div>
            <RequiredLabel required>Jenis Berkas</RequiredLabel>
            <select
              value={docJenis}
              onChange={(e) => setDocJenis(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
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
              helperText="JPG, PNG, WEBP, atau PDF (maks. 10 MB)"
              file={docFile}
              onChange={setDocFile}
            />
          </div>
          <div>
            <button
              type="submit"
              disabled={!docFile || uploading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              {uploading ? "Mengunggah..." : "Unggah Berkas"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
