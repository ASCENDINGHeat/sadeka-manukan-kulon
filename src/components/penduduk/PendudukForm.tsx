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

export interface PendudukFormValues {
  nik: string;
  namaLengkap: string;
  tempatLahir: string;
  tanggalLahir: string;
  jenisKelamin: "L" | "P";
  alamat: string;
  rtRwId: string;
  statusPenduduk: "TETAP" | "SEMENTARA" | "PINDAH" | "MENINGGAL";
}

interface PendudukFormProps {
  mode: "create" | "edit";
  pendudukId?: number;
  initialValues?: Partial<PendudukFormValues>;
}

const DEFAULT_VALUES: PendudukFormValues = {
  nik: "",
  namaLengkap: "",
  tempatLahir: "",
  tanggalLahir: "",
  jenisKelamin: "L",
  alamat: "",
  rtRwId: "",
  statusPenduduk: "TETAP",
};

export function PendudukForm({
  mode,
  pendudukId,
  initialValues,
}: PendudukFormProps) {
  const router = useRouter();
  const [rtRwList, setRtRwList] = useState<RtRwItem[]>([]);
  const [form, setForm] = useState<PendudukFormValues>({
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
        mode === "edit" && pendudukId
          ? `/api/penduduk/${pendudukId}`
          : "/api/penduduk";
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
        setError(json?.error?.message || "Gagal menyimpan data penduduk.");
        return;
      }
      router.push(
        mode === "edit" && pendudukId ? `/penduduk/${pendudukId}` : "/penduduk"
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
        mode === "edit" && pendudukId ? `/penduduk/${pendudukId}` : "/penduduk"
      }
      backLabel={mode === "edit" ? "Detail Penduduk" : "Data Penduduk"}
      title={mode === "edit" ? "Edit Penduduk" : "Tambah Penduduk"}
      subtitle="Catat atau perbarui identitas administrasi kependudukan warga."
      sectionTitle="Identitas penduduk"
      guideText="NIK harus tepat 16 digit angka dan bersifat unik. Pada halaman daftar penduduk, 12 digit pertama NIK akan disamarkan secara otomatis untuk melindungi privasi warga."
    >
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <RequiredLabel htmlFor="nik">NIK (16 digit)</RequiredLabel>
            <input
              id="nik"
              required
              maxLength={16}
              pattern="\d{16}"
              title="NIK harus tepat 16 digit angka"
              value={form.nik}
              onChange={(e) =>
                setForm({ ...form, nik: e.target.value.replace(/\D/g, "") })
              }
              placeholder="3578xxxxxxxxxxxx"
              className="input-field tabular-nums"
            />
          </div>
          <div>
            <RequiredLabel htmlFor="namaLengkap">Nama lengkap</RequiredLabel>
            <input
              id="namaLengkap"
              required
              value={form.namaLengkap}
              onChange={(e) =>
                setForm({ ...form, namaLengkap: e.target.value })
              }
              placeholder="Nama sesuai KTP/KK"
              className="input-field"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <RequiredLabel htmlFor="tempatLahir">Tempat lahir</RequiredLabel>
            <input
              id="tempatLahir"
              required
              value={form.tempatLahir}
              onChange={(e) =>
                setForm({ ...form, tempatLahir: e.target.value })
              }
              placeholder="Contoh: Surabaya"
              className="input-field"
            />
          </div>
          <div>
            <RequiredLabel htmlFor="tanggalLahir">Tanggal lahir</RequiredLabel>
            <input
              id="tanggalLahir"
              type="date"
              required
              value={form.tanggalLahir}
              onChange={(e) =>
                setForm({ ...form, tanggalLahir: e.target.value })
              }
              className="input-field"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <RequiredLabel htmlFor="jenisKelamin">Jenis kelamin</RequiredLabel>
            <select
              id="jenisKelamin"
              value={form.jenisKelamin}
              onChange={(e) =>
                setForm({
                  ...form,
                  jenisKelamin: e.target.value as "L" | "P",
                })
              }
              className="input-field"
            >
              <option value="L">Laki-laki</option>
              <option value="P">Perempuan</option>
            </select>
          </div>
          <div>
            <RequiredLabel htmlFor="rtRwId">RT / RW</RequiredLabel>
            <select
              id="rtRwId"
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

        <div>
          <RequiredLabel htmlFor="alamat">Alamat</RequiredLabel>
          <textarea
            id="alamat"
            required
            rows={2}
            value={form.alamat}
            onChange={(e) => setForm({ ...form, alamat: e.target.value })}
            placeholder="Jl. Manukan Kulon..."
            className="input-field"
          />
        </div>

        {mode === "create" && (
          <div>
            <RequiredLabel htmlFor="statusPenduduk">Status penduduk</RequiredLabel>
            <select
              id="statusPenduduk"
              value={form.statusPenduduk}
              onChange={(e) =>
                setForm({
                  ...form,
                  statusPenduduk: e.target
                    .value as PendudukFormValues["statusPenduduk"],
                })
              }
              className="input-field"
            >
              <option value="TETAP">Tetap</option>
              <option value="SEMENTARA">Sementara</option>
              <option value="PINDAH">Pindah</option>
              <option value="MENINGGAL">Meninggal</option>
            </select>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
          <Link
            href={
              mode === "edit" && pendudukId
                ? `/penduduk/${pendudukId}`
                : "/penduduk"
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
