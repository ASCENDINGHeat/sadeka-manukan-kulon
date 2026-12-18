"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  InfrastrukturForm,
  type JenisInfrastruktur,
} from "@/components/infrastruktur/InfrastrukturForm";

function TambahInfrastrukturContent() {
  const searchParams = useSearchParams();
  const j = searchParams.get("jenis");
  const jenis: JenisInfrastruktur =
    j === "PJU" || j === "CCTV" ? j : "SALURAN";

  return <InfrastrukturForm mode="create" initialValues={{ jenis }} />;
}

export default function TambahInfrastrukturPage() {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--text-muted)]">Memuat...</p>}>
      <TambahInfrastrukturContent />
    </Suspense>
  );
}
