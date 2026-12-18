"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormPageLayout } from "@/components/common/FormPageLayout";
import { RequiredLabel } from "@/components/common/RequiredLabel";

export type JenisInfrastruktur = "SALURAN" | "PJU" | "CCTV";
export type KondisiInfrastruktur = "BAIK" | "PEMELIHARAAN" | "PERLU_PERBAIKAN";

interface RtRwItem {
  id: number;
  rt: string;
  rw: string;
}

export interface InfrastrukturFormValues {
  jenis: JenisInfrastruktur;
  namaAset: string;
  alamat: string;
  rtRwId: string;
  latitude: string;
  longitude: string;
  kondisi: KondisiInfrastruktur;
  penanggungJawab: string;
  noTelpPic: string;
  panjangMeter: string;
  lebarMeter: string;
  tanggalPengadaan: string;
  tanggalPemeriksaan: string;
  catatan: string;
}

interface InfrastrukturFormProps {
  mode: "create" | "edit";
  assetId?: number;
  initialValues?: Partial<InfrastrukturFormValues>;
}

const DEFAULT_VALUES: InfrastrukturFormValues = {
  jenis: "SALURAN",
  namaAset: "",
  alamat: "",
  rtRwId: "",
  latitude: "",
  longitude: "",
  kondisi: "BAIK",
  penanggungJawab: "",
  noTelpPic: "",
  panjangMeter: "",
  lebarMeter: "",
  tanggalPengadaan: "",
  tanggalPemeriksaan: "",
  catatan: "",
};

export function InfrastrukturForm({
  mode,
  assetId,
  initialValues,
}: InfrastrukturFormProps) {
  const router = useRouter();
  const [rtRwList, setRtRwList] = useState<RtRwItem[]>([]);
  const [form, setForm] = useState<InfrastrukturFormValues>({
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
      const url =
        mode === "edit" && assetId
          ? `/api/infrastruktur/${assetId}`
          : "/api/infrastruktur";
      const method = mode === "edit" ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          rtRwId: Number(form.rtRwId),
          panjangMeter: form.jenis === "SALURAN" ? form.panjangMeter : null,
          lebarMeter: form.jenis === "SALURAN" ? form.lebarMeter : null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || "Gagal menyimpan data infrastruktur.");
        return;
      }
      router.push(
        mode === "edit" && assetId
          ? `/infrastruktur/${assetId}`
          : `/infrastruktur?jenis=${form.jenis}`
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
        mode === "edit" && assetId
          ? `/infrastruktur/${assetId}`
          : "/infrastruktur"
      }
      backLabel={mode === "edit" ? "Detail Lokasi Infrastruktur" : "Data Infrastruktur"}
      title={mode === "edit" ? "Edit Infrastruktur" : "Tambah Infrastruktur"}
      subtitle="Inventarisasi aset lingkungan, kondisi, dan titik lokasi infrastruktur."
      sectionTitle="Rincian aset infrastruktur"
      guideText="Isi koordinat latitude dan longitude (contoh Manukan Kulon: -7.2575, 112.6691) agar titik lokasi tampil pada peta interaktif di halaman Detail Lokasi Infrastruktur."
    >
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <RequiredLabel required>Jenis aset</RequiredLabel>
            <select
              value={form.jenis}
              onChange={(e) =>
                setForm({
                  ...form,
                  jenis: e.target.value as JenisInfrastruktur,
                })
              }
              className="input-field"
            >
              <option value="SALURAN">Saluran</option>
              <option value="PJU">PJU</option>
              <option value="CCTV">CCTV</option>
            </select>
          </div>
          <div>
            <RequiredLabel required>Kondisi terkini</RequiredLabel>
            <select
              value={form.kondisi}
              onChange={(e) =>
                setForm({
                  ...form,
                  kondisi: e.target.value as KondisiInfrastruktur,
                })
              }
              className="input-field"
            >
              <option value="BAIK">Baik</option>
              <option value="PEMELIHARAAN">Pemeliharaan</option>
              <option value="PERLU_PERBAIKAN">Perlu Perbaikan</option>
            </select>
          </div>
        </div>

        <div>
          <RequiredLabel required>Nama aset</RequiredLabel>
          <input
            type="text"
            required
            value={form.namaAset}
            onChange={(e) => setForm({ ...form, namaAset: e.target.value })}
            placeholder="Contoh: Saluran Sekunder RW 05"
            className="input-field"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <RequiredLabel required>Alamat lokasi</RequiredLabel>
            <input
              type="text"
              required
              value={form.alamat}
              onChange={(e) => setForm({ ...form, alamat: e.target.value })}
              placeholder="Jl. Manukan Kulon"
              className="input-field"
            />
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
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <RequiredLabel required={false}>Latitude (opsional)</RequiredLabel>
            <input
              type="number"
              step="any"
              value={form.latitude}
              onChange={(e) => setForm({ ...form, latitude: e.target.value })}
              placeholder="-7.257472"
              className="input-field tabular-nums"
            />
          </div>
          <div>
            <RequiredLabel required={false}>Longitude (opsional)</RequiredLabel>
            <input
              type="number"
              step="any"
              value={form.longitude}
              onChange={(e) => setForm({ ...form, longitude: e.target.value })}
              placeholder="112.669123"
              className="input-field tabular-nums"
            />
          </div>
        </div>

        {form.jenis === "SALURAN" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <RequiredLabel required={false}>Panjang (meter)</RequiredLabel>
              <input
                type="number"
                step="0.01"
                min={0}
                value={form.panjangMeter}
                onChange={(e) =>
                  setForm({ ...form, panjangMeter: e.target.value })
                }
                className="input-field"
              />
            </div>
            <div>
              <RequiredLabel required={false}>Lebar (meter)</RequiredLabel>
              <input
                type="number"
                step="0.01"
                min={0}
                value={form.lebarMeter}
                onChange={(e) =>
                  setForm({ ...form, lebarMeter: e.target.value })
                }
                className="input-field"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <RequiredLabel required={false}>Penanggung jawab (PIC)</RequiredLabel>
            <input
              type="text"
              value={form.penanggungJawab}
              onChange={(e) =>
                setForm({ ...form, penanggungJawab: e.target.value })
              }
              className="input-field"
            />
          </div>
          <div>
            <RequiredLabel required={false}>No. telepon PIC</RequiredLabel>
            <input
              type="text"
              value={form.noTelpPic}
              onChange={(e) => setForm({ ...form, noTelpPic: e.target.value })}
              className="input-field"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <RequiredLabel required={false}>Tanggal pengadaan</RequiredLabel>
            <input
              type="date"
              value={form.tanggalPengadaan}
              onChange={(e) =>
                setForm({ ...form, tanggalPengadaan: e.target.value })
              }
              className="input-field"
            />
          </div>
          <div>
            <RequiredLabel required={false}>Pemeriksaan terakhir</RequiredLabel>
            <input
              type="date"
              value={form.tanggalPemeriksaan}
              onChange={(e) =>
                setForm({ ...form, tanggalPemeriksaan: e.target.value })
              }
              className="input-field"
            />
          </div>
        </div>

        <div>
          <RequiredLabel required={false}>Catatan inspeksi</RequiredLabel>
          <textarea
            rows={3}
            value={form.catatan}
            onChange={(e) => setForm({ ...form, catatan: e.target.value })}
            placeholder="Catat kondisi lapangan atau jadwal perbaikan..."
            className="input-field"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
          <Link
            href={
              mode === "edit" && assetId
                ? `/infrastruktur/${assetId}`
                : "/infrastruktur"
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
