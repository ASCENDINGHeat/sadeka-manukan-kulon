"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, UserCheck } from "lucide-react";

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
      const res = await fetch(`/api/kesejahteraan/${id}`, { cache: "no-store" });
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
    return <p className="text-sm text-gray-500">Memuat detail kesejahteraan...</p>;
  }

  if (error || !data) {
    return (
      <div className="space-y-4">
        <Link
          href="/kesejahteraan"
          className="inline-flex items-center gap-1.5 text-sm text-blue-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Kembali ke Data Kesejahteraan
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
            href="/kesejahteraan"
            className="inline-flex items-center gap-1.5 text-sm text-blue-700 hover:underline mb-2"
          >
            <ArrowLeft className="h-4 w-4" /> Kembali ke Data Kesejahteraan
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">
            {data.kodeData} &mdash; {KATEGORI_LABEL[data.kategori] ?? data.kategori}
          </h1>
          <p className="text-sm text-gray-600 mt-0.5">
            Tanggal Pendataan: {String(data.tanggalPendataan).slice(0, 10)}
          </p>
        </div>
        <span className="inline-flex self-start rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800">
          {data.status.replaceAll("_", " ")}
        </span>
      </div>

      {/* Unmasked Resident Info */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-blue-700" />
            Identitas Penduduk (Lengkap)
          </h2>
          <Link
            href={`/penduduk/${data.penduduk.id}`}
            className="text-xs font-medium text-blue-700 hover:underline"
          >
            Buka Profil Penduduk &rarr;
          </Link>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <div>
            <dt className="text-gray-500">Nama Lengkap</dt>
            <dd className="font-semibold text-gray-900 mt-0.5">
              {data.penduduk.namaLengkap}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">NIK</dt>
            <dd className="font-mono font-medium text-gray-900 mt-0.5">
              {data.penduduk.nik}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">Tempat, Tanggal Lahir</dt>
            <dd className="font-medium text-gray-900 mt-0.5">
              {data.penduduk.tempatLahir},{" "}
              {String(data.penduduk.tanggalLahir).slice(0, 10)}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">Jenis Kelamin</dt>
            <dd className="font-medium text-gray-900 mt-0.5">
              {data.penduduk.jenisKelamin === "L" ? "Laki-laki" : "Perempuan"}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">RT / RW</dt>
            <dd className="font-medium text-gray-900 mt-0.5">
              RT {data.penduduk.rtRw.rt} / RW {data.penduduk.rtRw.rw}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">Alamat</dt>
            <dd className="font-medium text-gray-900 mt-0.5">
              {data.penduduk.alamat}
            </dd>
          </div>
        </dl>
      </div>

      {/* Program Attributes */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
        <h2 className="text-base font-semibold text-gray-900">
          Detail Program Kesejahteraan
        </h2>
        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <dt className="text-gray-500">Kategori</dt>
            <dd className="font-medium text-gray-900 mt-0.5">
              {KATEGORI_LABEL[data.kategori] ?? data.kategori}
            </dd>
          </div>
          {data.kategori === "STUNTING" && (
            <div>
              <dt className="text-gray-500">Usia Balita</dt>
              <dd className="font-medium text-gray-900 mt-0.5">
                {data.usiaBulan !== null ? `${data.usiaBulan} bulan` : "-"}
              </dd>
            </div>
          )}
          {data.kategori === "IBU_HAMIL" && (
            <div>
              <dt className="text-gray-500">Usia Kehamilan</dt>
              <dd className="font-medium text-gray-900 mt-0.5">
                {data.usiaKehamilanMinggu !== null
                  ? `${data.usiaKehamilanMinggu} minggu`
                  : "-"}
              </dd>
            </div>
          )}
          {data.kategori === "PUTUS_SEKOLAH" && (
            <div>
              <dt className="text-gray-500">Jenjang Terakhir</dt>
              <dd className="font-medium text-gray-900 mt-0.5">
                {data.jenjangTerakhir ?? "-"}
              </dd>
            </div>
          )}
          <div>
            <dt className="text-gray-500">Status</dt>
            <dd className="font-medium text-gray-900 mt-0.5">
              {data.status.replaceAll("_", " ")}
            </dd>
          </div>
        </dl>

        <div className="pt-4 border-t border-gray-100 text-sm">
          <p className="text-gray-500">Catatan / Tindak Lanjut</p>
          <p className="text-gray-800 mt-1 whitespace-pre-wrap">
            {data.catatan ?? "-"}
          </p>
        </div>
      </div>
    </div>
  );
}
