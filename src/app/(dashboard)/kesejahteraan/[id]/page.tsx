"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Pencil } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";

interface KesejahteraanDetail {
  id: number;
  kodeData: string;
  kategori: string;
  status: string;
  tanggalPendataan: string;
  usiaBulan: number | null;
  usiaKehamilanMinggu: number | null;
  jenjangTerakhir: string | null;
  catatan: string | null;
  penduduk: {
    id: number;
    nik: string;
    namaLengkap: string;
    tempatLahir: string;
    tanggalLahir: string;
    jenisKelamin: "L" | "P";
    alamat: string;
    statusPenduduk: string;
    rtRw: { rt: string; rw: string };
  };
}

const KATEGORI_LABEL: Record<string, string> = {
  STUNTING: "Stunting",
  IBU_HAMIL: "Ibu Hamil",
  RUTILAHU: "Rutilahu",
  PUTUS_SEKOLAH: "Putus Sekolah",
};

export default function KesejahteraanDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [data, setData] = useState<KesejahteraanDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/kesejahteraan/${id}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Gagal memuat detail.");
      setData(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat data.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  if (loading) {
    return (
      <p className="text-sm text-[var(--text-muted)]">
        Memuat detail kesejahteraan...
      </p>
    );
  }
  if (error || !data) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-red-600">{error ?? "Data tidak ditemukan."}</p>
        <Link
          href="/kesejahteraan"
          className="text-sm font-medium text-[var(--text-primary)] underline"
        >
          Kembali ke Data Kesejahteraan
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        backHref="/kesejahteraan"
        backLabel="Data Kesejahteraan"
        title={`${data.kodeData} — ${KATEGORI_LABEL[data.kategori] ?? data.kategori}`}
        subtitle={`Tanggal pendataan · ${String(data.tanggalPendataan).slice(0, 10)}`}
        action={
          <Link href={`/kesejahteraan/${data.id}/edit`} className="btn-secondary">
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit Data</span>
          </Link>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Identitas penduduk (lengkap)
            </h2>
            <Link
              href={`/penduduk/${data.penduduk.id}`}
              className="text-xs font-semibold text-[var(--text-primary)] underline underline-offset-4"
            >
              Buka profil penduduk
            </Link>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-y-5 gap-x-8 text-sm">
            <div>
              <dt className="text-xs text-[var(--text-muted)]">Nama lengkap</dt>
              <dd className="mt-1 font-semibold text-[var(--text-primary)]">
                {data.penduduk.namaLengkap}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--text-muted)]">NIK</dt>
              <dd className="mt-1 font-semibold text-[var(--text-primary)] tabular-nums">
                {data.penduduk.nik}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--text-muted)]">
                Tempat, tanggal lahir
              </dt>
              <dd className="mt-1 font-semibold text-[var(--text-primary)]">
                {data.penduduk.tempatLahir},{" "}
                {String(data.penduduk.tanggalLahir).slice(0, 10)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--text-muted)]">RT / RW</dt>
              <dd className="mt-1 font-semibold text-[var(--text-primary)]">
                RT {data.penduduk.rtRw.rt} / RW {data.penduduk.rtRw.rw}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-[var(--text-muted)]">Alamat</dt>
              <dd className="mt-1 font-semibold text-[var(--text-primary)]">
                {data.penduduk.alamat}
              </dd>
            </div>
          </dl>
        </div>

        <aside className="lg:col-span-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Rincian program
            </h2>
            <StatusBadge
              label={data.status.replaceAll("_", " ")}
              showDot={false}
            />
          </div>

          <dl className="space-y-4 text-sm">
            <div>
              <dt className="text-xs text-[var(--text-muted)]">Kategori</dt>
              <dd className="mt-1 font-semibold text-[var(--text-primary)]">
                {KATEGORI_LABEL[data.kategori] ?? data.kategori}
              </dd>
            </div>
            {data.kategori === "STUNTING" && (
              <div>
                <dt className="text-xs text-[var(--text-muted)]">Usia balita</dt>
                <dd className="mt-1 font-semibold text-[var(--text-primary)]">
                  {data.usiaBulan !== null ? `${data.usiaBulan} bulan` : "-"}
                </dd>
              </div>
            )}
            {data.kategori === "IBU_HAMIL" && (
              <div>
                <dt className="text-xs text-[var(--text-muted)]">
                  Usia kehamilan
                </dt>
                <dd className="mt-1 font-semibold text-[var(--text-primary)]">
                  {data.usiaKehamilanMinggu !== null
                    ? `${data.usiaKehamilanMinggu} minggu`
                    : "-"}
                </dd>
              </div>
            )}
            {data.kategori === "PUTUS_SEKOLAH" && (
              <div>
                <dt className="text-xs text-[var(--text-muted)]">
                  Jenjang terakhir
                </dt>
                <dd className="mt-1 font-semibold text-[var(--text-primary)]">
                  {data.jenjangTerakhir ?? "-"}
                </dd>
              </div>
            )}
            <div className="pt-4 border-t border-[var(--border-subtle)]">
              <dt className="text-xs text-[var(--text-muted)]">
                Catatan / tindak lanjut
              </dt>
              <dd className="mt-1.5 text-sm text-[var(--text-secondary)] whitespace-pre-wrap">
                {data.catatan ?? "-"}
              </dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
