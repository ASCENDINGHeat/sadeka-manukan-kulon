"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Store } from "lucide-react";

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
    return <p className="text-sm text-gray-500">Memuat detail UMKM...</p>;
  }

  if (error || !data) {
    return (
      <div className="space-y-4">
        <Link
          href="/umkm"
          className="inline-flex items-center gap-1.5 text-sm text-blue-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Kembali ke Data UMKM
        </Link>
        <p className="text-sm text-red-600">{error ?? "Data tidak ditemukan."}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <Link
            href="/umkm"
            className="inline-flex items-center gap-1.5 text-sm text-blue-700 hover:underline mb-2"
          >
            <ArrowLeft className="h-4 w-4" /> Kembali ke Data UMKM
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">{data.namaUsaha}</h1>
          <p className="text-sm font-mono text-gray-600 mt-0.5">
            Kode: {data.kodeUmkm}
          </p>
        </div>
        <span
          className={`inline-flex self-start rounded-full px-3 py-1 text-xs font-semibold ${
            data.status === "AKTIF"
              ? "bg-emerald-100 text-emerald-800"
              : "bg-gray-200 text-gray-700"
          }`}
        >
          {data.status}
        </span>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
        <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
          <Store className="h-5 w-5 text-blue-700" />
          Informasi Usaha
        </h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <div>
            <dt className="text-gray-500">Nama Pemilik</dt>
            <dd className="font-medium text-gray-900 mt-0.5">{data.pemilik}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Jenis Usaha</dt>
            <dd className="font-medium text-gray-900 mt-0.5">
              {data.jenisUsaha}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">NIB</dt>
            <dd className="font-mono font-medium text-gray-900 mt-0.5">
              {data.nib ?? "-"}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">No. Kontak</dt>
            <dd className="font-medium text-gray-900 mt-0.5">
              {data.noKontak ?? "-"}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">Wilayah</dt>
            <dd className="font-medium text-gray-900 mt-0.5">
              RT {data.rtRw.rt} / RW {data.rtRw.rw}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">Alamat Usaha</dt>
            <dd className="font-medium text-gray-900 mt-0.5">{data.alamat}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
