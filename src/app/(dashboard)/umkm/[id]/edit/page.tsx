"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { UmkmForm, type UmkmFormValues } from "@/components/umkm/UmkmForm";

export default function EditUmkmPage() {
  const params = useParams<{ id: string }>();
  const [initial, setInitial] = useState<Partial<UmkmFormValues> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/umkm/${params.id}`, { cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json();
        const d = json.data;
        if (d) {
          setInitial({
            namaUsaha: d.namaUsaha ?? "",
            pemilik: d.pemilik ?? "",
            jenisUsaha: d.jenisUsaha ?? "Kuliner",
            nib: d.nib ?? "",
            noKontak: d.noKontak ?? "",
            status: d.status ?? "AKTIF",
            alamat: d.alamat ?? "",
            rtRwId: String(d.rtRwId ?? ""),
          });
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [params.id]);

  if (loading) {
    return <p className="text-sm text-[var(--text-muted)]">Memuat data UMKM...</p>;
  }
  if (!initial) {
    return <p className="text-sm text-red-600">Data UMKM tidak ditemukan.</p>;
  }

  return (
    <UmkmForm mode="edit" umkmId={Number(params.id)} initialValues={initial} />
  );
}
