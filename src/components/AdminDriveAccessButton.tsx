"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { HardDrive, RefreshCw, ShieldOff } from "lucide-react";

export function AdminDriveAccessButton({
  enrollmentId,
  hasDriveFolder,
  hasActivePermission,
}: {
  enrollmentId: string;
  hasDriveFolder: boolean;
  hasActivePermission: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  if (!hasDriveFolder) {
    return (
      <span style={{ fontSize: "0.75rem", color: "var(--ink-muted)" }}>
        Folder Drive belum diatur
      </span>
    );
  }

  async function handleSync() {
    setLoading(true);
    setErr("");
    try {
      const res = await fetch(`/api/admin/enrollments/${enrollmentId}/drive`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) setErr(data.error || "Gagal sync Drive.");
      else router.refresh();
    } catch {
      setErr("Koneksi terganggu.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRevoke() {
    setLoading(true);
    setErr("");
    try {
      const res = await fetch(`/api/admin/enrollments/${enrollmentId}/drive`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) setErr(data.error || "Gagal cabut Drive.");
      else router.refresh();
    } catch {
      setErr("Koneksi terganggu.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <div style={{ display: "inline-flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
        {hasActivePermission ? (
          <>
            <span className="badge badge-emerald">
              <HardDrive size={12} strokeWidth={1.5} /> Drive aktif
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ height: 28, padding: "0 8px", fontSize: "0.75rem", color: "var(--danger)" }}
              disabled={loading}
              onClick={handleRevoke}
            >
              <ShieldOff size={13} strokeWidth={1.5} />
              <span>{loading ? "..." : "Cabut"}</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ height: 30, padding: "0 10px", fontSize: "0.76rem" }}
            disabled={loading}
            onClick={handleSync}
          >
            <RefreshCw size={13} strokeWidth={1.5} />
            <span>{loading ? "Sync..." : "Sync Drive"}</span>
          </button>
        )}
      </div>
      {err && <span style={{ fontSize: "0.72rem", color: "var(--danger)" }}>{err}</span>}
    </div>
  );
}
