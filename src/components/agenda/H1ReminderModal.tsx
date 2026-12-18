"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, Calendar, Clock, MapPin, User, X } from "lucide-react";
import { getH1DismissalStorageKey } from "@/lib/agenda-reminder";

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
        const signature = items.map((a) => a.id).sort((a, b) => a - b).join(",");
        const dismissedSignature = localStorage.getItem(storageKey);

        // Show if not dismissed today, or if new H-1 agendas were added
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
      const signature = agendas.map((a) => a.id).sort((a, b) => a - b).join(",");
      localStorage.setItem(storageKey, signature);
    }
    setOpen(false);
  }

  if (!open || agendas.length === 0) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="h1-reminder-title"
    >
      <div className="w-full max-w-lg rounded-xl bg-white shadow-xl border border-gray-200 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 bg-amber-50 border-b border-amber-100">
          <div className="flex items-center gap-2.5 text-amber-900">
            <Bell className="h-5 w-5 text-amber-600 shrink-0" />
            <div>
              <h2 id="h1-reminder-title" className="text-base font-semibold">
                Pengingat Agenda Besok (H-1)
              </h2>
              <p className="text-xs text-amber-700">
                Tanggal {targetDate} &bull; {agendas.length} agenda terjadwal
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg p-1 text-amber-700 hover:bg-amber-100"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-gray-100 px-5 py-2">
          {agendas.map((agenda) => (
            <div key={agenda.id} className="py-3 space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <Link
                  href={`/agenda/${agenda.id}`}
                  onClick={() => setOpen(false)}
                  className="text-sm font-semibold text-gray-900 hover:text-blue-700 hover:underline"
                >
                  {agenda.namaKegiatan}
                </Link>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                    agenda.kategori === "PKK"
                      ? "bg-purple-100 text-purple-800"
                      : "bg-blue-100 text-blue-800"
                  }`}
                >
                  {agenda.kategori}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-gray-400" />
                  {agenda.jam} WIB
                </span>
                {agenda.lokasi && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-gray-400" />
                    {agenda.lokasi}
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <User className="h-3.5 w-3.5 text-gray-400" />
                  PIC: {agenda.pic}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 px-5 py-3.5 bg-gray-50 border-t border-gray-100">
          <Link
            href="/agenda"
            onClick={() => setOpen(false)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:underline"
          >
            <Calendar className="h-3.5 w-3.5" />
            Lihat semua agenda
          </Link>
          <button
            type="button"
            onClick={handleDismissToday}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
          >
            Tutup untuk hari ini
          </button>
        </div>
      </div>
    </div>
  );
}
