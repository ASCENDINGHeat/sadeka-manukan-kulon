"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Calendar, Clock, MapPin, User } from "lucide-react";

interface AgendaDetail {
  id: number;
  kodeAgenda: string;
  kategori: "KELURAHAN" | "PKK";
  namaKegiatan: string;
  tanggal: string;
  jam: string;
  lokasi: string | null;
  pic: string;
  peserta: string | null;
  status: "TERJADWAL" | "SELESAI" | "DIBATALKAN";
  catatan: string | null;
}

export default function AgendaDetailPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<AgendaDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/agenda/${params.id}`, { cache: "no-store" });
      if (!res.ok) {
        setData(null);
        return;
      }
      const json = await res.json();
      setData(json.data);
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  async function updateStatus(status: AgendaDetail["status"]) {
    setUpdating(true);
    try {
      const res = await fetch(`/api/agenda/${params.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) await loadDetail();
    } finally {
      setUpdating(false);
    }
  }

  if (loading) return <p className="text-sm text-gray-500">Memuat detail agenda...</p>;
  if (!data) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-red-600">Agenda tidak ditemukan.</p>
        <Link href="/agenda" className="text-sm text-blue-700 hover:underline">
          &larr; Kembali ke Agenda
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Link
        href="/agenda"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke Daftar Agenda
      </Link>

      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 pb-4">
          <div>
            <p className="font-mono text-xs text-gray-500">
              {data.kodeAgenda} &bull; {data.kategori}
            </p>
            <h2 className="text-xl font-bold text-gray-900">
              {data.namaKegiatan}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {(["TERJADWAL", "SELESAI", "DIBATALKAN"] as const).map((st) => (
              <button
                key={st}
                type="button"
                disabled={updating || data.status === st}
                onClick={() => updateStatus(st)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors ${
                  data.status === st
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <dl className="grid sm:grid-cols-2 gap-4 text-sm">
          <div className="flex items-center gap-2 text-gray-700">
            <Calendar className="h-4 w-4 text-gray-400" />
            <span>Tanggal: {String(data.tanggal).slice(0, 10)}</span>
          </div>
          <div className="flex items-center gap-2 text-gray-700">
            <Clock className="h-4 w-4 text-gray-400" />
            <span>Jam: {data.jam} WIB</span>
          </div>
          <div className="flex items-center gap-2 text-gray-700">
            <MapPin className="h-4 w-4 text-gray-400" />
            <span>Lokasi: {data.lokasi || "-"}</span>
          </div>
          <div className="flex items-center gap-2 text-gray-700">
            <User className="h-4 w-4 text-gray-400" />
            <span>PIC: {data.pic}</span>
          </div>
        </dl>

        {data.peserta && (
          <div>
            <p className="text-xs text-gray-500">Peserta</p>
            <p className="text-sm text-gray-900">{data.peserta}</p>
          </div>
        )}
        {data.catatan && (
          <div>
            <p className="text-xs text-gray-500">Catatan</p>
            <p className="text-sm text-gray-900 whitespace-pre-line">
              {data.catatan}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
