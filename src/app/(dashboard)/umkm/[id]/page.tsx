"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Pencil } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";

interface UmkmDetail {
  id: number;
  kodeUmkm: string;
  namaUsaha: string;
  pemilik: string;
  jenisUsaha: string;
  nib: string | null;
  noKontak: string | null;
  status: "AKTIF" | "NONAKTIF";
  alamat: string;
  rtRw: { rt: string; rw: string };
}

export default function UmkmDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [data, setData] = useState<UmkmDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/umkm/${id}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Gagal memuat detail.");
      setData(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat data UMKM.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  if (loading) {
    return <p className="text-sm text-[var(--text-muted)]">Memuat detail UMKM...</p>;
  }
  if (error || !data) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-red-600">{error ?? "Data tidak ditemukan."}</p>
        <Link
          href="/umkm"
          className="text-sm font-medium text-[var(--text-primary)] underline"
        >
          Kembali ke Data UMKM
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        backHref="/umkm"
        backLabel="Data UMKM"
        title={data.namaUsaha}
        subtitle={`Detail UMKM · ${data.kodeUmkm}`}
        action={
          <Link href={`/umkm/${data.id}/edit`} className="btn-secondary">
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit UMKM</span>
          </Link>
        }
      />

      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Informasi usaha
          </h2>
          <StatusBadge
            label={data.status === "AKTIF" ? "Aktif" : "Nonaktif"}
            tone={data.status === "AKTIF" ? "success" : "danger"}
          />
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-y-5 gap-x-8 text-sm">
          <div>
            <dt className="text-xs text-[var(--text-muted)]">Nama pemilik</dt>
            <dd className="mt-1 font-semibold text-[var(--text-primary)]">
              {data.pemilik}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--text-muted)]">Jenis usaha</dt>
            <dd className="mt-1 font-semibold text-[var(--text-primary)]">
              {data.jenisUsaha}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--text-muted)]">NIB</dt>
            <dd className="mt-1 font-semibold text-[var(--text-primary)] tabular-nums">
              {data.nib ?? "-"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--text-muted)]">Nomor telepon</dt>
            <dd className="mt-1 font-semibold text-[var(--text-primary)] tabular-nums">
              {data.noKontak ?? "-"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--text-muted)]">Wilayah</dt>
            <dd className="mt-1 font-semibold text-[var(--text-primary)]">
              RT {data.rtRw.rt} / RW {data.rtRw.rw}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--text-muted)]">Alamat usaha</dt>
            <dd className="mt-1 font-semibold text-[var(--text-primary)]">
              {data.alamat}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
