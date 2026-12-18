"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { SuratForm, type SuratFormValues } from "@/components/surat/SuratForm";

export default function EditSuratPage() {
  const params = useParams<{ id: string }>();
  const [initial, setInitial] = useState<Partial<SuratFormValues> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/surat/${params.id}`, { cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json();
        const d = json.data;
        if (d) {
          setInitial({
            jenis: d.jenis ?? "MASUK",
            kategoriAsal: d.kategoriAsal ?? "INTERNAL_PEMKOT",
            nomorSurat: d.nomorSurat ?? "",
            tanggalSurat: String(d.tanggalSurat).slice(0, 10),
            pengirimAtauTujuan: d.pengirimAtauTujuan ?? "",
            perihal: d.perihal ?? "",
            status: d.status ?? "DITERIMA",
            keterangan: d.keterangan ?? "",
          });
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [params.id]);

  if (loading) {
    return <p className="text-sm text-[var(--text-muted)]">Memuat data surat...</p>;
  }
  if (!initial) {
    return <p className="text-sm text-red-600">Data surat tidak ditemukan.</p>;
  }

  return (
    <SuratForm mode="edit" suratId={Number(params.id)} initialValues={initial} />
  );
}
