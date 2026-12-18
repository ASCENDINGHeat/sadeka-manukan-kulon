"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormPageLayout } from "@/components/common/FormPageLayout";
import { RequiredLabel } from "@/components/common/RequiredLabel";

export interface AgendaFormValues {
  namaKegiatan: string;
  kategori: "KELURAHAN" | "PKK";
  tanggal: string;
  jam: string;
  lokasi: string;
  pic: string;
  peserta: string;
  status: "TERJADWAL" | "SELESAI" | "DIBATALKAN";
  catatan: string;
}

interface AgendaFormProps {
  mode: "create" | "edit";
  agendaId?: number;
  initialValues?: Partial<AgendaFormValues>;
}

const DEFAULT_VALUES: AgendaFormValues = {
  namaKegiatan: "",
  kategori: "KELURAHAN",
  tanggal: new Date().toISOString().slice(0, 10),
  jam: "09:00",
  lokasi: "",
  pic: "",
  peserta: "",
  status: "TERJADWAL",
  catatan: "",
};

export function AgendaForm({ mode, agendaId, initialValues }: AgendaFormProps) {
  const router = useRouter();
  const [form, setForm] = useState<AgendaFormValues>({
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
      const url = mode === "edit" && agendaId ? `/api/agenda/${agendaId}` : "/api/agenda";
      const method = mode === "edit" ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || "Gagal menyimpan agenda kegiatan.");
        return;
      }
      router.push(mode === "edit" && agendaId ? `/agenda/${agendaId}` : "/agenda");
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <FormPageLayout
      backHref={mode === "edit" && agendaId ? `/agenda/${agendaId}` : "/agenda"}
      backLabel={mode === "edit" ? "Detail Agenda" : "Agenda Kegiatan"}
      title={mode === "edit" ? "Edit Agenda" : "Tambah Agenda"}
      subtitle={
        mode === "edit"
          ? "Perbarui jadwal, lokasi, atau status kegiatan kelurahan."
          : "Catat jadwal kegiatan, rapat, atau pelayanan kelurahan baru."
      }
      sectionTitle="Rincian kegiatan"
      guideText="Agenda berstatus Terjadwal untuk H-1 otomatis muncul pada pop-up pengingat harian saat pegawai masuk ke sistem. Pastikan tanggal, jam WIB, dan penanggung jawab diisi dengan benar."
    >
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <RequiredLabel htmlFor="namaKegiatan">Nama kegiatan</RequiredLabel>
          <input
            id="namaKegiatan"
            required
            value={form.namaKegiatan}
            onChange={(e) => setForm({ ...form, namaKegiatan: e.target.value })}
            placeholder="Contoh: Rapat Koordinasi RT/RW"
            className="input-field"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <RequiredLabel htmlFor="kategoriAgenda">Kategori</RequiredLabel>
            <select
              id="kategoriAgenda"
              value={form.kategori}
              onChange={(e) =>
                setForm({
                  ...form,
                  kategori: e.target.value as AgendaFormValues["kategori"],
                })
              }
              className="input-field"
            >
              <option value="KELURAHAN">Kelurahan</option>
              <option value="PKK">PKK</option>
            </select>
          </div>
          <div>
            <RequiredLabel htmlFor="statusAgenda">Status</RequiredLabel>
            <select
              id="statusAgenda"
              value={form.status}
              onChange={(e) =>
                setForm({
                  ...form,
                  status: e.target.value as AgendaFormValues["status"],
                })
              }
              className="input-field"
            >
              <option value="TERJADWAL">Terjadwal</option>
              <option value="SELESAI">Selesai</option>
              <option value="DIBATALKAN">Dibatalkan</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <RequiredLabel htmlFor="tglAgenda">Tanggal</RequiredLabel>
            <input
              id="tglAgenda"
              type="date"
              required
              value={form.tanggal}
              onChange={(e) => setForm({ ...form, tanggal: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <RequiredLabel htmlFor="jamAgenda">Waktu mulai (WIB)</RequiredLabel>
            <input
              id="jamAgenda"
              type="time"
              required
              value={form.jam}
              onChange={(e) => setForm({ ...form, jam: e.target.value })}
              className="input-field"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <RequiredLabel htmlFor="picAgenda">Penanggung jawab (PIC)</RequiredLabel>
            <input
              id="picAgenda"
              required
              value={form.pic}
              onChange={(e) => setForm({ ...form, pic: e.target.value })}
              placeholder="Contoh: Sekretariat Kelurahan"
              className="input-field"
            />
          </div>
          <div>
            <RequiredLabel htmlFor="lokasiAgenda" required={false}>
              Lokasi
            </RequiredLabel>
            <input
              id="lokasiAgenda"
              value={form.lokasi}
              onChange={(e) => setForm({ ...form, lokasi: e.target.value })}
              placeholder="Contoh: Aula Kelurahan"
              className="input-field"
            />
          </div>
        </div>

        <div>
          <RequiredLabel htmlFor="pesertaAgenda" required={false}>
            Peserta
          </RequiredLabel>
          <input
            id="pesertaAgenda"
            value={form.peserta}
            onChange={(e) => setForm({ ...form, peserta: e.target.value })}
            placeholder="Contoh: Perwakilan RT/RW dan pegawai kelurahan"
            className="input-field"
          />
        </div>

        <div>
          <RequiredLabel htmlFor="catatanAgenda" required={false}>
            Catatan agenda
          </RequiredLabel>
          <textarea
            id="catatanAgenda"
            rows={3}
            value={form.catatan}
            onChange={(e) => setForm({ ...form, catatan: e.target.value })}
            placeholder="Ringkasan pembahasan atau catatan tambahan"
            className="input-field"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
          <Link
            href={mode === "edit" && agendaId ? `/agenda/${agendaId}` : "/agenda"}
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
