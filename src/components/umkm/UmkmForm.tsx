"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormPageLayout } from "@/components/common/FormPageLayout";
import { RequiredLabel } from "@/components/common/RequiredLabel";

interface RtRwItem {
  id: number;
  rt: string;
  rw: string;
}

export const JENIS_USAHA_PRESETS = [
  "Kuliner",
  "Kerajinan",
  "Jasa",
  "Ritel",
  "Fashion",
  "Lainnya",
];

export interface UmkmFormValues {
  namaUsaha: string;
  pemilik: string;
  jenisUsaha: string;
  nib: string;
  noKontak: string;
  status: "AKTIF" | "NONAKTIF";
  alamat: string;
  rtRwId: string;
}

interface UmkmFormProps {
  mode: "create" | "edit";
  umkmId?: number;
  initialValues?: Partial<UmkmFormValues>;
}

const DEFAULT_VALUES: UmkmFormValues = {
  namaUsaha: "",
  pemilik: "",
  jenisUsaha: "Kuliner",
  nib: "",
  noKontak: "",
  status: "AKTIF",
  alamat: "",
  rtRwId: "",
};

export function UmkmForm({ mode, umkmId, initialValues }: UmkmFormProps) {
  const router = useRouter();
  const [rtRwList, setRtRwList] = useState<RtRwItem[]>([]);
  const [form, setForm] = useState<UmkmFormValues>({
    ...DEFAULT_VALUES,
    ...initialValues,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/master/rtrw", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const list: RtRwItem[] = json?.data ?? [];
        setRtRwList(list);
        if (mode === "create" && list[0]) {
          setForm((prev) =>
            prev.rtRwId ? prev : { ...prev, rtRwId: String(list[0].id) }
          );
        }
      })
      .catch(() => {});
  }, [mode]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const url = mode === "edit" && umkmId ? `/api/umkm/${umkmId}` : "/api/umkm";
      const method = mode === "edit" ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          rtRwId: Number(form.rtRwId),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || "Gagal menyimpan data UMKM.");
        return;
      }
      router.push(mode === "edit" && umkmId ? `/umkm/${umkmId}` : "/umkm");
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <FormPageLayout
      backHref={mode === "edit" && umkmId ? `/umkm/${umkmId}` : "/umkm"}
      backLabel={mode === "edit" ? "Detail UMKM" : "Data UMKM"}
      title={mode === "edit" ? "Edit UMKM" : "Tambah UMKM"}
      subtitle="Kelola profil usaha, kategori, dan status UMKM di wilayah kelurahan."
      sectionTitle="Profil usaha UMKM"
      guideText="Kode UMKM dibuat secara otomatis setelah data disimpan. Nomor telepon pemilik akan disamarkan pada tabel utama dan tampil penuh pada halaman Detail UMKM."
    >
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <RequiredLabel required>Nama usaha</RequiredLabel>
            <input
              type="text"
              required
              value={form.namaUsaha}
              onChange={(e) => setForm({ ...form, namaUsaha: e.target.value })}
              placeholder="Contoh: Dapur Manukan"
              className="input-field"
            />
          </div>
          <div>
            <RequiredLabel required>Nama pemilik</RequiredLabel>
            <input
              type="text"
              required
              value={form.pemilik}
              onChange={(e) => setForm({ ...form, pemilik: e.target.value })}
              placeholder="Nama pemilik usaha"
              className="input-field"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <RequiredLabel required>Jenis usaha</RequiredLabel>
            <input
              type="text"
              required
              list="jenis-usaha-options"
              value={form.jenisUsaha}
              onChange={(e) => setForm({ ...form, jenisUsaha: e.target.value })}
              className="input-field"
            />
            <datalist id="jenis-usaha-options">
              {JENIS_USAHA_PRESETS.map((j) => (
                <option key={j} value={j} />
              ))}
            </datalist>
          </div>
          <div>
            <RequiredLabel required>Status usaha</RequiredLabel>
            <select
              value={form.status}
              onChange={(e) =>
                setForm({
                  ...form,
                  status: e.target.value as "AKTIF" | "NONAKTIF",
                })
              }
              className="input-field"
            >
              <option value="AKTIF">Aktif</option>
              <option value="NONAKTIF">Nonaktif</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <RequiredLabel required={false}>NIB (opsional)</RequiredLabel>
            <input
              type="text"
              value={form.nib}
              onChange={(e) => setForm({ ...form, nib: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <RequiredLabel required={false}>Nomor telepon</RequiredLabel>
            <input
              type="text"
              value={form.noKontak}
              onChange={(e) => setForm({ ...form, noKontak: e.target.value })}
              placeholder="08xxxxxxxxxx"
              className="input-field"
            />
          </div>
        </div>

        <div>
          <RequiredLabel required>RT / RW</RequiredLabel>
          <select
            required
            value={form.rtRwId}
            onChange={(e) => setForm({ ...form, rtRwId: e.target.value })}
            className="input-field"
          >
            <option value="">Pilih RT / RW</option>
            {rtRwList.map((item) => (
              <option key={item.id} value={item.id}>
                RT {item.rt} / RW {item.rw}
              </option>
            ))}
          </select>
        </div>

        <div>
          <RequiredLabel required>Alamat usaha</RequiredLabel>
          <textarea
            rows={2}
            required
            value={form.alamat}
            onChange={(e) => setForm({ ...form, alamat: e.target.value })}
            placeholder="Jl. Manukan Kulon..."
            className="input-field"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
          <Link
            href={mode === "edit" && umkmId ? `/umkm/${umkmId}` : "/umkm"}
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
