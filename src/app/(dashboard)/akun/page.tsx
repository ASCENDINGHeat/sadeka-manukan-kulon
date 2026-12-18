"use client";

import React, { useCallback, useEffect, useState } from "react";
import { KeyRound, Plus, Search, Trash2, UserCheck, UserX, X } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { RequiredLabel } from "@/components/common/RequiredLabel";
import { ConfirmDeleteModal } from "@/components/common/ConfirmDeleteModal";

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
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  // Create modal state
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

  // Reset password modal state
  const [resetTarget, setResetTarget] = useState<UserAccount | null>(null);
  const [newPassword, setNewPassword] = useState("");

  // Delete modal state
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

  const columns: DataTableColumn<UserAccount>[] = [
    {
      key: "nama",
      header: "Nama Pegawai",
      render: (row) => (
        <div>
          <p className="font-medium text-gray-900">
            {row.namaLengkap}{" "}
            {row.id === currentUserId && (
              <span className="ml-1 rounded bg-blue-50 px-1.5 py-0.5 text-[11px] font-medium text-blue-700">
                Anda
              </span>
            )}
          </p>
          <p className="text-xs text-gray-500">@{row.username}</p>
        </div>
      ),
    },
    {
      key: "email",
      header: "Email Kedinasan",
      render: (row) => <span className="text-gray-700">{row.email}</span>,
    },
    {
      key: "nip",
      header: "NIP",
      render: (row) => <span className="text-gray-600">{row.nip || "-"}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
            row.isActive
              ? "bg-emerald-100 text-emerald-800"
              : "bg-gray-200 text-gray-700"
          }`}
        >
          {row.isActive ? "Aktif" : "Nonaktif"}
        </span>
      ),
    },
    {
      key: "aksi",
      header: "Aksi",
      className: "text-right",
      render: (row) => {
        const isSelf = row.id === currentUserId;
        return (
          <div className="inline-flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => {
                setResetTarget(row);
                setNewPassword("");
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
              title="Reset Kata Sandi"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Reset Sandi
            </button>
            <button
              type="button"
              disabled={isSelf}
              onClick={() => handleToggleActive(row)}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
              title={row.isActive ? "Nonaktifkan" : "Aktifkan"}
            >
              {row.isActive ? (
                <>
                  <UserX className="h-3.5 w-3.5 text-amber-600" />
                  Nonaktifkan
                </>
              ) : (
                <>
                  <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Aktifkan
                </>
              )}
            </button>
            <button
              type="button"
              disabled={isSelf}
              onClick={() => setDeleteTarget(row)}
              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-40"
              title="Hapus Akun"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Hapus
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            Manajemen Akun Pegawai
          </h2>
          <p className="text-sm text-gray-600">
            Seluruh pegawai aktif memiliki hak akses yang sama ke seluruh modul
            SADEKA.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" />
          Tambah Akun Pegawai
        </button>
      </div>

      {feedback && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, username, email, atau NIP..."
            className="w-full rounded-lg border border-gray-300 bg-white pl-9 pr-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as "" | "true" | "false")
          }
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-blue-600 focus:outline-none"
        >
          <option value="">Semua Status</option>
          <option value="true">Aktif</option>
          <option value="false">Nonaktif</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        rows={users}
        rowKey={(row) => row.id}
        loading={loading}
        total={users.length}
        emptyMessage="Belum ada akun pegawai yang sesuai filter."
      />

      {/* Create Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white shadow-xl border border-gray-200 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h3 className="text-base font-semibold text-gray-900">
                Tambah Akun Pegawai
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-3.5">
              <div>
                <RequiredLabel htmlFor="namaLengkap">Nama Lengkap</RequiredLabel>
                <input
                  id="namaLengkap"
                  required
                  value={createForm.namaLengkap}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, namaLengkap: e.target.value })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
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
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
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
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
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
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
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
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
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
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                >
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
          <div className="w-full max-w-sm rounded-xl bg-white shadow-xl border border-gray-200 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h3 className="text-base font-semibold text-gray-900">
                Reset Kata Sandi
              </h3>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleResetPassword} className="p-5 space-y-4">
              <p className="text-sm text-gray-600">
                Masukkan kata sandi baru untuk akun{" "}
                <strong className="text-gray-900">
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
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Simpan Kata Sandi"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Hapus Akun Pegawai"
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
