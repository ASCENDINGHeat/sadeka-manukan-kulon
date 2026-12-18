"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  KesejahteraanForm,
  type KesejahteraanFormValues,
} from "@/components/kesejahteraan/KesejahteraanForm";
import type { PendudukOption } from "@/components/penduduk/PendudukAutocomplete";

export default function EditKesejahteraanPage() {
  const params = useParams<{ id: string }>();
  const [initial, setInitial] = useState<{
    penduduk: PendudukOption;
    values: Partial<KesejahteraanFormValues>;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/kesejahteraan/${params.id}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const json = await res.json();
        const d = json.data;
        if (d) {
          setInitial({
            penduduk: {
              id: d.penduduk.id,
              nikMasked: `•••• •••• •••• ${String(d.penduduk.nik).slice(-4)}`,
              namaLengkap: d.penduduk.namaLengkap,
              alamat: d.penduduk.alamat,
              rtRw: d.penduduk.rtRw,
              statusPenduduk: d.penduduk.statusPenduduk,
            },
            values: {
              kategori: d.kategori,
              status: d.status,
              tanggalPendataan: String(d.tanggalPendataan).slice(0, 10),
              usiaBulan: d.usiaBulan !== null ? String(d.usiaBulan) : "",
              usiaKehamilanMinggu:
                d.usiaKehamilanMinggu !== null
                  ? String(d.usiaKehamilanMinggu)
                  : "",
              jenjangTerakhir: d.jenjangTerakhir ?? "",
              catatan: d.catatan ?? "",
            },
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
      <p className="text-sm text-[var(--text-muted)]">
        Memuat data kesejahteraan...
      </p>
    );
  }
  if (!initial) {
    return (
      <p className="text-sm text-red-600">Data kesejahteraan tidak ditemukan.</p>
    );
  }

  return (
    <KesejahteraanForm
      mode="edit"
      recordId={Number(params.id)}
      initialPenduduk={initial.penduduk}
      initialValues={initial.values}
    />
  );
}
