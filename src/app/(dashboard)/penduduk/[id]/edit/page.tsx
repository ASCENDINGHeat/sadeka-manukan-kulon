"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  PendudukForm,
  type PendudukFormValues,
} from "@/components/penduduk/PendudukForm";

export default function EditPendudukPage() {
  const params = useParams<{ id: string }>();
  const [initial, setInitial] = useState<Partial<PendudukFormValues> | null>(
    null
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/penduduk/${params.id}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const json = await res.json();
        const d = json.data;
        if (d) {
          setInitial({
            nik: d.nik ?? "",
            namaLengkap: d.namaLengkap ?? "",
            tempatLahir: d.tempatLahir ?? "",
            tanggalLahir: String(d.tanggalLahir).slice(0, 10),
            jenisKelamin: d.jenisKelamin ?? "L",
            alamat: d.alamat ?? "",
            rtRwId: String(d.rtRwId ?? ""),
            statusPenduduk: d.statusPenduduk ?? "TETAP",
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
        Memuat data penduduk...
      </p>
    );
  }
  if (!initial) {
    return <p className="text-sm text-red-600">Data penduduk tidak ditemukan.</p>;
  }

  return (
    <PendudukForm
      mode="edit"
      pendudukId={Number(params.id)}
      initialValues={initial}
    />
  );
}
