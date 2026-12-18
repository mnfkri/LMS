"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Upload } from "lucide-react";
import { DOC_LABELS, MAX_TOTAL_BYTES, REQUIRED_DOCS, type DocKind } from "@/lib/verification";

export type VerificationView = {
  activeType: "MAHASISWA" | "DOSEN" | null;
  activeUntil: string | null; // ISO
  canRenewNow: boolean;
  latest: { status: "PENDING" | "APPROVED" | "REJECTED"; type: string; rejectReason: string | null; submittedAt: string } | null;
  rejectionsLeft: number;
  storageReady: boolean;
};

const TYPE_LABEL = { MAHASISWA: "Mahasiswa", DOSEN: "Dosen" } as const;

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

export function VerificationPanel({ view }: { view: VerificationView }) {
  const router = useRouter();
  const [type, setType] = useState<"MAHASISWA" | "DOSEN">("MAHASISWA");
  const [nidn, setNidn] = useState("");
  const [consent, setConsent] = useState(false);
  const [files, setFiles] = useState<Partial<Record<DocKind, File>>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const pending = view.latest?.status === "PENDING";
  const canSubmit = !pending && view.rejectionsLeft > 0 && (!view.activeType || view.canRenewNow);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const total = REQUIRED_DOCS[type].reduce((n, k) => n + (files[k]?.size || 0), 0);
      if (total > MAX_TOTAL_BYTES) {
        setError("Total ukuran berkas melebihi 4 MB. Kompres atau kecilkan berkas.");
        setBusy(false);
        return;
      }
      const fd = new FormData();
      fd.set("type", type);
      fd.set("consent", consent ? "true" : "false");
      if (type === "DOSEN") fd.set("nidn", nidn);
      for (const k of REQUIRED_DOCS[type]) {
        const f = files[k];
        if (f) fd.set(k, f);
      }
      const res = await fetch("/api/verification", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setError(data.error || "Gagal mengajukan verifikasi.");
      else {
        setSuccess("Dokumen terkirim. Admin akan meninjau pengajuan Anda.");
        setFiles({});
        router.refresh();
      }
    } catch {
      setError("Koneksi terganggu. Silakan coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="surface-card" style={{ marginBottom: 24 }} aria-labelledby="verif-title">
      <h2 id="verif-title" style={{ fontSize: "1.1rem", display: "flex", alignItems: "center", gap: 8 }}>
        <ShieldCheck size={18} strokeWidth={1.5} /> Verifikasi Mahasiswa / Dosen
      </h2>

      {view.activeType && view.activeUntil && (
        <div className="alert-success" style={{ marginTop: 12 }}>
          Terverifikasi sebagai <strong>{TYPE_LABEL[view.activeType]}</strong> sampai {fmt(view.activeUntil)}.
          {view.canRenewNow && " Anda sudah dapat memperpanjang."}
        </div>
      )}
      {!view.activeType && !pending && (
        <p style={{ fontSize: "0.88rem", color: "var(--ink-secondary)", marginTop: 8 }}>
          Unggah dokumen untuk membuka harga Mahasiswa atau Dosen. Sebelum terverifikasi, harga Umum berlaku.
        </p>
      )}
      {pending && (
        <div className="alert-success" style={{ marginTop: 12 }}>
          Pengajuan {TYPE_LABEL[view.latest!.type as "MAHASISWA" | "DOSEN"]} sedang ditinjau Admin (dikirim {fmt(view.latest!.submittedAt)}).
        </div>
      )}
      {view.latest?.status === "REJECTED" && !pending && (
        <div className="alert-error" role="alert" style={{ marginTop: 12 }}>
          Pengajuan terakhir ditolak: {view.latest.rejectReason || "-"}.{" "}
          {view.rejectionsLeft > 0
            ? `Anda dapat mengajukan ulang (${view.rejectionsLeft} kesempatan tersisa).`
            : "Kesempatan pengajuan habis. Silakan hubungi Admin."}
        </div>
      )}
      {!view.storageReady && canSubmit && (
        <div className="alert-error" style={{ marginTop: 12 }}>
          Penyimpanan dokumen belum aktif. Hubungi Admin.
        </div>
      )}

      {canSubmit && view.storageReady && (
        <form onSubmit={submit} style={{ marginTop: 16, display: "grid", gap: 14 }}>
          <div className="form-group">
            <label htmlFor="v-type" className="form-label">Jenis akun</label>
            <select id="v-type" className="select" value={type} onChange={(e) => setType(e.target.value as "MAHASISWA" | "DOSEN")}>
              <option value="MAHASISWA">Mahasiswa</option>
              <option value="DOSEN">Dosen</option>
            </select>
          </div>

          {type === "DOSEN" && (
            <div className="form-group">
              <label htmlFor="v-nidn" className="form-label">NIDN / NIDK</label>
              <input id="v-nidn" className="input" inputMode="numeric" value={nidn} onChange={(e) => setNidn(e.target.value)} required />
            </div>
          )}

          {REQUIRED_DOCS[type].map((k) => (
            <div className="form-group" key={k}>
              <label htmlFor={`v-${k}`} className="form-label">{DOC_LABELS[k]} (PDF/JPG/PNG)</label>
              <input
                id={`v-${k}`}
                type="file"
                accept="application/pdf,image/jpeg,image/png"
                required
                onChange={(e) => setFiles((p) => ({ ...p, [k]: e.target.files?.[0] }))}
              />
            </div>
          ))}
          {type === "MAHASISWA" && (
            <p style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
              Total ukuran semua berkas maksimal 4 MB. Mahasiswa: transkrip nilai <em>atau</em> KTM aktif, ditambah KRS semester berjalan.
            </p>
          )}

          <label style={{ display: "flex", gap: 8, fontSize: "0.82rem", alignItems: "flex-start" }}>
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required style={{ marginTop: 3 }} />
            <span>
              Saya setuju dokumen ini diproses Admin Absolfin Academy hanya untuk verifikasi status. Dokumen disimpan privat,
              hanya dapat dilihat Admin, dan dihapus 30 hari setelah keputusan. Status verifikasi berlaku 12 bulan.
            </span>
          </label>

          {error && <div className="alert-error" role="alert">{error}</div>}
          {success && <div className="alert-success">{success}</div>}
          <button className="btn btn-primary" disabled={busy} type="submit" style={{ justifySelf: "start" }}>
            <Upload size={16} strokeWidth={1.5} /> <span>{busy ? "Mengunggah…" : "Kirim untuk verifikasi"}</span>
          </button>
        </form>
      )}
      {(!canSubmit || !view.storageReady) && success && <div className="alert-success" style={{ marginTop: 12 }}>{success}</div>}
    </section>
  );
}
