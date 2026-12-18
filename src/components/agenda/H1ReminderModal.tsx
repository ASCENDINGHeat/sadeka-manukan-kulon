"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, Calendar, Clock, MapPin, User, X } from "lucide-react";
import { getH1DismissalStorageKey } from "@/lib/agenda-reminder";
import { StatusBadge } from "@/components/common/StatusBadge";

interface ReminderAgenda {
  id: number;
  kodeAgenda: string;
  kategori: "KELURAHAN" | "PKK";
  namaKegiatan: string;
  tanggal: string;
  jam: string;
  lokasi: string | null;
  pic: string;
}

interface H1ReminderModalProps {
  userId: number;
}

export function H1ReminderModal({ userId }: H1ReminderModalProps) {
  const [open, setOpen] = useState(false);
  const [agendas, setAgendas] = useState<ReminderAgenda[]>([]);
  const [targetDate, setTargetDate] = useState<string>("");
  const [todayDate, setTodayDate] = useState<string>("");

  useEffect(() => {
    let active = true;

    async function loadReminders() {
      try {
        const res = await fetch("/api/agenda/reminders", { cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json();
        const items: ReminderAgenda[] = json.data ?? [];
        const today: string = json.todayDate ?? "";
        const target: string = json.targetDate ?? "";

        if (!active || items.length === 0 || !today) return;

        const storageKey = getH1DismissalStorageKey(userId, today);
        const signature = items
          .map((a) => a.id)
          .sort((a, b) => a - b)
          .join(",");
        const dismissedSignature = localStorage.getItem(storageKey);

        if (dismissedSignature !== signature) {
          setAgendas(items);
          setTargetDate(target);
          setTodayDate(today);
          setOpen(true);
        }
      } catch {
        // Silent fail so dashboard remains usable
      }
    }

    loadReminders();
    return () => {
      active = false;
    };
  }, [userId]);

  function handleDismissToday() {
    if (todayDate) {
      const storageKey = getH1DismissalStorageKey(userId, todayDate);
      const signature = agendas
        .map((a) => a.id)
        .sort((a, b) => a - b)
        .join(",");
      localStorage.setItem(storageKey, signature);
    }
    setOpen(false);
  }

  if (!open || agendas.length === 0) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="h1-reminder-title"
    >
      <div className="dropdown-enter w-full max-w-lg rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-[var(--bg-subtle)] border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]">
              <Bell className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="h1-reminder-title"
                className="text-sm font-semibold text-[var(--text-primary)]"
              >
                Pengingat Agenda Besok (H-1)
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Tanggal {targetDate} · {agendas.length} agenda terjadwal
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border-subtle)] px-6 py-2">
          {agendas.map((agenda) => (
            <div key={agenda.id} className="py-3.5 space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <Link
                  href={`/agenda/${agenda.id}`}
                  onClick={() => setOpen(false)}
                  className="text-sm font-semibold text-[var(--text-primary)] hover:underline"
                >
                  {agenda.namaKegiatan}
                </Link>
                <StatusBadge
                  label={agenda.kategori === "KELURAHAN" ? "Kelurahan" : "PKK"}
                  showDot={false}
                />
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Clock className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  {agenda.jam} WIB
                </span>
                {agenda.lokasi && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                    {agenda.lokasi}
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <User className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  PIC: {agenda.pic}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 px-6 py-4 bg-[var(--bg-subtle)] border-t border-[var(--border-subtle)]">
          <Link
            href="/agenda"
            onClick={() => setOpen(false)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)] hover:underline"
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>Lihat semua agenda</span>
          </Link>
          <button
            type="button"
            onClick={handleDismissToday}
            className="btn-primary text-xs py-2"
          >
            Tutup untuk hari ini
          </button>
        </div>
      </div>
    </div>
  );
}
