"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormPageLayout } from "@/components/common/FormPageLayout";
import { RequiredLabel } from "@/components/common/RequiredLabel";
import {
  PendudukAutocomplete,
  type PendudukOption,
} from "@/components/penduduk/PendudukAutocomplete";

export type KategoriKesejahteraan =
  | "STUNTING"
  | "IBU_HAMIL"
  | "RUTILAHU"
  | "PUTUS_SEKOLAH";

export type StatusKesejahteraan =
  | "BELUM_DITANGANI"
  | "PEMANTAUAN"
  | "TINDAK_LANJUT"
  | "DIAJUKAN"
  | "VERIFIKASI"
  | "PENDAMPINGAN"
  | "SELESAI";

export interface KesejahteraanFormValues {
  kategori: KategoriKesejahteraan;
  status: StatusKesejahteraan;
  tanggalPendataan: string;
  usiaBulan: string;
  usiaKehamilanMinggu: string;
  jenjangTerakhir: string;
  catatan: string;
}

export const KESEJAHTERAAN_TABS: {
  value: KategoriKesejahteraan;
  label: string;
}[] = [
  { value: "STUNTING", label: "Stunting" },
  { value: "IBU_HAMIL", label: "Ibu Hamil" },
  { value: "RUTILAHU", label: "Rutilahu" },
  { value: "PUTUS_SEKOLAH", label: "Putus Sekolah" },
];

export const KESEJAHTERAAN_STATUS_OPTIONS: {
  value: StatusKesejahteraan;
  label: string;
}[] = [
  { value: "BELUM_DITANGANI", label: "Belum Ditangani" },
  { value: "PEMANTAUAN", label: "Pemantauan" },
  { value: "TINDAK_LANJUT", label: "Tindak Lanjut" },
  { value: "DIAJUKAN", label: "Diajukan" },
  { value: "VERIFIKASI", label: "Verifikasi" },
  { value: "PENDAMPINGAN", label: "Pendampingan" },
  { value: "SELESAI", label: "Selesai" },
];

interface KesejahteraanFormProps {
  mode: "create" | "edit";
  recordId?: number;
  initialPenduduk?: PendudukOption | null;
  initialValues?: Partial<KesejahteraanFormValues>;
}

const DEFAULT_VALUES: KesejahteraanFormValues = {
  kategori: "STUNTING",
  status: "PEMANTAUAN",
  tanggalPendataan: new Date().toISOString().slice(0, 10),
  usiaBulan: "",
  usiaKehamilanMinggu: "",
  jenjangTerakhir: "",
  catatan: "",
};

