"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AUDIENCE_LABELS, formatDateID } from "@/lib/format";

export type ManagedUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  segment: string;
  organization: string | null;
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

  return (
    <div className="surface-card" style={{ padding: 0, overflow: "hidden" }}>
      {(error || success) && (
        <div style={{ padding: "16px 20px 0" }}>
          {error && <div className="alert-error" style={{ marginBottom: 0 }}>{error}</div>}
          {success && <div className="alert-success" style={{ marginBottom: 0 }}>{success}</div>}
        </div>
      )}
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Nama &amp; email</th>
              <th>Segmen &amp; instansi</th>
              <th>Bergabung</th>
              <th>Peran akses</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const isSelf = u.id === currentAdminId;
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
                  <td style={{ fontSize: "0.82rem", color: "var(--ink-secondary)" }}>
                    {formatDateID(u.createdAt)}
                  </td>
                  <td>
                    <select
                      className="select"
                      style={{ height: 34, width: "auto", minWidth: 140, fontSize: "0.82rem" }}
                      value={u.role}
                      disabled={isSelf || updatingId === u.id}
                      onChange={(e) => handleRoleChange(u.id, e.target.value)}
                      aria-label={`Ubah peran ${u.name}`}
                    >
                      <option value="STUDENT">Peserta (STUDENT)</option>
                      <option value="INSTRUCTOR">Pengajar (INSTRUCTOR)</option>
                      <option value="ADMIN">Admin (ADMIN)</option>
                    </select>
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
