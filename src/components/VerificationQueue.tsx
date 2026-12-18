"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DOC_LABELS, type DocKind } from "@/lib/verification";

export type QueueItem = {
  id: string;
  userName: string;
  userEmail: string;
  organization: string | null;
  type: string;
  nidn: string | null;
  submittedAt: string;
  files: { id: string; kind: string }[];
};

export function VerificationQueue({ items }: { items: QueueItem[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [error, setError] = useState("");

  async function decide(id: string, decision: "APPROVE" | "REJECT") {
    if (decision === "REJECT" && (reasons[id] || "").trim().length < 5) {
      setError("Tulis alasan penolakan (min. 5 karakter) pada kolom alasan.");
      return;
    }
    setBusyId(id);
    setError("");
    try {
      const res = await fetch(`/api/admin/verifications/${id}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, reason: reasons[id] || "" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setError(data.error || "Gagal menyimpan keputusan.");
      else router.refresh();
    } catch {
      setError("Koneksi terganggu.");
    } finally {
      setBusyId(null);
    }
  }

  if (items.length === 0) {
    return <div className="surface-card">Tidak ada pengajuan verifikasi yang menunggu.</div>;
  }

  return (
    <div style={{ display: "grid", gap: 14 }}>
      {error && <div className="alert-error" role="alert">{error}</div>}
      {items.map((it) => (
        <div key={it.id} className="surface-card">
          <div style={{ fontWeight: 600 }}>
            {it.userName} <span className="badge badge-neutral">{it.type === "DOSEN" ? "Dosen" : "Mahasiswa"}</span>
          </div>
          <div style={{ fontSize: "0.82rem", color: "var(--ink-secondary)" }}>
            {it.userEmail}
            {it.organization ? ` · ${it.organization}` : ""} · dikirim {new Date(it.submittedAt).toLocaleDateString("id-ID")}
          </div>
          {it.nidn && (
            <div style={{ fontSize: "0.82rem", marginTop: 4 }}>
              NIDN/NIDK: <strong>{it.nidn}</strong> (cek di PDDikti)
            </div>
          )}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", margin: "10px 0" }}>
            {it.files.map((f) => (
              <a
                key={f.id}
                className="btn btn-secondary btn-sm"
                href={`/api/admin/verifications/${it.id}/files/${f.id}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                {DOC_LABELS[f.kind as DocKind] || f.kind}
              </a>
            ))}
          </div>
          <input
            className="input"
            placeholder="Alasan (wajib jika ditolak)"
            value={reasons[it.id] || ""}
            onChange={(e) => setReasons((p) => ({ ...p, [it.id]: e.target.value }))}
            aria-label={`Alasan penolakan untuk ${it.userName}`}
            maxLength={500}
          />
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <button className="btn btn-primary btn-sm" disabled={busyId === it.id} onClick={() => decide(it.id, "APPROVE")}>
              Setujui (12 bulan)
            </button>
            <button className="btn btn-secondary btn-sm" style={{ color: "#991b1b" }} disabled={busyId === it.id} onClick={() => decide(it.id, "REJECT")}>
              Tolak
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
