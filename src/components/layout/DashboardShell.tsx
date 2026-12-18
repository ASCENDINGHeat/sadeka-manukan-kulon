"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  FileText,
  Heart,
  Home,
  Landmark,
  LayoutGrid,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Palette,
  ShieldCheck,
  Store,
  User,
  Users,
  X,
} from "lucide-react";
import {
  resolvePageTitle,
  SIDEBAR_NAV_GROUPS,
  type NavItem,
} from "./nav-config";
import { H1ReminderModal } from "@/components/agenda/H1ReminderModal";
import {
  applyTheme,
  getStoredTheme,
  THEME_PRESETS,
  type ThemePresetId,
} from "@/lib/theme";

const ICON_MAP: Record<
  NavItem["icon"],
  React.ComponentType<{ className?: string }>
> = {
  LayoutGrid,
  Calendar,
  Mail,
  Users,
  Home,
  FileText,
  Heart,
  Store,
  MapPin,
};

interface DashboardShellProps {
  user: {
    userId: number;
    namaLengkap: string;
    username: string;
    email: string;
  };
  children: React.ReactNode;
}

export function DashboardShell({ user, children }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [theme, setTheme] = useState<ThemePresetId>("monokrom");
  const dropdownRef = useRef<HTMLDivElement>(null);

  const pageTitle = resolvePageTitle(pathname);

  useEffect(() => {
    setTheme(getStoredTheme());
  }, []);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setProfileOpen(false);
      }
    }
    if (profileOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
    }
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [profileOpen]);

  function handleSelectTheme(preset: ThemePresetId) {
    setTheme(preset);
    applyTheme(preset);
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const sidebarContent = (
    <div
      className="flex h-full flex-col"
      style={{
        backgroundColor: "var(--sidebar-bg)",
        color: "var(--sidebar-text)",
      }}
    >
      {/* Brand header */}
      <div
        className="flex items-center justify-between px-4 py-4 border-b"
        style={{ borderColor: "var(--sidebar-border)" }}
      >
        <Link href="/" className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#111111]">
            <Landmark className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[13px] font-semibold tracking-tight text-white truncate">
              Kelurahan Manukan Kulon
            </p>
            <p
              className="text-[10px] font-medium uppercase tracking-[0.12em] truncate"
              style={{ color: "var(--sidebar-muted)" }}
            >
              Kota Surabaya
            </p>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden rounded-lg p-1.5 hover:bg-white/10 text-white/70 hover:text-white"
          aria-label="Tutup menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation groups */}
      <nav className="sidebar-scroll flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {SIDEBAR_NAV_GROUPS.map((group, idx) => (
          <div key={group.title ?? `group-${idx}`}>
            {group.title && (
              <p
                className="px-2.5 mb-2 text-[10px] font-medium uppercase tracking-[0.08em] leading-snug"
                style={{ color: "var(--sidebar-muted)" }}
              >
                {group.title}
              </p>
            )}
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = ICON_MAP[item.icon];
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-all ${
                        isActive ? "shadow-xs" : ""
                      }`}
                      style={
                        isActive
                          ? {
                              backgroundColor: "var(--sidebar-active-bg)",
                              color: "var(--sidebar-active-text)",
                            }
                          : {
                              color: "var(--sidebar-text)",
                            }
                      }
                      onMouseEnter={(e) => {
                        if (!isActive) {
                          e.currentTarget.style.backgroundColor =
                            "var(--sidebar-hover)";
                          e.currentTarget.style.color = "#ffffff";
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isActive) {
                          e.currentTarget.style.backgroundColor = "transparent";
                          e.currentTarget.style.color = "var(--sidebar-text)";
                        }
                      }}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Bottom logout */}
      <div
        className="border-t p-3"
        style={{ borderColor: "var(--sidebar-border)" }}
      >
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50"
          style={{ color: "var(--sidebar-text)" }}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>{loggingOut ? "Keluar..." : "Logout"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative flex w-64 max-w-[82vw] flex-col z-50">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 backdrop-blur-md px-4 sm:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              aria-label="Buka menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-xs sm:text-[13px] min-w-0"
            >
              <span className="hidden sm:inline text-[var(--text-muted)] truncate">
                Sistem Arsip dan Pendataan Kelurahan Manukan Kulon
              </span>
              <ChevronRight className="hidden sm:inline h-3.5 w-3.5 text-[var(--text-muted)] shrink-0" />
              <span className="font-semibold text-[var(--text-primary)] truncate">
                {pageTitle}
              </span>
            </nav>
          </div>

          {/* Profile & Theme Switcher Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((prev) => !prev)}
              className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-[var(--bg-subtle)] cursor-pointer transition-colors"
              aria-expanded={profileOpen}
              aria-haspopup="menu"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                <User className="h-4 w-4" />
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-xs font-semibold text-[var(--text-primary)] leading-tight">
                  {user.namaLengkap}
                </p>
                <p className="text-[11px] text-[var(--text-muted)] leading-tight mt-0.5">
                  Pegawai internal
                </p>
              </div>
              <ChevronDown
                className={`h-3.5 w-3.5 text-[var(--text-muted)] transition-transform duration-150 ${
                  profileOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {profileOpen && (
              <div
                className="dropdown-enter absolute right-0 mt-2 w-64 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 z-40"
                style={{ boxShadow: "var(--shadow-dropdown)" }}
              >
                <div className="px-2.5 py-2 border-b border-[var(--border-subtle)]">
                  <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                    {user.namaLengkap}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] truncate">
                    {user.email}
                  </p>
                </div>

                <div className="py-1.5 border-b border-[var(--border-subtle)]">
                  <Link
                    href="/akun"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
                  >
                    <ShieldCheck className="h-4 w-4 text-[var(--text-secondary)]" />
                    <span>Akun Pegawai & Persetujuan</span>
                  </Link>
                </div>

                <div className="py-2 px-2.5 border-b border-[var(--border-subtle)]">
                  <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
                    <Palette className="h-3.5 w-3.5" />
                    <span>Tema Warna</span>
                  </div>
                  <div className="space-y-1">
                    {THEME_PRESETS.map((preset) => {
                      const active = theme === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleSelectTheme(preset.id)}
                          className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs transition-colors ${
                            active
                              ? "bg-[var(--bg-subtle)] font-semibold text-[var(--text-primary)]"
                              : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <span className="flex items-center -space-x-1">
                              <span
                                className="h-3.5 w-3.5 rounded-full border border-white"
                                style={{ backgroundColor: preset.swatch }}
                              />
                              <span
                                className="h-3.5 w-3.5 rounded-full border border-white"
                                style={{ backgroundColor: preset.accentSwatch }}
                              />
                            </span>
                            <span>{preset.label}</span>
                          </span>
                          {active && (
                            <Check className="h-3.5 w-3.5 text-[var(--text-primary)]" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-1.5">
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition-colors disabled:opacity-50"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>{loggingOut ? "Keluar..." : "Logout"}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-8 sm:py-8 max-w-[1360px] w-full mx-auto">
          <div key={pathname} className="page-enter">
            {children}
          </div>
        </main>
      </div>

      <H1ReminderModal userId={user.userId} />
    </div>
  );
}
