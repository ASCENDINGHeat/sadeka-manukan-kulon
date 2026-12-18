import React from "react";
import { AlignLeft, Archive, Landmark, Lock, Mail } from "lucide-react";

export function AuthBrandPanel() {
  return (
    <div
      className="hidden lg:flex flex-col justify-between p-12 text-white relative overflow-hidden"
      style={{
        backgroundColor: "var(--sidebar-bg)",
        backgroundImage:
          "radial-gradient(ellipse 80% 60% at 50% 45%, rgba(255, 255, 255, 0.055), transparent 70%)",
      }}
    >
      {/* Top Institution Identity */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 border border-white/10 text-white">
          <Landmark className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-semibold tracking-tight text-white">
            Kelurahan Manukan Kulon
          </p>
          <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-white/50">
            Kota Surabaya
          </p>
        </div>
      </div>

      {/* Center Editorial Title + Minimal Workflow Grid Card */}
      <div className="max-w-md space-y-6">
        <div className="space-y-3">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-white/50">
            Portal Administrasi Internal
          </p>
          <h1 className="text-4xl font-bold tracking-tight leading-[1.12] text-white">
            Sistem Arsip
            <br />
            dan Pendataan
          </h1>
          <p className="text-sm leading-relaxed text-white/65">
            Satu ruang kerja untuk pengelolaan arsip dan data administrasi
            Kelurahan Manukan Kulon.
          </p>
        </div>

        {/* Minimalist Monochrome Grid Graphic */}
        <div
          className="relative rounded-2xl border border-white/10 p-8 overflow-hidden"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
            backgroundColor: "rgba(255,255,255,0.02)",
          }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] text-white/80">
              <Mail className="h-5 w-5" />
            </div>

            <div className="flex-1 border-t border-dashed border-white/25 relative">
              <span className="absolute -top-1 right-0 h-2 w-2 rounded-full bg-white/70" />
            </div>

            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/25 bg-white/[0.08] text-white shadow-[0_8px_24px_rgba(0,0,0,0.35)]">
              <Archive className="h-7 w-7" />
            </div>

            <div className="flex-1 border-t border-dashed border-white/25 relative">
              <span className="absolute -top-1 left-0 h-2 w-2 rounded-full bg-white/70" />
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] text-white/80">
              <AlignLeft className="h-5 w-5" />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Notice */}
      <div className="flex items-center gap-2 text-xs text-white/50">
        <Lock className="h-3.5 w-3.5 shrink-0" />
        <span>Akses terbatas untuk pegawai kelurahan.</span>
      </div>
    </div>
  );
}
