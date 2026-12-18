"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { AUDIENCE_LABELS, formatDateID } from "@/lib/format";

const PROTECTED_SUPER_ADMINS = new Set([
  "absolfin88@gmail.com",
  "marketingabsolfin@gmail.com",
]);

export type ManagedUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  segment: string;
  organization: string | null;
  verifiedType: string | null;
  verifiedUntil: string | null;
  createdAt: string;
};

export function UserRoleManager({
  users,
  currentAdminId,
}: {
  users: ManagedUser[];
  currentAdminId: string;
}) {
  const router = useRouter();
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleRoleChange(userId: string, role: string) {
    setUpdatingId(userId);
    setError("");
    setSuccess("");
    try {
      const res = await fetch(`/api/admin/users/${userId}/role`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mengubah peran.");
      } else {
        setSuccess(`Peran ${data.user.name} diperbarui menjadi ${data.user.role}.`);
        router.refresh();
      }
    } catch {
      setError("Koneksi terganggu.");
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleVerification(target: ManagedUser, type: string) {
    setUpdatingId(target.id);
    setError("");
    setSuccess("");
    try {
      const res = await fetch(`/api/admin/users/${target.id}/verification`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Gagal mengubah verifikasi.");
      } else {
        setSuccess(`Verifikasi ${target.name} diperbarui.`);
        router.refresh();
      }
    } catch {
      setError("Koneksi terganggu.");
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleDeleteUser(target: ManagedUser) {
    if (
      !window.confirm(
        `Hapus akun "${target.name}" (${target.email}) beserta data pendaftaran/progresnya? Tindakan ini tidak dapat dibatalkan.`
      )
    ) {
      return;
    }
    setUpdatingId(target.id);
    setError("");
    setSuccess("");
    try {
      const res = await fetch(`/api/admin/users/${target.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Gagal menghapus pengguna.");
      } else {
        setSuccess(`Akun ${target.name} (${target.email}) berhasil dihapus.`);
        router.refresh();
      }
    } catch {
      setError("Koneksi terganggu.");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="surface-card" style={{ padding: 0, overflow: "hidden" }}>
      {(error || success) && (
        <div style={{ padding: "16px 20px 0" }}>
          {error && <div className="alert-error" role="alert" style={{ marginBottom: 0 }}>{error}</div>}
          {success && <div className="alert-success" style={{ marginBottom: 0 }}>{success}</div>}
        </div>
      )}
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Nama &amp; email</th>
              <th>Segmen &amp; instansi</th>
              <th>Verifikasi harga</th>
              <th>Bergabung</th>
              <th>Peran akses</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const isSelf = u.id === currentAdminId;
              const isProtected = PROTECTED_SUPER_ADMINS.has(u.email.toLowerCase());
              return (
                <tr key={u.id}>
                  <td>
                    <div style={{ fontWeight: 500 }}>{u.name}</div>
                    <div style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}>{u.email}</div>
                  </td>
                  <td>
                    <span className="badge badge-neutral">
                      {AUDIENCE_LABELS[u.segment] || u.segment}
                    </span>
                    <div style={{ fontSize: "0.76rem", color: "var(--ink-muted)", marginTop: 2 }}>
                      {u.organization || "-"}
                    </div>
                  </td>
                  <td>
                    <select
                      className="select"
                      style={{ height: 34, width: "auto", minWidth: 130, fontSize: "0.82rem" }}
                      value={u.verifiedType && u.verifiedUntil && new Date(u.verifiedUntil) > new Date() ? u.verifiedType : "NONE"}
                      disabled={updatingId === u.id}
                      onChange={(e) => handleVerification(u, e.target.value)}
                      aria-label={`Verifikasi harga ${u.name}`}
                    >
                      <option value="NONE">Belum / Umum</option>
                      <option value="MAHASISWA">Mahasiswa (12 bln)</option>
                      <option value="DOSEN">Dosen (12 bln)</option>
                    </select>
                    {u.verifiedUntil && (
                      <div style={{ fontSize: "0.72rem", color: "var(--ink-muted)", marginTop: 2 }}>
                        s.d. {formatDateID(u.verifiedUntil)}
                      </div>
                    )}
                  </td>
                  <td style={{ fontSize: "0.82rem", color: "var(--ink-secondary)" }}>
                    {formatDateID(u.createdAt)}
                  </td>
                  <td>
                    <select
                      className="select"
                      style={{ height: 34, width: "auto", minWidth: 140, fontSize: "0.82rem" }}
                      value={u.role}
                      disabled={isSelf || isProtected || updatingId === u.id}
                      onChange={(e) => handleRoleChange(u.id, e.target.value)}
                      aria-label={`Ubah peran ${u.name}`}
                    >
                      <option value="STUDENT">Peserta (STUDENT)</option>
                      <option value="INSTRUCTOR">Pengajar (INSTRUCTOR)</option>
                      <option value="ADMIN">Admin (ADMIN)</option>
                    </select>
                  </td>
                  <td>
                    {isSelf || isProtected ? (
                      <span className="badge badge-neutral" style={{ fontSize: "0.72rem" }}>
                        Dilindungi
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={updatingId === u.id}
                        onClick={() => handleDeleteUser(u)}
                        title={`Hapus pengguna ${u.email}`}
                        style={{ color: "#991b1b" }}
                      >
                        <Trash2 size={14} strokeWidth={1.5} />
                        <span>Hapus</span>
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
