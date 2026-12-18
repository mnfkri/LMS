"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LIMITS, type SiteContent } from "@/lib/site-content";

const lines = (v: string) => v.split("\n").map((x) => x.trim()).filter(Boolean);

export function SiteContentEditor({ initial }: { initial: SiteContent }) {
  const router = useRouter();
  const [c, setC] = useState<SiteContent>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  function upd<K extends keyof SiteContent>(key: K, i: number, patch: Partial<SiteContent[K][number]>) {
    setC((p) => ({ ...p, [key]: p[key].map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
  }
  function del<K extends keyof SiteContent>(key: K, i: number) {
    setC((p) => ({ ...p, [key]: p[key].filter((_, j) => j !== i) }));
  }
  function add<K extends keyof SiteContent>(key: K, item: SiteContent[K][number]) {
    setC((p) => ({ ...p, [key]: [...p[key], item] }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setOk("");
    try {
      const res = await fetch("/api/admin/site-content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(c),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setError(data.error || "Gagal menyimpan.");
      else {
        setC(data.content);
        setOk("Tersimpan. Beranda diperbarui.");
        router.refresh();
      }
    } catch {
      setError("Koneksi terganggu.");
    } finally {
      setBusy(false);
    }
  }

  const box = { border: "1px solid var(--border)", borderRadius: 8, padding: 12, marginBottom: 10, display: "grid", gap: 8 } as const;
  const rm = (onClick: () => void) => (
    <button type="button" className="btn btn-secondary btn-sm" style={{ justifySelf: "start" }} onClick={onClick}>Hapus</button>
  );

  return (
    <form onSubmit={save} style={{ display: "grid", gap: 24, maxWidth: 820 }}>
      <p style={{ fontSize: "0.85rem", color: "var(--ink-secondary)" }}>
        Konten ini tampil di beranda. Testimoni dan nama klien hanya berupa teks (tanpa logo). Pastikan Anda berhak menampilkan setiap testimoni dan nama klien.
      </p>

      <section className="surface-card">
        <h3>Testimoni ({c.testimonials.length}/{LIMITS.testimonials})</h3>
        {c.testimonials.map((t, i) => (
          <div key={i} style={box}>
            <input className="input" aria-label="Nama" placeholder="Nama" value={t.name} onChange={(e) => upd("testimonials", i, { name: e.target.value })} />
            <input className="input" aria-label="Jabatan" placeholder="Jabatan" value={t.role} onChange={(e) => upd("testimonials", i, { role: e.target.value })} />
            <input className="input" aria-label="Instansi" placeholder="Instansi" value={t.company} onChange={(e) => upd("testimonials", i, { company: e.target.value })} />
            <input className="input" aria-label="Program" placeholder="Program" value={t.program} onChange={(e) => upd("testimonials", i, { program: e.target.value })} />
            <textarea className="input" rows={3} aria-label="Isi testimoni" placeholder="Isi testimoni" value={t.content} maxLength={600} onChange={(e) => upd("testimonials", i, { content: e.target.value })} />
            {rm(() => del("testimonials", i))}
          </div>
        ))}
        <button type="button" className="btn btn-secondary btn-sm" disabled={c.testimonials.length >= LIMITS.testimonials} onClick={() => add("testimonials", { name: "", role: "", company: "", program: "", rating: 5, content: "" })}>Tambah testimoni</button>
      </section>

      <section className="surface-card">
        <h3>FAQ ({c.faqs.length}/{LIMITS.faqs})</h3>
        {c.faqs.map((f, i) => (
          <div key={i} style={box}>
            <input className="input" aria-label="Pertanyaan" placeholder="Pertanyaan" value={f.q} onChange={(e) => upd("faqs", i, { q: e.target.value })} />
            <textarea className="input" rows={3} aria-label="Jawaban" placeholder="Jawaban" value={f.a} maxLength={1200} onChange={(e) => upd("faqs", i, { a: e.target.value })} />
            {rm(() => del("faqs", i))}
          </div>
        ))}
        <button type="button" className="btn btn-secondary btn-sm" disabled={c.faqs.length >= LIMITS.faqs} onClick={() => add("faqs", { q: "", a: "" })}>Tambah FAQ</button>
      </section>

      <section className="surface-card">
        <h3>Klien korporasi ({c.clients.length}/{LIMITS.clients})</h3>
        {c.clients.map((cl, i) => (
          <div key={i} style={{ display: "flex", gap: 8, marginBottom: 8 }}>
            <input className="input" aria-label="Nama klien" placeholder="Nama" value={cl.name} onChange={(e) => upd("clients", i, { name: e.target.value })} />
            <input className="input" aria-label="Kategori klien" placeholder="Kategori" value={cl.category} onChange={(e) => upd("clients", i, { category: e.target.value })} />
            {rm(() => del("clients", i))}
          </div>
        ))}
        <button type="button" className="btn btn-secondary btn-sm" disabled={c.clients.length >= LIMITS.clients} onClick={() => add("clients", { name: "", category: "" })}>Tambah klien</button>
      </section>

      <section className="surface-card">
        <h3>Jalur karier ({c.careerPaths.length}/{LIMITS.careerPaths})</h3>
        <p style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>Daftar diisi satu butir per baris (maks. {LIMITS.listItems}). Slug kelas opsional: tautan hanya muncul jika kelas itu terbit.</p>
        {c.careerPaths.map((p, i) => (
          <div key={i} style={box}>
            <input className="input" aria-label="Judul" placeholder="Judul" value={p.title} onChange={(e) => upd("careerPaths", i, { title: e.target.value })} />
            <input className="input" aria-label="Peran" placeholder="Peran" value={p.roleTitle} onChange={(e) => upd("careerPaths", i, { roleTitle: e.target.value })} />
            <textarea className="input" rows={2} aria-label="Ringkasan" placeholder="Ringkasan" value={p.scopeSummary} onChange={(e) => upd("careerPaths", i, { scopeSummary: e.target.value })} />
            <input className="input" aria-label="Lisensi/sertifikat" placeholder="Lisensi / sertifikat" value={p.mandatoryLicense} onChange={(e) => upd("careerPaths", i, { mandatoryLicense: e.target.value })} />
            <input className="input" aria-label="Slug kelas" placeholder="Slug kelas (opsional)" value={p.courseSlug} onChange={(e) => upd("careerPaths", i, { courseSlug: e.target.value })} />
            <textarea className="input" rows={4} aria-label="Peluang karier" placeholder="Peluang karier (satu per baris)" defaultValue={p.careerPotentials.join("\n")} onBlur={(e) => upd("careerPaths", i, { careerPotentials: lines(e.target.value) })} />
            <textarea className="input" rows={4} aria-label="Industri tujuan" placeholder="Industri tujuan (satu per baris)" defaultValue={p.targetIndustries.join("\n")} onBlur={(e) => upd("careerPaths", i, { targetIndustries: lines(e.target.value) })} />
            <textarea className="input" rows={5} aria-label="Langkah" placeholder="Langkah (satu per baris)" defaultValue={p.steps.join("\n")} onBlur={(e) => upd("careerPaths", i, { steps: lines(e.target.value) })} />
            {rm(() => del("careerPaths", i))}
          </div>
        ))}
        <button type="button" className="btn btn-secondary btn-sm" disabled={c.careerPaths.length >= LIMITS.careerPaths} onClick={() => add("careerPaths", { id: `path-${c.careerPaths.length + 1}`, title: "", roleTitle: "", scopeSummary: "", careerPotentials: [], targetIndustries: [], mandatoryLicense: "", courseSlug: "", steps: [] })}>Tambah jalur</button>
      </section>

      {error && <div className="alert-error" role="alert">{error}</div>}
      {ok && <div className="alert-success">{ok}</div>}
      <button className="btn btn-primary" disabled={busy} type="submit" style={{ justifySelf: "start" }}>{busy ? "Menyimpan…" : "Simpan semua"}</button>
    </form>
  );
}
