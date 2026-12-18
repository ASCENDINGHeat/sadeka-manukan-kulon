"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  PegawaiForm,
  type PegawaiFormValues,
} from "@/components/pegawai/PegawaiForm";

export default function EditPegawaiPage() {
  const params = useParams<{ id: string }>();
  const [initial, setInitial] = useState<Partial<PegawaiFormValues> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/pegawai/${params.id}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const json = await res.json();
        const d = json.data;
        if (d) {
          setInitial({
            nip: d.nip ?? "",
            nama: d.nama ?? "",
            jabatan: d.jabatan ?? "",
            penempatan: d.penempatan ?? "",
            statusKepegawaian: d.statusKepegawaian ?? "ASN",
            statusAktif: d.statusAktif ?? "AKTIF",
            emailDinas: d.emailDinas ?? "",
            emailPribadi: d.emailPribadi ?? "",
            noTelepon: d.noTelepon ?? "",
            alamatDomisili: d.alamatDomisili ?? "",
            catatan: d.catatan ?? "",
          });
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [params.id]);

  if (loading) {
    return (
      <p className="text-sm text-[var(--text-muted)]">Memuat data pegawai...</p>
    );
  }
  if (!initial) {
    return <p className="text-sm text-red-600">Data pegawai tidak ditemukan.</p>;
  }

  return (
    <PegawaiForm
      mode="edit"
      pegawaiId={Number(params.id)}
      initialValues={initial}
    />
  );
}
