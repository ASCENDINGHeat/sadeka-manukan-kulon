"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Search, X } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { RequiredLabel } from "@/components/common/RequiredLabel";
import { ConfirmDeleteModal } from "@/components/common/ConfirmDeleteModal";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";

interface UserAccount {
  id: number;
  username: string;
  email: string;
  namaLengkap: string;
  nip: string | null;
  noTelp: string | null;
  isActive: boolean;
  createdAt: string;
}

export default function AkunPegawaiPage() {
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | "true" | "false">("");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    namaLengkap: "",
    username: "",
    email: "",
    nip: "",
    noTelp: "",
    password: "",
  });
  const [saving, setSaving] = useState(false);

  const [resetTarget, setResetTarget] = useState<UserAccount | null>(null);
  const [newPassword, setNewPassword] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<UserAccount | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("q", search.trim());
      if (statusFilter) params.set("isActive", statusFilter);

      const [meRes, usersRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch(`/api/users?${params.toString()}`, { cache: "no-store" }),
      ]);

      if (meRes.ok) {
        const meJson = await meRes.json();
        setCurrentUserId(meJson.data?.id ?? null);
      }

      if (usersRes.ok) {
        const usersJson = await usersRes.json();
        setUsers(usersJson.data ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(createForm),
      });
      const json = await res.json();

      if (!res.ok) {
        setFeedback({
          type: "error",
          text: json?.error?.message || "Gagal membuat akun pegawai.",
        });
        return;
      }

      setCreateOpen(false);
      setCreateForm({
        namaLengkap: "",
        username: "",
        email: "",
        nip: "",
        noTelp: "",
        password: "",
      });
      setFeedback({ type: "success", text: "Akun pegawai berhasil dibuat." });
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(account: UserAccount) {
    setFeedback(null);
    const res = await fetch(`/api/users/${account.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !account.isActive }),
    });
    const json = await res.json();
    if (!res.ok) {
      setFeedback({
        type: "error",
        text: json?.error?.message || "Gagal mengubah status akun.",
      });
      return;
    }
    setFeedback({
      type: "success",
      text: `Akun ${account.username} berhasil ${
        account.isActive ? "dinonaktifkan" : "diaktifkan"
      }.`,
    });
    await loadData();
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!resetTarget) return;
    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch(`/api/users/${resetTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword }),
      });
      const json = await res.json();

      if (!res.ok) {
        setFeedback({
          type: "error",
          text: json?.error?.message || "Gagal mereset kata sandi.",
        });
        return;
      }

      setResetTarget(null);
      setNewPassword("");
      setFeedback({
        type: "success",
        text: `Kata sandi untuk ${resetTarget.username} berhasil diperbarui.`,
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    setDeleting(true);
    setFeedback(null);

    try {
      const res = await fetch(`/api/users/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = await res.json();

      if (!res.ok) {
        setFeedback({
          type: "error",
          text: json?.error?.message || "Gagal menghapus akun.",
        });
        return;
      }

      setDeleteTarget(null);
      setFeedback({ type: "success", text: "Akun pegawai berhasil dihapus." });
      await loadData();
    } finally {
      setDeleting(false);
    }
  }

  const pendingCount = users.filter((u) => !u.isActive).length;

  const columns: DataTableColumn<UserAccount>[] = [
    {
      key: "nama",
      header: "Nama Pegawai",
      render: (row) => (
        <div>
          <p className="font-semibold text-[var(--text-primary)]">
            {row.namaLengkap}
            {row.id === currentUserId && (
              <span className="ml-2 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                Anda
              </span>
            )}
          </p>
          <p className="text-xs text-[var(--text-muted)]">@{row.username}</p>
        </div>
      ),
    },
    {
      key: "email",
      header: "Email Kedinasan",
      render: (row) => (
        <span className="text-[var(--text-secondary)]">{row.email}</span>
      ),
    },
    {
      key: "nip",
      header: "NIP",
      render: (row) => (
        <span className="text-[var(--text-secondary)] tabular-nums">
          {row.nip || "-"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <StatusBadge
          label={row.isActive ? "Aktif" : "Menunggu / Nonaktif"}
          tone={row.isActive ? "success" : "warning"}
        />
      ),
    },
    {
      key: "aksi",
      header: "Aksi",
      render: (row) => {
        const isSelf = row.id === currentUserId;
        return (
          <div className="flex items-center gap-3 text-xs">
            <button
              type="button"
              disabled={isSelf}
              onClick={() => handleToggleActive(row)}
              className="font-semibold text-[var(--text-primary)] hover:underline disabled:opacity-40"
            >
              {row.isActive ? "Nonaktifkan" : "Setujui"}
            </button>
            <button
              type="button"
              onClick={() => {
                setResetTarget(row);
                setNewPassword("");
              }}
              className="font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Reset Sandi
            </button>
            <button
              type="button"
              disabled={isSelf}
              onClick={() => setDeleteTarget(row)}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-40"
            >
              Hapus
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="PENGATURAN AKSES"
        title="Akun Pegawai"
        subtitle="Kelola akun pegawai internal dan setujui pendaftaran akun baru."
        action={
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="btn-primary"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Akun</span>
          </button>
        }
      />

      {pendingCount > 0 && (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-3 text-xs text-[var(--text-secondary)] flex items-center justify-between gap-3">
          <span>
            Terdapat <strong className="text-[var(--text-primary)]">{pendingCount}</strong> akun berstatus nonaktif / menunggu persetujuan.
          </span>
          <button
            type="button"
            onClick={() => setStatusFilter("false")}
            className="font-semibold text-[var(--text-primary)] underline underline-offset-4 shrink-0"
          >
            Tampilkan saja
          </button>
        </div>
      )}

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)]"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, username, email, atau NIP..."
              className="input-field pl-9"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "" | "true" | "false")
            }
            className="input-field w-auto min-w-[160px]"
          >
            <option value="">Semua status</option>
            <option value="true">Aktif</option>
            <option value="false">Menunggu / Nonaktif</option>
          </select>
        </div>

        <p className="text-xs text-[var(--text-muted)] tabular-nums">
          {users.length} data tercatat
        </p>
      </div>

      <DataTable
        columns={columns}
        rows={users}
        rowKey={(row) => row.id}
        loading={loading}
        total={users.length}
        limit={users.length || 10}
        emptyMessage="Belum ada akun pegawai yang sesuai filter."
      />

      {/* Create Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="dropdown-enter w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-subtle)]">
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                Tambah Akun Pegawai
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-3.5">
              <div>
                <RequiredLabel htmlFor="namaLengkap">Nama Lengkap</RequiredLabel>
                <input
                  id="namaLengkap"
                  required
                  value={createForm.namaLengkap}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, namaLengkap: e.target.value })
                  }
                  className="input-field"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <RequiredLabel htmlFor="username">Username</RequiredLabel>
                  <input
                    id="username"
                    required
                    value={createForm.username}
                    onChange={(e) =>
                      setCreateForm({ ...createForm, username: e.target.value })
                    }
                    className="input-field"
                  />
                </div>
                <div>
                  <RequiredLabel htmlFor="nip" required={false}>
                    NIP
                  </RequiredLabel>
                  <input
                    id="nip"
                    value={createForm.nip}
                    onChange={(e) =>
                      setCreateForm({ ...createForm, nip: e.target.value })
                    }
                    className="input-field"
                  />
                </div>
              </div>
              <div>
                <RequiredLabel htmlFor="email">Email Kedinasan</RequiredLabel>
                <input
                  id="email"
                  type="email"
                  required
                  value={createForm.email}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, email: e.target.value })
                  }
                  className="input-field"
                />
              </div>
              <div>
                <RequiredLabel htmlFor="noTelp" required={false}>
                  No. Telepon
                </RequiredLabel>
                <input
                  id="noTelp"
                  value={createForm.noTelp}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, noTelp: e.target.value })
                  }
                  className="input-field"
                />
              </div>
              <div>
                <RequiredLabel htmlFor="newUserPassword">
                  Kata Sandi Awal (min. 8 karakter)
                </RequiredLabel>
                <input
                  id="newUserPassword"
                  type="password"
                  minLength={8}
                  required
                  value={createForm.password}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, password: e.target.value })
                  }
                  className="input-field"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="btn-secondary"
                >
                  Batal
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? "Menyimpan..." : "Simpan Akun"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="dropdown-enter w-full max-w-sm rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-subtle)]">
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                Reset Kata Sandi
              </h3>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleResetPassword} className="p-6 space-y-4">
              <p className="text-sm text-[var(--text-secondary)]">
                Masukkan kata sandi baru untuk akun{" "}
                <strong className="text-[var(--text-primary)]">
                  {resetTarget.namaLengkap}
                </strong>{" "}
                (@{resetTarget.username}).
              </p>
              <div>
                <RequiredLabel htmlFor="resetPasswordInput">
                  Kata Sandi Baru (min. 8 karakter)
                </RequiredLabel>
                <input
                  id="resetPasswordInput"
                  type="password"
                  minLength={8}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="input-field"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="btn-secondary"
                >
                  Batal
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? "Menyimpan..." : "Simpan Kata Sandi"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Hapus akun ini?"
        itemName={
          deleteTarget
            ? `${deleteTarget.namaLengkap} (@${deleteTarget.username})`
            : ""
        }
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
