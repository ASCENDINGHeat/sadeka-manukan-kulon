"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  FileText,
  Mail,
  Store,
  Users,
  ArrowRight,
  Clock,
  MapPin,
} from "lucide-react";
import {
  MonthlySuratChart,
  type MonthlySuratPoint,
} from "@/components/dashboard/MonthlySuratChart";

interface AgendaSummary {
  id: number;
  kodeAgenda: string;
  kategori: "KELURAHAN" | "PKK";
  namaKegiatan: string;
  tanggal: string;
  jam: string;
  lokasi: string | null;
  pic: string;
}

interface DashboardSummary {
  year: number;
  counts: {
    totalPenduduk: number;
    totalSuratMasuk: number;
    totalUmkm: number;
    totalAgenda: number;
  };
  latestAgendas: AgendaSummary[];
  monthlySurat: MonthlySuratPoint[];
}

export default function DashboardHomePage() {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/dashboard/summary?year=${year}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message ?? "Gagal memuat ringkasan.");
      }
      setSummary(json.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat data dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, [year]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const yearOptions = [
    currentYear - 2,
    currentYear - 1,
    currentYear,
    currentYear + 1,
  ];

  const statCards = [
    {
      label: "Penduduk Aktif",
      value: summary?.counts.totalPenduduk ?? 0,
      href: "/penduduk",
      icon: Users,
      accent: "bg-blue-50 text-blue-700",
    },
    {
      label: "Total Surat Masuk",
      value: summary?.counts.totalSuratMasuk ?? 0,
      href: "/surat",
      icon: Mail,
      accent: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "UMKM Aktif",
      value: summary?.counts.totalUmkm ?? 0,
      href: "/umkm",
      icon: Store,
      accent: "bg-amber-50 text-amber-700",
    },
    {
      label: "Agenda Terjadwal",
      value: summary?.counts.totalAgenda ?? 0,
      href: "/agenda",
      icon: Calendar,
      accent: "bg-indigo-50 text-indigo-700",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Dashboard SADEKA Manukan Kulon
        </h1>
        <p className="text-sm text-gray-600 mt-0.5">
          Ringkasan data kependudukan, persuratan, UMKM, dan agenda Kelurahan Manukan Kulon.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* 4 Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm hover:border-blue-300 transition-colors flex items-center justify-between gap-4"
            >
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                  {card.label}
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {loading ? "..." : card.value.toLocaleString("id-ID")}
                </p>
              </div>
              <div className={`rounded-xl p-3 ${card.accent}`}>
                <Icon className="h-5 w-5" />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Main Content: Chart + Latest Agendas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-gray-900">
                Statistik Surat Masuk & Keluar
              </h2>
              <p className="text-xs text-gray-500">
                Rekapitulasi bulanan arsip persuratan tahun {year}
              </p>
            </div>
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm bg-white"
              aria-label="Pilih Tahun"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  Tahun {y}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="h-72 flex items-center justify-center text-sm text-gray-500">
              Memuat grafik persuratan...
            </div>
          ) : (
            <MonthlySuratChart data={summary?.monthlySurat ?? []} />
          )}
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-gray-900">
                Agenda Terdekat
              </h2>
              <Link
                href="/agenda"
                className="text-xs font-medium text-blue-700 hover:underline"
              >
                Lihat Semua
              </Link>
            </div>

            {loading ? (
              <p className="text-sm text-gray-500">Memuat agenda...</p>
            ) : !summary || summary.latestAgendas.length === 0 ? (
              <p className="text-sm text-gray-500">
                Belum ada agenda terjadwal.
              </p>
            ) : (
              <div className="space-y-3">
                {summary.latestAgendas.map((ag) => (
                  <Link
                    key={ag.id}
                    href={`/agenda/${ag.id}`}
                    className="block rounded-lg border border-gray-100 bg-gray-50/70 p-3 hover:border-blue-200 hover:bg-blue-50/40 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-blue-700">
                        {ag.kodeAgenda}
                      </span>
                      <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-gray-600 border border-gray-200">
                        {ag.kategori}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-gray-900 mt-1 line-clamp-1">
                      {ag.namaKegiatan}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 mt-1.5">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {String(ag.tanggal).slice(0, 10)} • {ag.jam} WIB
                      </span>
                      {ag.lokasi && (
                        <span className="inline-flex items-center gap-1 truncate max-w-[140px]">
                          <MapPin className="h-3 w-3 shrink-0" />
                          {ag.lokasi}
                        </span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <Link
            href="/ahli-waris"
            className="flex items-center justify-between rounded-lg border border-blue-100 bg-blue-50/70 px-4 py-3 text-sm font-medium text-blue-800 hover:bg-blue-100/70 transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Tracking Surat Ahli Waris (SKAW)
            </span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
