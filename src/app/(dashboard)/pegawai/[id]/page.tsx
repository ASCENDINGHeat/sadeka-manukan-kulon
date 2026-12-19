"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Award, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { RequiredLabel } from "@/components/common/RequiredLabel";
import { FileUploadField } from "@/components/files/FileUploadField";
import { FilePreviewLink } from "@/components/files/FilePreviewLink";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { ConfirmDeleteModal } from "@/components/common/ConfirmDeleteModal";

interface DokumenItem {
  id: number;
  jenisDokumen: string | null;
  namaFile: string;
  sizeBytes: number;
  uploadedAt: string;
}

interface DiklatItem {
  id: number;
  namaDiklat: string;
  tanggalDiklat: string;
  penyelenggara: string | null;
  keterangan: string | null;
  dokumen: DokumenItem[];
}

interface PegawaiDetail {
  id: number;
  nip: string;
  nama: string;
  jabatan: string;
  penempatan: string | null;
  statusKepegawaian: "ASN" | "PPPK";
  statusAktif: "AKTIF" | "CUTI" | "NONAKTIF";
  emailDinas: string | null;
  emailPribadi: string | null;
  noTelepon: string | null;
  alamatDomisili: string | null;
  catatan: string | null;
  diklat: DiklatItem[];
  dokumen: DokumenItem[];
}

