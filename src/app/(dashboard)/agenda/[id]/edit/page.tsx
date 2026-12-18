"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { AgendaForm, type AgendaFormValues } from "@/components/agenda/AgendaForm";

export default function EditAgendaPage() {
  const params = useParams<{ id: string }>();
  const [initial, setInitial] = useState<Partial<AgendaFormValues> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/agenda/${params.id}`, { cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json();
        const d = json.data;
        if (d) {
          setInitial({
            namaKegiatan: d.namaKegiatan ?? "",
            kategori: d.kategori ?? "KELURAHAN",
            tanggal: String(d.tanggal).slice(0, 10),
            jam: d.jam ?? "09:00",
            lokasi: d.lokasi ?? "",
            pic: d.pic ?? "",
            peserta: d.peserta ?? "",
            status: d.status ?? "TERJADWAL",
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
    return <p className="text-sm text-[var(--text-muted)]">Memuat data agenda...</p>;
  }
  if (!initial) {
    return <p className="text-sm text-red-600">Agenda tidak ditemukan.</p>;
  }

  return (
    <AgendaForm
      mode="edit"
      agendaId={Number(params.id)}
      initialValues={initial}
    />
  );
}
