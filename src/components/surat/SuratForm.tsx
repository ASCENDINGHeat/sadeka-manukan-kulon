"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormPageLayout } from "@/components/common/FormPageLayout";
import { RequiredLabel } from "@/components/common/RequiredLabel";
import { FileUploadField } from "@/components/files/FileUploadField";

export type JenisSurat = "MASUK" | "KELUAR";
export type KategoriAsal = "INTERNAL_PEMKOT" | "LUAR_PEMKOT" | "SURAT_KELUAR";
export type StatusSurat =
  | "DITERIMA"
  | "DIPROSES"
  | "DRAF"
  | "TERKIRIM"
  | "DIARSIPKAN";

export interface SuratFormValues {
  jenis: JenisSurat;
  kategoriAsal: KategoriAsal;
  nomorSurat: string;
  tanggalSurat: string;
  pengirimAtauTujuan: string;
  perihal: string;
  status: StatusSurat;
  keterangan: string;
}

interface SuratFormProps {
  mode: "create" | "edit";
  suratId?: number;
  initialValues?: Partial<SuratFormValues>;
}

const DEFAULT_VALUES: SuratFormValues = {
  jenis: "MASUK",
  kategoriAsal: "INTERNAL_PEMKOT",
  nomorSurat: "",
  tanggalSurat: new Date().toISOString().slice(0, 10),
  pengirimAtauTujuan: "",
  perihal: "",
  status: "DITERIMA",
  keterangan: "",
};

export function SuratForm({ mode, suratId, initialValues }: SuratFormProps) {
  const router = useRouter();
  const [form, setForm] = useState<SuratFormValues>({
    ...DEFAULT_VALUES,
    ...initialValues,
  });
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const url = mode === "edit" && suratId ? `/api/surat/${suratId}` : "/api/surat";
      const method = mode === "edit" ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || "Gagal menyimpan data surat.");
        return;
      }

      const savedId: number = json.data?.id ?? suratId;
      if (pdfFile && savedId) {
        const fd = new FormData();
        fd.append("file", pdfFile);
        fd.append("moduleType", "SURAT");
        fd.append("entityId", String(savedId));
        fd.append(
          "jenisDokumen",
          form.jenis === "MASUK" ? "SURAT_MASUK" : "SURAT_KELUAR"
        );

        const upRes = await fetch("/api/files/upload", {
          method: "POST",
          body: fd,
        });
        if (!upRes.ok) {
          const upJson = await upRes.json();
          setError(
            `Surat tersimpan, tetapi unggah PDF gagal: ${
              upJson?.error?.message || "kesalahan tidak diketahui"
            }`
          );
          return;
        }
      }

      router.push(mode === "edit" && suratId ? `/surat/${suratId}` : "/surat");
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <FormPageLayout
      backHref={mode === "edit" && suratId ? `/surat/${suratId}` : "/surat"}
      backLabel={mode === "edit" ? "Detail Surat" : "Pengelolaan Surat"}
      title={mode === "edit" ? "Edit Surat" : "Tambah Surat"}
      subtitle="Catat surat masuk atau keluar dan lampirkan salinan arsipnya."
      sectionTitle="Rincian persuratan"
      guideText="Untuk surat keluar, kolom Pengirim diganti dengan Tujuan surat. Nomor surat wajib unik pada setiap kategori asal, dan lampiran PDF tersimpan secara privat."
    >
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <RequiredLabel htmlFor="jenisSurat">Jenis surat</RequiredLabel>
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
                  status: nextJenis === "MASUK" ? "DITERIMA" : "DRAF",
                });
              }}
              className="input-field"
            >
              <option value="MASUK">Surat Masuk</option>
              <option value="KELUAR">Surat Keluar</option>
            </select>
          </div>

          <div>
            <RequiredLabel htmlFor="nomorSurat">Nomor surat</RequiredLabel>
            <input
              id="nomorSurat"
              required
              value={form.nomorSurat}
              onChange={(e) => setForm({ ...form, nomorSurat: e.target.value })}
              placeholder="Contoh: 005/SM/V/2026"
              className="input-field"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <RequiredLabel htmlFor="tglSurat">Tanggal surat</RequiredLabel>
            <input
              id="tglSurat"
              type="date"
              required
              value={form.tanggalSurat}
              onChange={(e) => setForm({ ...form, tanggalSurat: e.target.value })}
              className="input-field"
            />
          </div>

          <div>
            <RequiredLabel htmlFor="pihakSurat">
              {form.jenis === "MASUK" ? "Pengirim" : "Tujuan surat"}
            </RequiredLabel>
            <input
              id="pihakSurat"
              required
              value={form.pengirimAtauTujuan}
              onChange={(e) =>
                setForm({ ...form, pengirimAtauTujuan: e.target.value })
              }
              placeholder={
                form.jenis === "MASUK"
                  ? "Nama instansi atau pengirim"
                  : "Nama instansi atau tujuan"
              }
              className="input-field"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <RequiredLabel htmlFor="perihalSurat">Perihal</RequiredLabel>
            <input
              id="perihalSurat"
              required
              value={form.perihal}
              onChange={(e) => setForm({ ...form, perihal: e.target.value })}
              placeholder="Ringkasan perihal surat"
              className="input-field"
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
              className="input-field"
            >
              <option value="DITERIMA">Diterima</option>
              <option value="DIPROSES">Diproses</option>
              <option value="DRAF">Draf</option>
              <option value="TERKIRIM">Terkirim</option>
              <option value="DIARSIPKAN">Diarsipkan</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <RequiredLabel htmlFor="asalSurat">Kategori asal</RequiredLabel>
            <select
              id="asalSurat"
              value={form.kategoriAsal}
              onChange={(e) =>
                setForm({
                  ...form,
                  kategoriAsal: e.target.value as KategoriAsal,
                })
              }
              className="input-field"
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

          <div>
            <RequiredLabel htmlFor="ketSurat" required={false}>
              Keterangan
            </RequiredLabel>
            <input
              id="ketSurat"
              value={form.keterangan}
              onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
              placeholder="Catatan tambahan (opsional)"
              className="input-field"
            />
          </div>
        </div>

        <FileUploadField
          label="Lampiran surat (PDF, maks. 4 MB di Vercel)"
          accept="application/pdf"
          file={pdfFile}
          onChange={setPdfFile}
        />

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
          <Link
            href={mode === "edit" && suratId ? `/surat/${suratId}` : "/surat"}
            className="btn-secondary"
          >
            Batal
          </Link>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? "Menyimpan..." : "Simpan"}
          </button>
        </div>
      </form>
    </FormPageLayout>
  );
}
