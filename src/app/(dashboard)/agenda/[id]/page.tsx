"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Pencil } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";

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
  updatedAt?: string;
}

function formatLongDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date(String(iso).slice(0, 10) + "T00:00:00"));
  } catch {
    return String(iso).slice(0, 10);
  }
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

  if (loading) {
    return (
      <p className="text-sm text-[var(--text-muted)]">Memuat detail agenda...</p>
    );
  }
  if (!data) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-red-600">Agenda tidak ditemukan.</p>
        <Link
          href="/agenda"
          className="text-sm font-medium text-[var(--text-primary)] underline"
        >
          Kembali ke Agenda Kegiatan
        </Link>
      </div>
    );
  }

  const statusLabel =
    data.status === "TERJADWAL"
      ? "Terjadwal"
      : data.status === "SELESAI"
      ? "Selesai"
      : "Dibatalkan";

  return (
    <div className="space-y-6">
      <PageHeader
        backHref="/agenda"
        backLabel="Agenda Kegiatan"
        title={data.namaKegiatan}
        subtitle={`Detail kegiatan · ${data.kodeAgenda}`}
        action={
          <Link href={`/agenda/${data.id}/edit`} className="btn-secondary">
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit Agenda</span>
          </Link>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6 space-y-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Rincian kegiatan
            </h2>
            <StatusBadge
              label={statusLabel}
              tone={
                data.status === "TERJADWAL"
                  ? "warning"
                  : data.status === "SELESAI"
                  ? "success"
                  : "danger"
              }
              showDot={false}
            />
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-y-5 gap-x-8 text-sm">
            <div>
              <dt className="text-xs text-[var(--text-muted)]">Kategori</dt>
              <dd className="mt-1 font-semibold text-[var(--text-primary)]">
                {data.kategori === "KELURAHAN" ? "Kelurahan" : "PKK"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--text-muted)]">Tanggal</dt>
              <dd className="mt-1 font-semibold text-[var(--text-primary)] capitalize">
                {formatLongDate(data.tanggal)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--text-muted)]">Waktu mulai</dt>
              <dd className="mt-1 font-semibold text-[var(--text-primary)] tabular-nums">
                {data.jam} WIB
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--text-muted)]">Lokasi</dt>
              <dd className="mt-1 font-semibold text-[var(--text-primary)]">
                {data.lokasi || "-"}
              </dd>
            </div>
          </dl>

          <div className="pt-5 border-t border-[var(--border-subtle)]">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              Catatan agenda
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)] whitespace-pre-line">
              {data.catatan || "Tidak ada catatan tambahan untuk agenda ini."}
            </p>
          </div>
        </div>

        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6 space-y-4">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Koordinasi kegiatan
            </h2>

            <dl className="space-y-4 text-sm">
              <div>
                <dt className="text-xs text-[var(--text-muted)]">
                  Penanggung jawab
                </dt>
                <dd className="mt-1 font-semibold text-[var(--text-primary)]">
                  {data.pic}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--text-muted)]">Peserta</dt>
                <dd className="mt-1 font-semibold text-[var(--text-primary)]">
                  {data.peserta || "-"}
                </dd>
              </div>
            </dl>

            <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2">
              <p className="text-xs text-[var(--text-muted)]">
                Ubah status cepat
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(["TERJADWAL", "SELESAI", "DIBATALKAN"] as const).map((st) => {
                  const active = data.status === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      disabled={updating || active}
                      onClick={() => updateStatus(st)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-medium border transition-colors ${
                        active
                          ? "text-[var(--brand-primary-text)] border-transparent"
                          : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                      }`}
                      style={
                        active
                          ? { backgroundColor: "var(--brand-primary)" }
                          : undefined
                      }
                    >
                      {st === "TERJADWAL"
                        ? "Terjadwal"
                        : st === "SELESAI"
                        ? "Selesai"
                        : "Dibatalkan"}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
