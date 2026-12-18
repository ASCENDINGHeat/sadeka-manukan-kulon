"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Mail,
  MapPin,
  Send,
  Store,
  UserCheck,
  Users,
} from "lucide-react";
import {
  MonthlySuratChart,
  type MonthlySuratPoint,
} from "@/components/dashboard/MonthlySuratChart";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";

interface AgendaSummary {
  id: number;
  kodeAgenda: string;
  kategori: "KELURAHAN" | "PKK";
  namaKegiatan: string;
  tanggal: string;
  jam: string;
  lokasi: string | null;
  pic: string;
  status: "TERJADWAL" | "SELESAI" | "DIBATALKAN";
}

interface DashboardSummary {
  year: number;
  counts: {
    totalPenduduk: number;
    totalPegawai: number;
    totalSuratMasuk: number;
    totalSuratKeluar: number;
    totalUmkm: number;
    totalAgenda: number;
  };
  latestAgendas: AgendaSummary[];
  monthlySurat: MonthlySuratPoint[];
}

const SHORT_MONTHS = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MEI",
  "JUN",
  "JUL",
  "AGU",
  "SEP",
  "OKT",
  "NOV",
  "DES",
];

function formatAgendaDateParts(isoDate: string): { day: string; month: string } {
  const datePart = String(isoDate).slice(0, 10);
  const [, m, d] = datePart.split("-");
  const monthIdx = Math.max(0, Math.min(11, Number(m) - 1));
  return {
    day: d || "--",
    month: SHORT_MONTHS[monthIdx] || "---",
  };
}

function formatTodayIndonesian(): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date());
  } catch {
    return "";
  }
}

