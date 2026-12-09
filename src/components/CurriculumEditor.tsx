"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PlusCircle, Trash2, Save, ShieldCheck } from "lucide-react";

type EditorCourse = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  price: number;
  accessDays: number;
  driveFolderId: string | null;
  requireFinalQuiz: boolean;
  thumbnail: string;
  published: boolean;
  modules: Array<{
    id: string;
    order: number;
    title: string;
    description: string;
    lessons: Array<{
      id: string;
      order: number;
      title: string;
      type: string;
      durationMin: number;
      minWatchSec: number;
      isFreePreview: boolean;
      videoUrl: string | null;
      pptUrl: string | null;
    }>;
    moduleQuiz: {
      id: string;
      title: string;
      passingScore: number;
      questions: Array<{ id: string; order: number; prompt: string }>;
    } | null;
  }>;
  quiz: {
    id: string;
    title: string;
    passingScore: number;
    questions: Array<{ id: string; order: number; prompt: string }>;
  } | null;
};

export function CurriculumEditor({ course }: { course: EditorCourse }) {
  const router = useRouter();
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const [lockingDrive, setLockingDrive] = useState(false);

  // Course settings
  const [title, setTitle] = useState(course.title);
  const [price, setPrice] = useState(course.price);
  const [accessDays, setAccessDays] = useState(course.accessDays);
  const [driveFolderId, setDriveFolderId] = useState(course.driveFolderId || "");
  const [requireFinalQuiz, setRequireFinalQuiz] = useState(course.requireFinalQuiz);
  const [thumbnail, setThumbnail] = useState(course.thumbnail);

  // New module
  const [newModTitle, setNewModTitle] = useState("");
  const [newModDesc, setNewModDesc] = useState("");

  // New lesson
  const [lessonModId, setLessonModId] = useState(course.modules[0]?.id || "");
  const [lesTitle, setLesTitle] = useState("");
  const [lesType, setLesType] = useState("VIDEO");
  const [lesDuration, setLesDuration] = useState(15);
  const [lesMinWatch, setLesMinWatch] = useState(10);
  const [lesFreePreview, setLesFreePreview] = useState(false);
  const [lesVideo, setLesVideo] = useState("");
  const [lesPpt, setLesPpt] = useState("");
  const [lesExcel, setLesExcel] = useState("");
  const [lesExcelLabel, setLesExcelLabel] = useState("Template Excel / Kertas Kerja");
  const [lesContent, setLesContent] = useState("### Ringkasan Materi\nTuliskan poin utama materi ini.");

  // New question
  const [qTarget, setQTarget] = useState<string>(course.quiz ? `final:${course.quiz.id}` : "");
  const [qPrompt, setQPrompt] = useState("");
  const [qOptA, setQOptA] = useState("");
  const [qOptB, setQOptB] = useState("");
  const [qOptC, setQOptC] = useState("");
  const [qOptD, setQOptD] = useState("");
  const [qCorrect, setQCorrect] = useState(0);
  const [qExplanation, setQExplanation] = useState("");

  async function saveCourseSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      const res = await fetch(`/api/admin/courses/${course.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          price: Number(price),
          accessDays: Number(accessDays),
          driveFolderId,
          requireFinalQuiz,
          thumbnail,
        }),
      });
      if (!res.ok) setErrorMsg("Gagal memperbarui pengaturan program.");
      else {
        setStatusMsg("Pengaturan program berhasil disimpan.");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleLockDriveFiles() {
    setLockingDrive(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      const res = await fetch(`/api/admin/courses/${course.id}/lock-drive`, {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal mengunci file Google Drive.");
      } else {
        setStatusMsg(
          data.message || "Seluruh file di folder Drive berhasil dikunci anti-download/anti-copy."
        );
      }
    } finally {
      setLockingDrive(false);
    }
  }

  async function handleAddModule(e: React.FormEvent) {
    e.preventDefault();
    if (!newModTitle.trim()) return;
    setSaving(true);
    setErrorMsg("");
    try {
      const res = await fetch(`/api/admin/courses/${course.id}/modules`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newModTitle, description: newModDesc }),
      });
      if (res.ok) {
        setNewModTitle("");
        setNewModDesc("");
        setStatusMsg("Modul baru berhasil ditambahkan.");
        router.refresh();
      } else {
        setErrorMsg("Gagal menambahkan modul.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleAddLesson(e: React.FormEvent) {
    e.preventDefault();
    if (!lessonModId || !lesTitle.trim()) return;
    setSaving(true);
    setErrorMsg("");
    try {
      const res = await fetch(`/api/admin/modules/${lessonModId}/lessons`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: lesTitle,
          type: lesType,
          durationMin: Number(lesDuration),
          minWatchSec: Number(lesMinWatch),
          isFreePreview: lesFreePreview,
          videoUrl: lesVideo,
          pptUrl: lesPpt,
          excelUrl: lesExcel,
          excelLabel: lesExcelLabel,
          content: lesContent,
        }),
      });
      if (res.ok) {
        setLesTitle("");
        setLesVideo("");
        setLesPpt("");
        setLesExcel("");
        setStatusMsg("Materi baru berhasil ditambahkan.");
        router.refresh();
      } else {
        setErrorMsg("Gagal menambahkan materi.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteLesson(moduleId: string, lessonId: string) {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/modules/${moduleId}/lessons?lessonId=${lessonId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setStatusMsg("Materi dihapus.");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleAddQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!qTarget || !qPrompt.trim()) return;
    const [target, targetId] = qTarget.split(":");
    const options = [qOptA, qOptB, qOptC, qOptD].map((s) => s.trim()).filter(Boolean);
    if (options.length < 2) {
      setErrorMsg("Minimal isi 2 pilihan jawaban.");
      return;
    }
    setSaving(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/quiz-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target,
          targetId,
          prompt: qPrompt,
          options,
          correctIndex: Number(qCorrect),
          explanation: qExplanation,
        }),
      });
      if (res.ok) {
        setQPrompt("");
        setQOptA("");
        setQOptB("");
        setQOptC("");
        setQOptD("");
        setQExplanation("");
        setStatusMsg("Soal baru berhasil ditambahkan ke bank soal.");
        router.refresh();
      } else {
        setErrorMsg("Gagal menambahkan soal.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteQuestion(target: "module" | "final", questionId: string) {
    setSaving(true);
    setErrorMsg("");
    try {
      const res = await fetch(
        `/api/admin/quiz-questions?target=${target}&questionId=${questionId}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setStatusMsg("Soal berhasil dihapus.");
        router.refresh();
      } else {
        setErrorMsg("Gagal menghapus soal.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {statusMsg && <div className="alert-success">{statusMsg}</div>}
      {errorMsg && <div className="alert-error">{errorMsg}</div>}

      {/* 1. Course Settings & Real Photo URL */}
      <form onSubmit={saveCourseSettings} className="surface-card">
        <h2 style={{ fontSize: "1.1rem", fontWeight: 600, marginBottom: 16 }}>
          Pengaturan program, harga &amp; sampul foto asli
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
          <div className="form-group">
            <label className="form-label">Judul program</label>
            <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">Harga mulai (Rp)</label>
            <input type="number" min={0} className="input" value={price} onChange={(e) => setPrice(Number(e.target.value))} />
          </div>
          <div className="form-group">
            <label className="form-label">Masa akses (hari)</label>
            <input type="number" min={1} className="input" value={accessDays} onChange={(e) => setAccessDays(Number(e.target.value))} />
          </div>
          <div className="form-group">
            <label className="form-label">URL / Path foto sampul asli</label>
            <input
              className="input"
              placeholder="/images/course-pasar-modal.jpg atau https://..."
              value={thumbnail}
              onChange={(e) => setThumbnail(e.target.value)}
            />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">
            Google Drive Folder ID / Link (Auto-Access Materi Privat Video &amp; PPT)
          </label>
          <input
            id="input-drive-folder-id"
            className="input"
            placeholder="Tempel link folder https://drive.google.com/drive/folders/... atau Folder ID"
            value={driveFolderId}
            onChange={(e) => setDriveFolderId(e.target.value)}
          />
          <span style={{ fontSize: "0.76rem", color: "var(--ink-muted)", display: "block", marginTop: 4 }}>
            Peserta yang sudah lunas (PAID / Voucher 100%) otomatis diberi akses Viewer ke folder Drive ini agar embed Video/PPT privat tetap bisa diputar. Seluruh file di dalamnya juga otomatis dikunci anti-download, print, dan copy. Pastikan folder sudah di-share ke Service Account sebagai Editor.
          </span>
        </div>
        <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: "0.86rem", marginBottom: 16 }}>
          <input
            type="checkbox"
            checked={requireFinalQuiz}
            onChange={(e) => setRequireFinalQuiz(e.target.checked)}
          />
          <span>Wajibkan Ujian Akhir (jika dimatikan, E-Sertifikat langsung terbit saat Video &amp; PPT selesai 100%)</span>
        </label>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
            <Save size={16} strokeWidth={1.5} />
            <span>Simpan perubahan</span>
          </button>
          {course.driveFolderId && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={lockingDrive || saving}
              onClick={handleLockDriveFiles}
            >
              <ShieldCheck size={16} strokeWidth={1.5} />
              <span>{lockingDrive ? "Mengunci file Drive..." : "Kunci Anti-Download & Copy Drive"}</span>
            </button>
          )}
        </div>
      </form>

      {/* 2. Current Modules, Lessons & Questions List */}
      <div className="surface-card">
        <h2 style={{ fontSize: "1.1rem", fontWeight: 600, marginBottom: 16 }}>
          Struktur modul, materi &amp; soal ({course.modules.length} modul)
        </h2>
        {course.modules.map((mod) => (
          <div key={mod.id} className="syllabus-module">
            <div className="syllabus-module-head">
              <div style={{ fontWeight: 600 }}>
                Modul {mod.order}: {mod.title}
              </div>
              <div style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>{mod.description}</div>
            </div>
            <div>
              {mod.lessons.map((les) => (
                <div key={les.id} className="syllabus-lesson-row">
                  <div>
                    <span style={{ fontWeight: 500 }}>
                      {les.order}. {les.title}
                    </span>
                    <span style={{ fontSize: "0.78rem", color: "var(--ink-muted)", marginLeft: 8 }}>
                      ({les.type} · {les.durationMin} mnt · timer {les.minWatchSec} dtk{les.isFreePreview ? " · Pratinjau gratis" : ""})
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleDeleteLesson(mod.id, les.id)}
                    title="Hapus materi"
                  >
                    <Trash2 size={15} strokeWidth={1.5} />
                  </button>
                </div>
              ))}
              {mod.moduleQuiz && (
                <div style={{ background: "var(--bg-canvas)", borderTop: "1px solid var(--border-subtle)" }}>
                  <div className="syllabus-lesson-row" style={{ fontWeight: 500, fontSize: "0.84rem" }}>
                    <span>{mod.moduleQuiz.title} ({mod.moduleQuiz.questions.length} soal)</span>
                  </div>
                  {mod.moduleQuiz.questions.map((q) => (
                    <div key={q.id} className="syllabus-lesson-row" style={{ paddingLeft: 28, fontSize: "0.82rem", color: "var(--ink-secondary)" }}>
                      <span>Soal {q.order}: {q.prompt}</span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleDeleteQuestion("module", q.id)}
                        title="Hapus soal"
                      >
                        <Trash2 size={14} strokeWidth={1.5} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {course.quiz && (
          <div className="syllabus-module" style={{ marginTop: 16 }}>
            <div className="syllabus-module-head">
              <div style={{ fontWeight: 600 }}>
                {course.quiz.title} ({course.quiz.questions.length} soal)
              </div>
            </div>
            <div>
              {course.quiz.questions.map((q) => (
                <div key={q.id} className="syllabus-lesson-row" style={{ fontSize: "0.84rem", color: "var(--ink-secondary)" }}>
                  <span>Soal {q.order}: {q.prompt}</span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleDeleteQuestion("final", q.id)}
                    title="Hapus soal ujian akhir"
                  >
                    <Trash2 size={14} strokeWidth={1.5} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Add Module Form */}
        <form onSubmit={handleAddModule} style={{ marginTop: 16, paddingTop: 16, borderTop: "1px solid var(--border-subtle)" }}>
          <h3 style={{ fontSize: "0.95rem", fontWeight: 600, marginBottom: 12 }}>Tambah modul baru</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
            <input
              className="input"
              placeholder="Judul modul baru"
              value={newModTitle}
              onChange={(e) => setNewModTitle(e.target.value)}
              required
            />
            <input
              className="input"
              placeholder="Deskripsi singkat modul"
              value={newModDesc}
              onChange={(e) => setNewModDesc(e.target.value)}
            />
            <button type="submit" className="btn btn-secondary" disabled={saving}>
              <PlusCircle size={16} strokeWidth={1.5} />
              <span>Tambah modul</span>
            </button>
          </div>
        </form>
      </div>

      {/* 3. Add Lesson Form */}
      {course.modules.length > 0 && (
        <form onSubmit={handleAddLesson} className="surface-card">
          <h2 style={{ fontSize: "1.1rem", fontWeight: 600, marginBottom: 16 }}>
            Tambah materi (Video / Slide PPT / Bacaan)
          </h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Pilih modul</label>
              <select className="select" value={lessonModId} onChange={(e) => setLessonModId(e.target.value)}>
                {course.modules.map((m) => (
                  <option key={m.id} value={m.id}>
                    Modul {m.order}: {m.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Judul materi</label>
              <input className="input" required value={lesTitle} onChange={(e) => setLesTitle(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Tipe</label>
              <select className="select" value={lesType} onChange={(e) => setLesType(e.target.value)}>
                <option value="VIDEO">VIDEO</option>
                <option value="PPT">PPT</option>
                <option value="ARTICLE">ARTICLE</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Durasi (menit)</label>
              <input type="number" min={1} className="input" value={lesDuration} onChange={(e) => setLesDuration(Number(e.target.value))} />
            </div>
            <div className="form-group">
              <label className="form-label">Timer minimal (detik)</label>
              <input type="number" min={0} className="input" value={lesMinWatch} onChange={(e) => setLesMinWatch(Number(e.target.value))} />
            </div>
            <div className="form-group">
              <label className="form-label">Link video (YouTube/Vimeo/Bunny)</label>
              <input className="input" placeholder="https://..." value={lesVideo} onChange={(e) => setLesVideo(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Link slide PPT (Google Slides / PDF)</label>
              <input className="input" placeholder="https://..." value={lesPpt} onChange={(e) => setLesPpt(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Add-On Excel / Google Sheets (Opsional)</label>
              <input className="input" placeholder="https://docs.google.com/spreadsheets/d/..." value={lesExcel} onChange={(e) => setLesExcel(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Label Add-On Excel</label>
              <input className="input" placeholder="Template Valuasi DCF.xlsx" value={lesExcelLabel} onChange={(e) => setLesExcelLabel(e.target.value)} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Ringkasan materi</label>
            <textarea className="textarea" rows={3} value={lesContent} onChange={(e) => setLesContent(e.target.value)} />
          </div>

          <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: "0.86rem", marginBottom: 16 }}>
            <input type="checkbox" checked={lesFreePreview} onChange={(e) => setLesFreePreview(e.target.checked)} />
            <span>Izinkan sebagai pratinjau gratis sebelum peserta membeli</span>
          </label>

          <div>
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
              <PlusCircle size={16} strokeWidth={1.5} />
              <span>Simpan materi</span>
            </button>
          </div>
        </form>
      )}

      {/* 4. Add Question to Mini-Quiz or Final Exam */}
      <form onSubmit={handleAddQuestion} className="surface-card">
        <h2 style={{ fontSize: "1.1rem", fontWeight: 600, marginBottom: 16 }}>
          Tambah soal Mini-Quiz modul / Ujian Akhir
        </h2>
        <div className="form-group">
          <label className="form-label">Target kuis</label>
          <select className="select" value={qTarget} onChange={(e) => setQTarget(e.target.value)} required>
            <option value="">Pilih target kuis...</option>
            {course.modules.map((m) =>
              m.moduleQuiz ? (
                <option key={m.moduleQuiz.id} value={`module:${m.moduleQuiz.id}`}>
                  Mini-Quiz Modul {m.order}: {m.moduleQuiz.title} ({m.moduleQuiz.questions.length} soal)
                </option>
              ) : null
            )}
            {course.quiz && (
              <option value={`final:${course.quiz.id}`}>
                Ujian Akhir: {course.quiz.title} ({course.quiz.questions.length} soal)
              </option>
            )}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Pertanyaan</label>
          <textarea className="textarea" rows={2} required value={qPrompt} onChange={(e) => setQPrompt(e.target.value)} />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
          <div className="form-group">
            <label className="form-label">Pilihan A</label>
            <input className="input" required value={qOptA} onChange={(e) => setQOptA(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Pilihan B</label>
            <input className="input" required value={qOptB} onChange={(e) => setQOptB(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Pilihan C</label>
            <input className="input" value={qOptC} onChange={(e) => setQOptC(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Pilihan D</label>
            <input className="input" value={qOptD} onChange={(e) => setQOptD(e.target.value)} />
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "180px 1fr", gap: 12 }}>
          <div className="form-group">
            <label className="form-label">Kunci jawaban</label>
            <select className="select" value={qCorrect} onChange={(e) => setQCorrect(Number(e.target.value))}>
              <option value={0}>Pilihan A</option>
              <option value={1}>Pilihan B</option>
              <option value={2}>Pilihan C</option>
              <option value={3}>Pilihan D</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Pembahasan</label>
            <input className="input" value={qExplanation} onChange={(e) => setQExplanation(e.target.value)} />
          </div>
        </div>

        <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
          <PlusCircle size={16} strokeWidth={1.5} />
          <span>Tambahkan soal</span>
        </button>
      </form>
    </div>
  );
}
