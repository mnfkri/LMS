"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { SiteStats } from "@/lib/site-stats";

export function SiteStatsEditor({
  initial,
  alumniTotal,
  updatedBy,
}: {
  initial: SiteStats;
  alumniTotal: number;
  updatedBy: string | null;
}) {
  const router = useRouter();
  const [s, setS] = useState<SiteStats>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setOk("");
    try {
      const res = await fetch("/api/admin/site-stats", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(s),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setError(data.error || "Gagal menyimpan.");
      else {
        setOk("Tersimpan. Beranda diperbarui.");
        router.refresh();
      }
    } catch {
      setError("Koneksi terganggu.");
    } finally {
      setBusy(false);
    }
  }

  const field = (label: string, id: string, el: React.ReactNode) => (
    <div className="form-group">
      <label htmlFor={id} className="form-label">{label}</label>
      {el}
    </div>
  );

  return (
    <form onSubmit={save} className="surface-card" style={{ display: "grid", gap: 12, maxWidth: 720 }}>
      <p style={{ fontSize: "0.85rem", color: "var(--ink-secondary)" }}>
        Angka ini tampil di beranda. Alumni saat ini: <strong>{alumniTotal.toLocaleString("id-ID")}</strong> (awal + sertifikat LMS sejak tanggal acuan).
        {updatedBy ? ` Terakhir diubah oleh ${updatedBy}.` : ""}
      </p>
      {field("Nama badan hukum", "ss-legal", <input id="ss-legal" className="input" value={s.legalName} onChange={(e) => setS({ ...s, legalName: e.target.value })} />)}
      {field("Tingkat kelulusan (%)", "ss-pass", <input id="ss-pass" className="input" type="number" step="0.1" min={0} max={100} value={s.passRate} onChange={(e) => setS({ ...s, passRate: Number(e.target.value) })} />)}
      {field("Keterangan kelulusan", "ss-label", <input id="ss-label" className="input" value={s.passRateLabel} onChange={(e) => setS({ ...s, passRateLabel: e.target.value })} />)}
      {field("Pembanding industri", "ss-note", <input id="ss-note" className="input" value={s.passRateNote} onChange={(e) => setS({ ...s, passRateNote: e.target.value })} />)}
      <fieldset style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 12 }}>
        <legend style={{ fontSize: "0.82rem" }}>Kelulusan per program (%)</legend>
        {s.programRates.map((r, i) => (
          <div key={i} style={{ display: "flex", gap: 8, marginBottom: 8 }}>
            <input className="input" aria-label="Kode program" value={r.code} onChange={(e) => setS({ ...s, programRates: s.programRates.map((x, j) => (j === i ? { ...x, code: e.target.value, name: e.target.value } : x)) })} />
            <input className="input" aria-label={`Persen ${r.code}`} type="number" step="0.1" min={0} max={100} value={r.rate} onChange={(e) => setS({ ...s, programRates: s.programRates.map((x, j) => (j === i ? { ...x, rate: Number(e.target.value) } : x)) })} />
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setS({ ...s, programRates: s.programRates.filter((_, j) => j !== i) })}>Hapus</button>
          </div>
        ))}
        <button type="button" className="btn btn-secondary btn-sm" disabled={s.programRates.length >= 8} onClick={() => setS({ ...s, programRates: [...s.programRates, { code: "", name: "", rate: 0 }] })}>Tambah program</button>
      </fieldset>
      {field("Alumni awal (sebelum LMS)", "ss-base", <input id="ss-base" className="input" type="number" min={0} step={1} value={s.alumniBaseline} onChange={(e) => setS({ ...s, alumniBaseline: Number(e.target.value) })} />)}
      {field("Tanggal acuan (sertifikat LMS dihitung sejak)", "ss-since", <input id="ss-since" className="input" type="date" value={s.alumniSince} onChange={(e) => setS({ ...s, alumniSince: e.target.value })} />)}
      {field("Pengalaman pengajar (teks, mis. 10+)", "ss-years", <input id="ss-years" className="input" value={s.yearsExperience} onChange={(e) => setS({ ...s, yearsExperience: e.target.value })} />)}
      {field("Mitra korporasi (teks, mis. 25+)", "ss-partner", <input id="ss-partner" className="input" value={s.partnerCount} onChange={(e) => setS({ ...s, partnerCount: e.target.value })} />)}
      {error && <div className="alert-error" role="alert">{error}</div>}
      {ok && <div className="alert-success">{ok}</div>}
      <button className="btn btn-primary" disabled={busy} type="submit" style={{ justifySelf: "start" }}>{busy ? "Menyimpan…" : "Simpan"}</button>
    </form>
  );
}
