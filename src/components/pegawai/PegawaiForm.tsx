"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormPageLayout } from "@/components/common/FormPageLayout";
import { RequiredLabel } from "@/components/common/RequiredLabel";

export interface PegawaiFormValues {
  nip: string;
  nama: string;
  jabatan: string;
  penempatan: string;
  statusKepegawaian: "ASN" | "PPPK";
  statusAktif: "AKTIF" | "CUTI" | "NONAKTIF";
  emailDinas: string;
  emailPribadi: string;
  noTelepon: string;
  alamatDomisili: string;
  catatan: string;
}

interface PegawaiFormProps {
  mode: "create" | "edit";
  pegawaiId?: number;
  initialValues?: Partial<PegawaiFormValues>;
}

const DEFAULT_VALUES: PegawaiFormValues = {
  nip: "",
  nama: "",
  jabatan: "",
  penempatan: "",
  statusKepegawaian: "ASN",
  statusAktif: "AKTIF",
  emailDinas: "",
  emailPribadi: "",
  noTelepon: "",
  alamatDomisili: "",
  catatan: "",
};

export function PegawaiForm({ mode, pegawaiId, initialValues }: PegawaiFormProps) {
  const router = useRouter();
  const [form, setForm] = useState<PegawaiFormValues>({
    ...DEFAULT_VALUES,
    ...initialValues,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const url =
        mode === "edit" && pegawaiId ? `/api/pegawai/${pegawaiId}` : "/api/pegawai";
      const method = mode === "edit" ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || "Gagal menyimpan data pegawai.");
        return;
      }
      router.push(mode === "edit" && pegawaiId ? `/pegawai/${pegawaiId}` : "/pegawai");
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <FormPageLayout
      backHref={mode === "edit" && pegawaiId ? `/pegawai/${pegawaiId}` : "/pegawai"}
      backLabel={mode === "edit" ? "Detail Pegawai" : "Data Pegawai"}
      title={mode === "edit" ? "Edit Pegawai" : "Tambah Pegawai"}
      subtitle="Kelola profil, jabatan, penempatan, dan status kepegawaian."
      sectionTitle="Profil pegawai"
      guideText="NIP dan nomor telepon akan otomatis disamarkan pada tampilan tabel utama untuk menjaga privasi. Riwayat diklat dan dokumen pendukung dapat ditambahkan pada halaman Detail Pegawai."
    >
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <RequiredLabel htmlFor="nipPegawai">NIP</RequiredLabel>
            <input
              id="nipPegawai"
              required
              value={form.nip}
              onChange={(e) => setForm({ ...form, nip: e.target.value })}
              placeholder="198501012010011001"
              className="input-field"
            />
          </div>
          <div>
            <RequiredLabel htmlFor="namaPegawai">Nama lengkap</RequiredLabel>
            <input
              id="namaPegawai"
              required
              value={form.nama}
              onChange={(e) => setForm({ ...form, nama: e.target.value })}
              placeholder="Nama lengkap pegawai"
              className="input-field"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <RequiredLabel htmlFor="jabatanPegawai">Jabatan</RequiredLabel>
            <input
              id="jabatanPegawai"
              required
              value={form.jabatan}
              onChange={(e) => setForm({ ...form, jabatan: e.target.value })}
              placeholder="Contoh: Sekretaris Kelurahan"
              className="input-field"
            />
          </div>
          <div>
            <RequiredLabel htmlFor="penempatanPegawai" required={false}>
              Penempatan / Seksi
            </RequiredLabel>
            <input
              id="penempatanPegawai"
              value={form.penempatan}
              onChange={(e) => setForm({ ...form, penempatan: e.target.value })}
              placeholder="Sekretariat / Pelayanan Publik / Kesejahteraan"
              className="input-field"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <RequiredLabel htmlFor="statusKepegawaian">
              Status kepegawaian
            </RequiredLabel>
            <select
              id="statusKepegawaian"
              value={form.statusKepegawaian}
              onChange={(e) =>
                setForm({
                  ...form,
                  statusKepegawaian: e.target.value as "ASN" | "PPPK",
                })
              }
              className="input-field"
            >
              <option value="ASN">ASN</option>
              <option value="PPPK">PPPK</option>
            </select>
          </div>
          <div>
            <RequiredLabel htmlFor="statusAktif">Status aktif</RequiredLabel>
            <select
              id="statusAktif"
              value={form.statusAktif}
              onChange={(e) =>
                setForm({
                  ...form,
                  statusAktif: e.target.value as "AKTIF" | "CUTI" | "NONAKTIF",
                })
              }
              className="input-field"
            >
              <option value="AKTIF">Aktif</option>
              <option value="CUTI">Cuti</option>
              <option value="NONAKTIF">Nonaktif</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <RequiredLabel htmlFor="noTelpPegawai" required={false}>
              Nomor telepon
            </RequiredLabel>
            <input
              id="noTelpPegawai"
              value={form.noTelepon}
              onChange={(e) => setForm({ ...form, noTelepon: e.target.value })}
              placeholder="08xxxxxxxxxx"
              className="input-field"
            />
          </div>
          <div>
            <RequiredLabel htmlFor="emailDinas" required={false}>
              Email dinas
            </RequiredLabel>
            <input
              id="emailDinas"
              type="email"
              value={form.emailDinas}
              onChange={(e) => setForm({ ...form, emailDinas: e.target.value })}
              placeholder="nama@instansi.go.id"
              className="input-field"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <RequiredLabel htmlFor="emailPribadi" required={false}>
              Email pribadi
            </RequiredLabel>
            <input
              id="emailPribadi"
              type="email"
              value={form.emailPribadi}
              onChange={(e) => setForm({ ...form, emailPribadi: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <RequiredLabel htmlFor="alamatDomisili" required={false}>
              Alamat domisili
            </RequiredLabel>
            <input
              id="alamatDomisili"
              value={form.alamatDomisili}
              onChange={(e) =>
                setForm({ ...form, alamatDomisili: e.target.value })
              }
              className="input-field"
            />
          </div>
        </div>

        <div>
          <RequiredLabel htmlFor="catatanPegawai" required={false}>
            Catatan
          </RequiredLabel>
          <textarea
            id="catatanPegawai"
            rows={2}
            value={form.catatan}
            onChange={(e) => setForm({ ...form, catatan: e.target.value })}
            className="input-field"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
          <Link
            href={mode === "edit" && pegawaiId ? `/pegawai/${pegawaiId}` : "/pegawai"}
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
