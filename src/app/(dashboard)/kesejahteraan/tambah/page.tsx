"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  KesejahteraanForm,
  type KategoriKesejahteraan,
} from "@/components/kesejahteraan/KesejahteraanForm";

function TambahKesejahteraanContent() {
  const searchParams = useSearchParams();
  const kat = searchParams.get("kategori");
  const kategori: KategoriKesejahteraan =
    kat === "IBU_HAMIL" || kat === "RUTILAHU" || kat === "PUTUS_SEKOLAH"
      ? kat
      : "STUNTING";

  return <KesejahteraanForm mode="create" initialValues={{ kategori }} />;
}

export default function TambahKesejahteraanPage() {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--text-muted)]">Memuat...</p>}>
      <TambahKesejahteraanContent />
    </Suspense>
  );
}
