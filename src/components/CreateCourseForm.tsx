"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PlusCircle } from "lucide-react";

export function CreateCourseForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [description, setDescription] = useState("");
  const [audience, setAudience] = useState("UMUM");
  const [level, setLevel] = useState("PEMULA");
  const [category, setCategory] = useState("Pasar Modal");
  const [durationHours, setDurationHours] = useState(4);
  const [thumbnail, setThumbnail] = useState("/images/course-pasar-modal.jpg");
  const [moduleTitle, setModuleTitle] = useState("Modul 1: Pengantar & Konsep Inti");
  const [lessonTitle, setLessonTitle] = useState("Memahami Kerangka Dasar Materi");
  const [lessonContent, setLessonContent] = useState(
    "### Ringkasan Materi\nTuliskan pembahasan utama, contoh emiten BEI, dan poin penting yang perlu dipahami peserta."
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const res = await fetch("/api/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          subtitle,
          description,
          audience,
          level,
          category,
          durationHours: Number(durationHours),
          thumbnail,
          moduleTitle,
          lessonTitle,
          lessonContent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal membuat kursus.");
      } else {
        setSuccess(`Kursus "${data.course.title}" berhasil diterbitkan ke katalog.`);
        setTitle("");
        setSubtitle("");
        setDescription("");
        router.refresh();
      }
    } catch {
      setError("Koneksi terganggu. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="surface-card" style={{ marginBottom: 28 }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <div>
          <h2 style={{ fontSize: "1.15rem", marginBottom: 2 }}>Studio Pembuatan Kursus</h2>
          <p style={{ fontSize: "0.86rem", color: "var(--ink-secondary)" }}>
            Tambahkan program pelatihan pasar modal baru lengkap dengan modul pembuka dan ujian akhir.
          </p>
        </div>
        <button
          type="button"
          id="btn-toggle-create-course"
          className="btn btn-primary btn-sm"
          onClick={() => setOpen((v) => !v)}
        >
          <PlusCircle size={16} />
          <span>{open ? "Tutup Form" : "Buat Kursus Baru"}</span>
        </button>
      </div>

      {open && (
        <form onSubmit={handleSubmit} style={{ marginTop: 22, paddingTop: 20, borderTop: "1px solid var(--border-subtle)" }}>
          {error && <div className="alert-error">{error}</div>}
          {success && <div className="alert-success">{success}</div>}

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: 14,
            }}
          >
            <div className="form-group">
              <label htmlFor="c-title" className="form-label">Judul Kursus</label>
              <input
                id="c-title"
                className="input"
                required
                placeholder="Contoh: Analisis Teknikal & Price Action Saham"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="c-category" className="form-label">Kategori</label>
              <input
                id="c-category"
                className="input"
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="c-audience" className="form-label">Segmen Target</label>
              <select
                id="c-audience"
                className="select"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
              >
                <option value="UMUM">Umum</option>
                <option value="MAHASISWA">Mahasiswa</option>
                <option value="KORPORAT">Korporat</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="c-level" className="form-label">Tingkat Kesulitan</label>
              <select
                id="c-level"
                className="select"
                value={level}
                onChange={(e) => setLevel(e.target.value)}
              >
                <option value="PEMULA">Pemula</option>
                <option value="MENENGAH">Menengah</option>
                <option value="LANJUTAN">Lanjutan</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="c-duration" className="form-label">Durasi (Jam)</label>
              <input
                id="c-duration"
                type="number"
                min={1}
                max={40}
                className="input"
                value={durationHours}
                onChange={(e) => setDurationHours(Number(e.target.value))}
              />
            </div>

            <div className="form-group">
              <label htmlFor="c-thumb" className="form-label">Sampul Visual</label>
              <select
                id="c-thumb"
                className="select"
                value={thumbnail}
                onChange={(e) => setThumbnail(e.target.value)}
              >
                <option value="/images/course-pasar-modal.jpg">Seminar Pasar Modal</option>
                <option value="/images/course-fundamental.jpg">Laporan Keuangan &amp; Valuasi</option>
                <option value="/images/course-portofolio.jpg">Eksekutif &amp; Korporat</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="c-subtitle" className="form-label">Ringkasan Singkat</label>
            <input
              id="c-subtitle"
              className="input"
              required
              placeholder="1 kalimat ringkasan manfaat kursus untuk kartu katalog"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="c-desc" className="form-label">Deskripsi Lengkap</label>
            <textarea
              id="c-desc"
              className="textarea"
              rows={3}
              required
              placeholder="Jelaskan cakupan kurikulum dan capaian pembelajaran peserta..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: 14,
            }}
          >
            <div className="form-group">
              <label htmlFor="c-mod" className="form-label">Judul Modul Awal</label>
              <input
                id="c-mod"
                className="input"
                required
                value={moduleTitle}
                onChange={(e) => setModuleTitle(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="c-les" className="form-label">Judul Materi Awal</label>
              <input
                id="c-les"
                className="input"
                required
                value={lessonTitle}
                onChange={(e) => setLessonTitle(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="c-content" className="form-label">Isi Materi Awal</label>
            <textarea
              id="c-content"
              className="textarea"
              rows={4}
              required
              value={lessonContent}
              onChange={(e) => setLessonContent(e.target.value)}
            />
          </div>

          <button
            type="submit"
            id="btn-submit-new-course"
            className="btn btn-emerald"
            disabled={loading}
          >
            <span>{loading ? "Menerbitkan..." : "Terbitkan Kursus ke Katalog"}</span>
          </button>
        </form>
      )}
    </div>
  );
}