export default function DashboardHomePage() {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [todayLabel, setTodayLabel] = useState("");

  useEffect(() => {
    setTodayLabel(formatTodayIndonesian());
  }, []);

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
      label: "Penduduk",
      caption: "Data warga tercatat",
      value: summary?.counts.totalPenduduk ?? 0,
      href: "/penduduk",
      icon: Users,
    },
    {
      label: "Pegawai",
      caption: "Pegawai tercatat",
      value: summary?.counts.totalPegawai ?? 0,
      href: "/pegawai",
      icon: UserCheck,
    },
    {
      label: "Surat masuk",
      caption: "Surat masuk dalam arsip",
      value: summary?.counts.totalSuratMasuk ?? 0,
      href: "/surat",
      icon: Mail,
    },
    {
      label: "Surat keluar",
      caption: "Surat keluar dalam arsip",
      value: summary?.counts.totalSuratKeluar ?? 0,
      href: "/surat?jenis=KELUAR",
      icon: Send,
    },
    {
      label: "UMKM",
      caption: "Usaha terdaftar",
      value: summary?.counts.totalUmkm ?? 0,
      href: "/umkm",
      icon: Store,
    },
    {
      label: "Agenda",
      caption: "Kegiatan dalam agenda",
      value: summary?.counts.totalAgenda ?? 0,
      href: "/agenda",
      icon: Calendar,
    },
  ];

  const quickLinks = [
    {
      title: "Tambah agenda",
      subtitle: "Buat jadwal kegiatan",
      href: "/agenda/tambah",
      icon: Calendar,
    },
    {
      title: "Catat surat",
      subtitle: "Arsipkan surat masuk atau keluar",
      href: "/surat/tambah",
      icon: Mail,
    },
    {
      title: "Data infrastruktur",
      subtitle: "Lihat aset dan kondisi",
      href: "/infrastruktur",
      icon: MapPin,
    },
  ];

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="RUANG KERJA / RINGKASAN"
        title="Dashboard"
        subtitle="Pantau data administrasi dan agenda terbaru dalam satu tempat."
        action={
          todayLabel ? (
            <div className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] shadow-2xs">
              <Calendar className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              <span className="capitalize">{todayLabel}</span>
            </div>
          ) : null
        }
      />

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* 6 Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="group surface-card-interactive p-4"
            >
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                <Icon className="h-3.5 w-3.5 text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-colors shrink-0" />
                <span className="truncate">{card.label}</span>
              </div>
              {loading ? (
                <div className="mt-3 skeleton-bar h-7 w-14" />
              ) : (
                <p className="mt-3 text-2xl sm:text-[26px] font-bold tracking-tight text-[var(--text-primary)] tabular-nums leading-none">
                  {card.value.toLocaleString("id-ID")}
                </p>
              )}
              <p className="mt-2.5 text-[11px] text-[var(--text-muted)] truncate">
                {card.caption}
              </p>
            </Link>
          );
        })}
      </div>

      {/* Main Content: Agenda Terbaru + Aktivitas Surat */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Agenda Terbaru */}
        <section className="lg:col-span-7 surface-card p-6">
          <div className="flex items-start justify-between gap-3 mb-5">
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Agenda terbaru
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Jadwal kegiatan dan rapat kelurahan.
              </p>
            </div>
            <Link
              href="/agenda"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-primary)] hover:opacity-75 shrink-0"
            >
              <span>Lihat semua</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="divide-y divide-[var(--border-subtle)]">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={`ag-skel-${i}`}
                  className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                >
                  <div className="flex items-center gap-3.5 flex-1">
                    <div className="skeleton-bar h-11 w-11 rounded-lg shrink-0" />
                    <div className="space-y-2 flex-1">
                      <div className="skeleton-bar h-4 w-3/5" />
                      <div className="skeleton-bar h-3 w-2/5" />
                    </div>
                  </div>
                  <div className="skeleton-bar h-5 w-20 rounded-full shrink-0" />
                </div>
              ))}
            </div>
          ) : !summary || summary.latestAgendas.length === 0 ? (
            <div className="py-12 text-center text-sm text-[var(--text-muted)]">
              Belum ada agenda kegiatan tercatat.
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {summary.latestAgendas.map((ag) => {
                const { day, month } = formatAgendaDateParts(ag.tanggal);
                const statusLabel =
                  ag.status === "TERJADWAL"
                    ? "Terjadwal"
                    : ag.status === "SELESAI"
                    ? "Selesai"
                    : "Dibatalkan";
                const tone =
                  ag.status === "TERJADWAL"
                    ? "warning"
                    : ag.status === "SELESAI"
                    ? "success"
                    : "danger";

                return (
                  <Link
                    key={ag.id}
                    href={`/agenda/${ag.id}`}
                    className="-mx-2 flex items-center justify-between gap-4 rounded-lg px-2 py-3 first:mt-0 last:mb-0 hover:bg-[var(--bg-subtle)]/70 transition-colors group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-center">
                        <span className="text-sm font-bold leading-none text-[var(--text-primary)] tabular-nums">
                          {day}
                        </span>
                        <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                          {month}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--text-primary)] group-hover:underline truncate">
                          {ag.namaKegiatan}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--text-muted)] truncate">
                          {ag.jam} WIB
                          {ag.lokasi ? ` · ${ag.lokasi}` : ""}
                        </p>
                      </div>
                    </div>

                    <StatusBadge label={statusLabel} tone={tone} showDot={false} />
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Right: Aktivitas Surat */}
        <section className="lg:col-span-5 surface-card p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Aktivitas surat
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Jumlah surat per bulan
              </p>
            </div>
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] focus:outline-none focus:border-[var(--brand-primary)] cursor-pointer transition-colors"
              aria-label="Pilih Tahun"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="h-60 flex items-end justify-between gap-2 px-2 pt-6 pb-2">
              {[42, 68, 52, 85, 60, 74, 48, 90, 64, 55, 72, 46].map((h, i) => (
                <div
                  key={`bar-skel-${i}`}
                  className="skeleton-bar flex-1"
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>
          ) : (
            <MonthlySuratChart data={summary?.monthlySurat ?? []} />
          )}

          <p className="text-[11px] text-[var(--text-muted)]">
            Periode Januari–Desember {year}
          </p>
        </section>
      </div>

      {/* Akses Cepat */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          Akses cepat
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {quickLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.title}
                href={item.href}
                className="group surface-card-interactive flex items-center justify-between gap-4 p-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                      {item.title}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] truncate">
                      {item.subtitle}
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-[var(--text-muted)] group-hover:text-[var(--text-primary)] group-hover:translate-x-0.5 transition-all shrink-0" />
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