export function KesejahteraanForm({
  mode,
  recordId,
  initialPenduduk = null,
  initialValues,
}: KesejahteraanFormProps) {
  const router = useRouter();
  const [selectedPenduduk, setSelectedPenduduk] =
    useState<PendudukOption | null>(initialPenduduk);
  const [form, setForm] = useState<KesejahteraanFormValues>({
    ...DEFAULT_VALUES,
    ...initialValues,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!selectedPenduduk) {
      setError("Penduduk terkait wajib dipilih dari Data Penduduk.");
      return;
    }

    setSaving(true);
    try {
      const url =
        mode === "edit" && recordId
          ? `/api/kesejahteraan/${recordId}`
          : "/api/kesejahteraan";
      const method = mode === "edit" ? "PATCH" : "POST";

      const payload = {
        pendudukId: selectedPenduduk.id,
        kategori: form.kategori,
        status: form.status,
        tanggalPendataan: form.tanggalPendataan,
        usiaBulan: form.kategori === "STUNTING" ? form.usiaBulan : null,
        usiaKehamilanMinggu:
          form.kategori === "IBU_HAMIL" ? form.usiaKehamilanMinggu : null,
        jenjangTerakhir:
          form.kategori === "PUTUS_SEKOLAH" ? form.jenjangTerakhir : null,
        catatan: form.catatan,
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || "Gagal menyimpan data kesejahteraan.");
        return;
      }

      router.push(
        mode === "edit" && recordId
          ? `/kesejahteraan/${recordId}`
          : `/kesejahteraan?kategori=${form.kategori}`
      );
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <FormPageLayout
      backHref={
        mode === "edit" && recordId
          ? `/kesejahteraan/${recordId}`
          : "/kesejahteraan"
      }
      backLabel={mode === "edit" ? "Detail Kesejahteraan" : "Data Kesejahteraan"}
      title={
        mode === "edit" ? "Edit Data Kesejahteraan" : "Tambah Data Kesejahteraan"
      }
      subtitle="Catat atau perbarui pendataan dan tindak lanjut program kesejahteraan warga."
      sectionTitle="Rincian program kesejahteraan"
      guideText="Nama warga akan otomatis disamarkan menjadi inisial pada daftar tabel untuk menjaga privasi. Pilih warga dari Data Penduduk agar data RT/RW dan identitas selalu sinkron."
    >
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <PendudukAutocomplete
          label="Penduduk terkait"
          required
          value={selectedPenduduk}
          onChange={setSelectedPenduduk}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <RequiredLabel required>Kategori program</RequiredLabel>
            <select
              value={form.kategori}
              onChange={(e) =>
                setForm({
                  ...form,
                  kategori: e.target.value as KategoriKesejahteraan,
                })
              }
              className="input-field"
            >
              {KESEJAHTERAAN_TABS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <RequiredLabel required>Status penanganan</RequiredLabel>
            <select
              value={form.status}
              onChange={(e) =>
                setForm({
                  ...form,
                  status: e.target.value as StatusKesejahteraan,
                })
              }
              className="input-field"
            >
              {KESEJAHTERAAN_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <RequiredLabel required>Tanggal pendataan</RequiredLabel>
            <input
              type="date"
              required
              value={form.tanggalPendataan}
              onChange={(e) =>
                setForm({ ...form, tanggalPendataan: e.target.value })
              }
              className="input-field"
            />
          </div>

          {form.kategori === "STUNTING" && (
            <div>
              <RequiredLabel required={false}>Usia balita (bulan)</RequiredLabel>
              <input
                type="number"
                min={0}
                max={120}
                value={form.usiaBulan}
                onChange={(e) =>
                  setForm({ ...form, usiaBulan: e.target.value })
                }
                placeholder="Contoh: 24"
                className="input-field"
              />
            </div>
          )}

          {form.kategori === "IBU_HAMIL" && (
            <div>
              <RequiredLabel required={false}>
                Usia kehamilan (minggu)
              </RequiredLabel>
              <input
                type="number"
                min={1}
                max={45}
                value={form.usiaKehamilanMinggu}
                onChange={(e) =>
                  setForm({ ...form, usiaKehamilanMinggu: e.target.value })
                }
                placeholder="Contoh: 20"
                className="input-field"
              />
            </div>
          )}

          {form.kategori === "PUTUS_SEKOLAH" && (
            <div>
              <RequiredLabel required={false}>
                Jenjang pendidikan terakhir
              </RequiredLabel>
              <input
                type="text"
                value={form.jenjangTerakhir}
                onChange={(e) =>
                  setForm({ ...form, jenjangTerakhir: e.target.value })
                }
                placeholder="SD / SMP / SMA"
                className="input-field"
              />
            </div>
          )}
        </div>

        <div>
          <RequiredLabel required={false}>Catatan / tindak lanjut</RequiredLabel>
          <textarea
            rows={3}
            value={form.catatan}
            onChange={(e) => setForm({ ...form, catatan: e.target.value })}
            placeholder="Catat hasil pemantauan atau rencana tindak lanjut..."
            className="input-field"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
          <Link
            href={
              mode === "edit" && recordId
                ? `/kesejahteraan/${recordId}`
                : "/kesejahteraan"
            }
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
