"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Eye, EyeOff, Landmark, Lock } from "lucide-react";
import { AuthBrandPanel } from "@/components/auth/AuthBrandPanel";

export default function RegisterPage() {
  const [form, setForm] = useState({
    namaLengkap: "",
    nip: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (form.password !== form.confirmPassword) {
      setError("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();

      if (!res.ok) {
        setError(
          json?.error?.message ||
            "Gagal mengajukan pendaftaran. Periksa kembali data Anda."
        );
        return;
      }

      setSuccessMessage(
        json?.data?.message ||
          "Pendaftaran berhasil diajukan. Akun Anda akan aktif setelah disetujui oleh admin kelurahan."
      );
      setForm({
        namaLengkap: "",
        nip: "",
        email: "",
        password: "",
        confirmPassword: "",
      });
    } catch {
      setError("Tidak dapat terhubung ke server. Coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[var(--bg-canvas)]">
      <AuthBrandPanel />

      <div className="flex flex-col justify-center bg-[var(--bg-surface)] px-6 py-10 sm:px-12 lg:px-16">
        <div className="page-enter mx-auto w-full max-w-[380px] space-y-5">
          {/* Mobile Brand Header */}
          <div className="lg:hidden flex items-center gap-2.5">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-lg text-white"
              style={{ backgroundColor: "var(--sidebar-bg)" }}
            >
              <Landmark className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                Kelurahan Manukan Kulon
              </p>
              <p className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                Kota Surabaya
              </p>
            </div>
          </div>

          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--text-muted)]">
              Akses Pegawai / Pendaftaran
            </p>
            <h2 className="mt-1.5 text-[28px] font-bold tracking-tight text-[var(--text-primary)]">
              Daftar akun
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Ajukan akses menggunakan email kedinasan Anda.
            </p>
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          {successMessage ? (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <span>Pendaftaran Terkirim</span>
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {successMessage}
              </p>
              <Link href="/login" className="btn-primary w-full py-2.5">
                Kembali ke Halaman Masuk
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label
                  htmlFor="namaLengkap"
                  className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]"
                >
                  Nama lengkap *
                </label>
                <input
                  id="namaLengkap"
                  type="text"
                  required
                  value={form.namaLengkap}
                  onChange={(e) =>
                    setForm({ ...form, namaLengkap: e.target.value })
                  }
                  placeholder="Nama sesuai identitas"
                  className="input-field"
                />
              </div>

              <div>
                <label
                  htmlFor="nip"
                  className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]"
                >
                  NIP *
                </label>
                <input
                  id="nip"
                  type="text"
                  required
                  value={form.nip}
                  onChange={(e) => setForm({ ...form, nip: e.target.value })}
                  placeholder="Masukkan NIP"
                  className="input-field"
                />
              </div>

              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]"
                >
                  Email kedinasan *
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="nama@instansi.go.id"
                  className="input-field"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]"
                >
                  Kata sandi *
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    value={form.password}
                    onChange={(e) =>
                      setForm({ ...form, password: e.target.value })
                    }
                    placeholder="Minimal 8 karakter"
                    className="input-field pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    aria-label="Toggle kata sandi"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]"
                >
                  Konfirmasi kata sandi *
                </label>
                <div className="relative">
                  <input
                    id="confirmPassword"
                    type={showConfirm ? "text" : "password"}
                    required
                    minLength={8}
                    value={form.confirmPassword}
                    onChange={(e) =>
                      setForm({ ...form, confirmPassword: e.target.value })
                    }
                    placeholder="Ulangi kata sandi"
                    className="input-field pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    aria-label="Toggle konfirmasi kata sandi"
                  >
                    {showConfirm ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-lg bg-[var(--bg-subtle)] px-3 py-2.5 text-xs text-[var(--text-secondary)]">
                <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                <span>Akun aktif setelah disetujui admin kelurahan.</span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary w-full py-2.5"
              >
                {submitting ? "Mengajukan..." : "Ajukan Pendaftaran"}
              </button>
            </form>
          )}

          <p className="text-xs text-[var(--text-secondary)] text-center">
            Sudah punya akun?{" "}
            <Link
              href="/login"
              className="font-semibold text-[var(--text-primary)] underline underline-offset-4 hover:opacity-80"
            >
              Masuk
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
