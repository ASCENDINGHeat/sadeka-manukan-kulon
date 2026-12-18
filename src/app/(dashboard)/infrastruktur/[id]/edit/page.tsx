"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  InfrastrukturForm,
  type InfrastrukturFormValues,
} from "@/components/infrastruktur/InfrastrukturForm";

export default function EditInfrastrukturPage() {
  const params = useParams<{ id: string }>();
  const [initial, setInitial] =
    useState<Partial<InfrastrukturFormValues> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/infrastruktur/${params.id}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const json = await res.json();
        const d = json.data;
        if (d) {
          setInitial({
            jenis: d.jenis ?? "SALURAN",
            namaAset: d.namaAset ?? "",
            alamat: d.alamat ?? "",
            rtRwId: String(d.rtRwId ?? ""),
            latitude: d.latitude !== null ? String(d.latitude) : "",
            longitude: d.longitude !== null ? String(d.longitude) : "",
            kondisi: d.kondisi ?? "BAIK",
            penanggungJawab: d.penanggungJawab ?? "",
            noTelpPic: d.noTelpPic ?? "",
            panjangMeter: d.panjangMeter !== null ? String(d.panjangMeter) : "",
            lebarMeter: d.lebarMeter !== null ? String(d.lebarMeter) : "",
            tanggalPengadaan: d.tanggalPengadaan
              ? String(d.tanggalPengadaan).slice(0, 10)
              : "",
            tanggalPemeriksaan: d.tanggalPemeriksaan
              ? String(d.tanggalPemeriksaan).slice(0, 10)
              : "",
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
      <p className="text-sm text-[var(--text-muted)]">
        Memuat data infrastruktur...
      </p>
    );
  }
  if (!initial) {
    return (
      <p className="text-sm text-red-600">Data infrastruktur tidak ditemukan.</p>
    );
  }

  return (
    <InfrastrukturForm
      mode="edit"
      assetId={Number(params.id)}
      initialValues={initial}
    />
  );
}
