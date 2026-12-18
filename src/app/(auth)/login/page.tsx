"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Landmark } from "lucide-react";
import { AuthBrandPanel } from "@/components/auth/AuthBrandPanel";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/";

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password, rememberMe }),
      });

      const json = await res.json();
      if (!res.ok) {
        setError(
          json?.error?.message || "Gagal masuk. Periksa kembali data Anda."
        );
        return;
      }

      const safeRedirect = redirectTo.startsWith("/") ? redirectTo : "/";
      router.push(safeRedirect);
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server. Coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[var(--bg-canvas)]">
      <AuthBrandPanel />

      <div className="flex flex-col justify-center bg-[var(--bg-surface)] px-6 py-12 sm:px-12 lg:px-16">
        <div className="page-enter mx-auto w-full max-w-[380px] space-y-6">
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
              Akses Pegawai / Masuk
            </p>
            <h2 className="mt-1.5 text-[28px] font-bold tracking-tight text-[var(--text-primary)]">
              Masuk ke sistem
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Gunakan akun kedinasan untuk membuka ruang kerja.
            </p>
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="identifier"
                className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]"
              >
                Email kedinasan <span className="text-[var(--text-primary)]">*</span>
              </label>
              <input
                id="identifier"
                type="text"
                autoComplete="username"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="nama@instansi.go.id"
                className="input-field"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]"
              >
                Kata sandi <span className="text-[var(--text-primary)]">*</span>
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="input-field pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--brand-primary)]"
              />
              <span>Ingat saya di perangkat ini</span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full py-2.5"
            >
              {submitting ? "Memproses..." : "Masuk"}
            </button>
          </form>

          <p className="text-xs text-[var(--text-secondary)] text-center">
            Belum punya akun?{" "}
            <Link
              href="/register"
              className="font-semibold text-[var(--text-primary)] underline underline-offset-4 hover:opacity-80"
            >
              Daftar akun
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--bg-canvas)]" />}>
      <LoginForm />
    </Suspense>
  );
}
