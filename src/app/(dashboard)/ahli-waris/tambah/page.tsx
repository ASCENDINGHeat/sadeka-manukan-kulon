"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { FormPageLayout } from "@/components/common/FormPageLayout";
import { RequiredLabel } from "@/components/common/RequiredLabel";
import {
  PendudukAutocomplete,
  type PendudukOption,
} from "@/components/penduduk/PendudukAutocomplete";

interface HeirDraft {
  penduduk: PendudukOption | null;
  hubungan: string;
}

export default function TambahAhliWarisPage() {
  const router = useRouter();
  const [pewaris, setPewaris] = useState<PendudukOption | null>(null);
  const [pemohon, setPemohon] = useState<PendudukOption | null>(null);
  const [hubunganPemohon, setHubunganPemohon] = useState("");
  const [tanggalPengajuan, setTanggalPengajuan] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [nomorSurat, setNomorSurat] = useState("");
  const [catatan, setCatatan] = useState("");
  const [heirs, setHeirs] = useState<HeirDraft[]>([
    { penduduk: null, hubungan: "" },
  ]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!pewaris || !pemohon) {
      setError("Pewaris dan pemohon wajib dipilih dari Data Penduduk.");
      return;
    }

    const validHeirs = heirs
      .filter((h) => h.penduduk && h.hubungan.trim())
      .map((h) => ({
        pendudukId: h.penduduk!.id,
        hubungan: h.hubungan.trim(),
      }));

    if (validHeirs.length === 0) {
      setError("Minimal 1 ahli waris dari Data Penduduk wajib diisi lengkap.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/skaw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pewarisId: pewaris.id,
          pemohonId: pemohon.id,
          hubunganPemohon,
          tanggalPengajuan,
          nomorSurat,
          catatan,
          ahliWaris: validHeirs,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || "Gagal membuat pengajuan SKAW.");
        return;
      }
      const createdId = json.data?.id;
      router.push(createdId ? `/ahli-waris/${createdId}` : "/ahli-waris");
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <FormPageLayout
      backHref="/ahli-waris"
      backLabel="Surat Keterangan Ahli Waris"
      title="Tambah Pengajuan Ahli Waris"
      subtitle="Catat pengajuan SKAW baru yang terhubung langsung dengan Data Penduduk."
      sectionTitle="Data pengajuan"
      guideText="Pewaris, pemohon, dan seluruh ahli waris dipilih dari Data Penduduk untuk menjaga konsistensi NIK. Setelah pengajuan disimpan, unggah berkas persyaratan dan perbarui lini masa proses pada halaman Tracking."
    >
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <PendudukAutocomplete
            label="Pewaris (Almarhum/Almarhumah)"
            value={pewaris}
            onChange={setPewaris}
          />
          <PendudukAutocomplete
            label="Pemohon"
            value={pemohon}
            onChange={setPemohon}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <RequiredLabel htmlFor="hubunganPemohon">
              Hubungan pemohon
            </RequiredLabel>
            <input
              id="hubunganPemohon"
              required
              placeholder="Contoh: Anak Kandung"
              value={hubunganPemohon}
              onChange={(e) => setHubunganPemohon(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <RequiredLabel htmlFor="tglPengajuan">
              Tanggal pengajuan
            </RequiredLabel>
            <input
              id="tglPengajuan"
              type="date"
              required
              value={tanggalPengajuan}
              onChange={(e) => setTanggalPengajuan(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <RequiredLabel htmlFor="nomorSuratSkaw" required={false}>
              Nomor surat (opsional)
            </RequiredLabel>
            <input
              id="nomorSuratSkaw"
              value={nomorSurat}
              onChange={(e) => setNomorSurat(e.target.value)}
              className="input-field"
            />
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              Daftar ahli waris *
            </p>
            <button
              type="button"
              onClick={() =>
                setHeirs((prev) => [...prev, { penduduk: null, hubungan: "" }])
              }
              className="text-xs font-semibold text-[var(--text-primary)] underline underline-offset-4"
            >
              + Tambah ahli waris
            </button>
          </div>

          {heirs.map((heir, idx) => (
            <div
              key={idx}
              className="grid sm:grid-cols-12 gap-3 items-end rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
            >
              <div className="sm:col-span-7">
                <PendudukAutocomplete
                  label={`Ahli Waris #${idx + 1}`}
                  value={heir.penduduk}
                  onChange={(opt) =>
                    setHeirs((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, penduduk: opt } : item
                      )
                    )
                  }
                />
              </div>
              <div className="sm:col-span-4">
                <RequiredLabel>Hubungan</RequiredLabel>
                <input
                  required
                  placeholder="Istri / Anak Kandung"
                  value={heir.hubungan}
                  onChange={(e) =>
                    setHeirs((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, hubungan: e.target.value } : item
                      )
                    )
                  }
                  className="input-field"
                />
              </div>
              <div className="sm:col-span-1 flex justify-end">
                {heirs.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setHeirs((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="rounded-lg p-2 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                    aria-label="Hapus baris ahli waris"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div>
          <RequiredLabel htmlFor="catatanSkaw" required={false}>
            Catatan
          </RequiredLabel>
          <textarea
            id="catatanSkaw"
            rows={2}
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            className="input-field"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
          <Link href="/ahli-waris" className="btn-secondary">
            Batal
          </Link>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? "Menyimpan..." : "Simpan Pengajuan"}
          </button>
        </div>
      </form>
    </FormPageLayout>
  );
}