export default function PegawaiDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [data, setData] = useState<PegawaiDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [diklatForm, setDiklatForm] = useState({
    namaDiklat: "",
    tanggalDiklat: "",
    penyelenggara: "",
    keterangan: "",
  });
  const [diklatFile, setDiklatFile] = useState<File | null>(null);
  const [addingDiklat, setAddingDiklat] = useState(false);

  const [docJenis, setDocJenis] = useState("SK_PENGANGKATAN");
  const [docFile, setDocFile] = useState<File | null>(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<
    | { kind: "diklat"; id: number; name: string }
    | { kind: "file"; id: number; name: string }
    | null
  >(null);
  const [deleting, setDeleting] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/pegawai/${id}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Gagal memuat detail.");
      setData(json.data);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal memuat detail pegawai.",
      });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  async function handleAddDiklat(e: React.FormEvent) {
    e.preventDefault();
    if (!data) return;
    setAddingDiklat(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/pegawai/${data.id}/diklat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(diklatForm),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message ?? "Gagal menambahkan diklat.");
      }

      const createdDiklatId = json.data?.id;
      if (diklatFile && createdDiklatId) {
        const fd = new FormData();
        fd.append("file", diklatFile);
        fd.append("moduleType", "DIKLAT");
        fd.append("entityId", String(createdDiklatId));
        fd.append("jenisDokumen", "SERTIFIKAT");
        const upRes = await fetch("/api/files/upload", {
          method: "POST",
          body: fd,
        });
        if (!upRes.ok) {
          const upJson = await upRes.json().catch(() => ({}));
          throw new Error(
            upJson?.error?.message ??
              "Diklat tersimpan, tetapi sertifikat gagal diunggah."
          );
        }
      }

      setDiklatForm({
        namaDiklat: "",
        tanggalDiklat: "",
        penyelenggara: "",
        keterangan: "",
      });
      setDiklatFile(null);
      setFeedback({ type: "success", text: "Riwayat diklat berhasil ditambahkan." });
      loadDetail();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Terjadi kesalahan.",
      });
    } finally {
      setAddingDiklat(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || !data) return;
    setDeleting(true);
    setFeedback(null);
    try {
      const url =
        deleteTarget.kind === "diklat"
          ? `/api/pegawai/${data.id}/diklat/${deleteTarget.id}`
          : `/api/files/${deleteTarget.id}`;
      const res = await fetch(url, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setFeedback({
          type: "error",
          text: json?.error?.message ?? "Gagal menghapus data.",
        });
        return;
      }
      const successMsg =
        deleteTarget.kind === "diklat"
          ? "Riwayat diklat berhasil dihapus."
          : "Berkas berhasil dihapus.";
      setDeleteTarget(null);
      setFeedback({ type: "success", text: successMsg });
      loadDetail();
    } finally {
      setDeleting(false);
    }
  }

  async function handleUploadDoc(e: React.FormEvent) {
    e.preventDefault();
    if (!data || !docFile) return;
    setUploadingDoc(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append("file", docFile);
      fd.append("moduleType", "PEGAWAI");
      fd.append("entityId", String(data.id));
      fd.append("jenisDokumen", docJenis);

      const res = await fetch("/api/files/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message ?? "Gagal mengunggah dokumen.");
      }
      setDocFile(null);
      setFeedback({ type: "success", text: "Dokumen pegawai berhasil diunggah." });
      loadDetail();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal mengunggah dokumen.",
      });
    } finally {
      setUploadingDoc(false);
    }
  }

  if (loading) {
    return (
      <p className="text-sm text-[var(--text-muted)]">Memuat detail pegawai...</p>
    );
  }
  if (!data) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-red-600">Data pegawai tidak ditemukan.</p>
        <Link
          href="/pegawai"
          className="text-sm font-medium text-[var(--text-primary)] underline"
        >
          Kembali ke Data Pegawai
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        backHref="/pegawai"
        backLabel="Data Pegawai"
        title={data.nama}
        subtitle={`NIP ${data.nip} · ${data.jabatan}`}
        action={
          <Link href={`/pegawai/${data.id}/edit`} className="btn-secondary">
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit Pegawai</span>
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

      {/* Biodata */}
      <div className="surface-card p-6 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Biodata &amp; Kepegawaian
          </h2>
          <div className="flex items-center gap-2">
            <StatusBadge label={data.statusKepegawaian} showDot={false} />
            <StatusBadge
              label={
                data.statusAktif === "AKTIF"
                  ? "Aktif"
                  : data.statusAktif === "CUTI"
                  ? "Cuti"
                  : "Nonaktif"
              }
              tone={
                data.statusAktif === "AKTIF"
                  ? "success"
                  : data.statusAktif === "CUTI"
                  ? "warning"
                  : "danger"
              }
            />
          </div>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-y-5 gap-x-8 text-sm">
          <div>
            <dt className="text-xs text-[var(--text-muted)]">Jabatan</dt>
            <dd className="mt-1 font-semibold text-[var(--text-primary)]">
              {data.jabatan}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--text-muted)]">Penempatan / Seksi</dt>
            <dd className="mt-1 font-semibold text-[var(--text-primary)]">
              {data.penempatan ?? "-"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--text-muted)]">Nomor telepon</dt>
            <dd className="mt-1 font-semibold text-[var(--text-primary)] tabular-nums">
              {data.noTelepon ?? "-"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--text-muted)]">Email dinas</dt>
            <dd className="mt-1 font-semibold text-[var(--text-primary)]">
              {data.emailDinas ?? "-"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--text-muted)]">Email pribadi</dt>
            <dd className="mt-1 font-semibold text-[var(--text-primary)]">
              {data.emailPribadi ?? "-"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--text-muted)]">Alamat domisili</dt>
            <dd className="mt-1 font-semibold text-[var(--text-primary)]">
              {data.alamatDomisili ?? "-"}
            </dd>
          </div>
        </dl>

        {data.catatan && (
          <div className="pt-4 border-t border-[var(--border-subtle)] text-sm">
            <p className="text-xs text-[var(--text-muted)]">Catatan</p>
            <p className="mt-1 text-[var(--text-secondary)]">{data.catatan}</p>
          </div>
        )}
      </div>

      {/* Riwayat Diklat */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 surface-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-[var(--text-secondary)]" />
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Riwayat Diklat ({data.diklat.length})
            </h2>
          </div>

          {data.diklat.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">
              Belum ada riwayat diklat tercatat.
            </p>
          ) : (
            <div className="space-y-3">
              {data.diklat.map((dk) => (
                <div
                  key={dk.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[var(--text-primary)] text-sm">
                        {dk.namaDiklat}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        {dk.tanggalDiklat.slice(0, 10)}
                        {dk.penyelenggara ? ` · ${dk.penyelenggara}` : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({
                          kind: "diklat",
                          id: dk.id,
                          name: dk.namaDiklat,
                        })
                      }
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                      title="Hapus Diklat"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  {dk.keterangan && (
                    <p className="text-xs text-[var(--text-secondary)]">
                      {dk.keterangan}
                    </p>
                  )}
                  {dk.dokumen.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {dk.dokumen.map((file) => (
                        <FilePreviewLink
                          key={file.id}
                          documentId={file.id}
                          fileName={file.namaFile}
                          sizeBytes={file.sizeBytes}
                        />
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 surface-card p-6">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-4 flex items-center gap-1.5">
            <Plus className="h-4 w-4" />
            <span>Tambah Riwayat Diklat</span>
          </h3>
          <form onSubmit={handleAddDiklat} className="space-y-3.5">
            <div>
              <RequiredLabel required>Nama diklat</RequiredLabel>
              <input
                type="text"
                required
                value={diklatForm.namaDiklat}
                onChange={(e) =>
                  setDiklatForm({ ...diklatForm, namaDiklat: e.target.value })
                }
                className="input-field"
              />
            </div>
            <div>
              <RequiredLabel required>Tanggal diklat</RequiredLabel>
              <input
                type="date"
                required
                value={diklatForm.tanggalDiklat}
                onChange={(e) =>
                  setDiklatForm({ ...diklatForm, tanggalDiklat: e.target.value })
                }
                className="input-field"
              />
            </div>
            <div>
              <RequiredLabel required={false}>Penyelenggara</RequiredLabel>
              <input
                type="text"
                value={diklatForm.penyelenggara}
                onChange={(e) =>
                  setDiklatForm({ ...diklatForm, penyelenggara: e.target.value })
                }
                className="input-field"
              />
            </div>
            <div>
              <RequiredLabel required={false}>Keterangan</RequiredLabel>
              <input
                type="text"
                value={diklatForm.keterangan}
                onChange={(e) =>
                  setDiklatForm({ ...diklatForm, keterangan: e.target.value })
                }
                className="input-field"
              />
            </div>
            <FileUploadField
              label="Sertifikat Diklat (PDF/Foto)"
              accept="application/pdf,image/jpeg,image/png"
              helperText="PDF, JPG, atau PNG"
              file={diklatFile}
              onChange={setDiklatFile}
            />
            <button
              type="submit"
              disabled={addingDiklat}
              className="btn-primary w-full"
            >
              {addingDiklat ? "Menyimpan..." : "Simpan Diklat"}
            </button>
          </form>
        </div>
      </div>

      {/* Dokumen Pendukung Pegawai */}
      <div className="surface-card p-6 space-y-4">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">
          Dokumen Pendukung Pegawai ({data.dokumen.length})
        </h2>

        {data.dokumen.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">
            Belum ada dokumen pendukung yang diunggah.
          </p>
        ) : (
          <div className="flex flex-wrap gap-3">
            {data.dokumen.map((file) => (
              <div
                key={file.id}
                className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] p-2 bg-[var(--bg-subtle)]"
              >
                <StatusBadge
                  label={(file.jenisDokumen ?? "DOKUMEN").replace(/_/g, " ")}
                  showDot={false}
                />
                <FilePreviewLink
                  documentId={file.id}
                  fileName={file.namaFile}
                  sizeBytes={file.sizeBytes}
                />
                <button
                  type="button"
                  onClick={() =>
                    setDeleteTarget({
                      kind: "file",
                      id: file.id,
                      name: file.namaFile,
                    })
                  }
                  className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                  title="Hapus berkas"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        <form
          onSubmit={handleUploadDoc}
          className="pt-4 border-t border-[var(--border-subtle)] grid grid-cols-1 md:grid-cols-3 gap-4 items-end"
        >
          <div>
            <RequiredLabel required>Jenis dokumen</RequiredLabel>
            <select
              value={docJenis}
              onChange={(e) => setDocJenis(e.target.value)}
              className="input-field"
            >
              <option value="SK_PENGANGKATAN">SK Pengangkatan</option>
              <option value="ID_CARD">ID Card / Kartu Pegawai</option>
              <option value="KTP">KTP</option>
              <option value="IJAZAH">Ijazah</option>
              <option value="LAINNYA">Lainnya</option>
            </select>
          </div>
          <div>
            <FileUploadField
              label="Berkas Dokumen"
              required
              accept="application/pdf,image/jpeg,image/png"
              helperText="PDF, JPG, atau PNG"
              file={docFile}
              onChange={setDocFile}
            />
          </div>
          <div>
            <button
              type="submit"
              disabled={!docFile || uploadingDoc}
              className="btn-primary w-full"
            >
              <Upload className="h-4 w-4" />
              <span>{uploadingDoc ? "Mengunggah..." : "Unggah Dokumen"}</span>
            </button>
          </div>
        </form>
      </div>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title={
          deleteTarget?.kind === "diklat"
            ? "Hapus riwayat diklat ini?"
            : "Hapus berkas pegawai ini?"
        }
        itemName={deleteTarget?.name ?? ""}
        description={
          deleteTarget
            ? deleteTarget.kind === "diklat"
              ? `Riwayat diklat “${deleteTarget.name}” beserta sertifikatnya akan dihapus secara permanen. Tindakan ini tidak dapat dibatalkan.`
              : `Berkas “${deleteTarget.name}” akan dihapus secara permanen. Tindakan ini tidak dapat dibatalkan.`
            : undefined
        }
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
