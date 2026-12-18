"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { SuratForm, type JenisSurat } from "@/components/surat/SuratForm";

function TambahSuratContent() {
  const searchParams = useSearchParams();
  const jenis: JenisSurat =
    searchParams.get("jenis") === "KELUAR" ? "KELUAR" : "MASUK";

  return (
    <SuratForm
      mode="create"
      initialValues={{
        jenis,
        kategoriAsal: jenis === "MASUK" ? "INTERNAL_PEMKOT" : "SURAT_KELUAR",
        status: jenis === "MASUK" ? "DITERIMA" : "DRAF",
      }}
    />
  );
}

export default function TambahSuratPage() {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--text-muted)]">Memuat...</p>}>
      <TambahSuratContent />
    </Suspense>
  );
}
