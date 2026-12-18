"use client";

import { useState } from "react";
import { onTablistKeyDown } from "@/lib/a11y";
import { useRouter } from "next/navigation";
import { PlusCircle, Trash2, Save, ShieldCheck, Pencil, X } from "lucide-react";

type EditorLesson = {
  id: string;
  order: number;
  title: string;
  type: string;
  durationMin: number;
  minWatchSec: number;
  isFreePreview: boolean;
  videoUrl: string | null;
  pptUrl: string | null;
  excelUrl?: string | null;
  excelLabel?: string | null;
  content?: string;
};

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
    lessons: EditorLesson[];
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

type EditorTab = "content" | "settings" | "quiz";

export function CurriculumEditor({ course }: { course: EditorCourse }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<EditorTab>("content");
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
  const [lesDuration, setLesDuration] = useState(15);
  const [lesMinWatch, setLesMinWatch] = useState(10);
  const [lesFreePreview, setLesFreePreview] = useState(false);
  const [lesVideo, setLesVideo] = useState("");
  const [lesPpt, setLesPpt] = useState("");
  const [lesExcel, setLesExcel] = useState("");
  const [lesExcelLabel, setLesExcelLabel] = useState("Template Excel / Kertas Kerja");
  const [lesContent, setLesContent] = useState("### Ringkasan Materi\nTuliskan poin utama materi ini.");

  // Inline Edit Lesson
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDuration, setEditDuration] = useState(15);
  const [editMinWatch, setEditMinWatch] = useState(10);
  const [editFreePreview, setEditFreePreview] = useState(false);
  const [editVideo, setEditVideo] = useState("");
  const [editPpt, setEditPpt] = useState("");
  const [editExcel, setEditExcel] = useState("");
  const [editExcelLabel, setEditExcelLabel] = useState("");
  const [editContent, setEditContent] = useState("");

  // New final quiz question
  const [qPrompt, setQPrompt] = useState("");
  const [qOptA, setQOptA] = useState("");
  const [qOptB, setQOptB] = useState("");
  const [qOptC, setQOptC] = useState("");
  const [qOptD, setQOptD] = useState("");
  const [qCorrect, setQCorrect] = useState(0);
  const [qExplanation, setQExplanation] = useState("");

  function startEditLesson(les: EditorLesson) {
    setEditingLessonId(les.id);
    setEditTitle(les.title);
    setEditDuration(les.durationMin);
    setEditMinWatch(les.minWatchSec);
    setEditFreePreview(les.isFreePreview);
    setEditVideo(les.videoUrl || "");
    setEditPpt(les.pptUrl || "");
    setEditExcel(les.excelUrl || "");
    setEditExcelLabel(les.excelLabel || "Template Excel / Kertas Kerja");
    setEditContent(les.content || "### Ringkasan Materi\nTuliskan poin utama materi ini.");
  }

  async function saveEditedLesson(e: React.FormEvent) {
    e.preventDefault();
    if (!editingLessonId || !editTitle.trim()) return;
    setSaving(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      const res = await fetch(`/api/admin/lessons/${editingLessonId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle,
          durationMin: Number(editDuration),
          minWatchSec: Number(editMinWatch),
          isFreePreview: editFreePreview,
          videoUrl: editVideo,
          pptUrl: editPpt,
          excelUrl: editExcel,
          excelLabel: editExcelLabel,
          content: editContent,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal menyimpan perubahan materi.");
      } else {
        setEditingLessonId(null);
        setStatusMsg("Materi Video, PPT & Add-On Excel berhasil diperbarui.");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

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
      if (!res.ok) setErrorMsg("Gagal menambah modul.");
      else {
        setNewModTitle("");
        setNewModDesc("");
        setStatusMsg("Modul baru berhasil ditambahkan.");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteModule(moduleId: string) {
    setSaving(true);
    setErrorMsg("");
    try {
      const res = await fetch(`/api/admin/courses/${course.id}/modules?moduleId=${moduleId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setStatusMsg("Modul dihapus.");
        router.refresh();
      } else setErrorMsg("Gagal menghapus modul.");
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
      const inferredType = lesVideo.trim() ? "VIDEO" : lesPpt.trim() ? "PPT" : "ARTICLE";
      const res = await fetch(`/api/admin/modules/${lessonModId}/lessons`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: lesTitle,
          type: inferredType,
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
      if (!res.ok) setErrorMsg("Gagal menambahkan materi.");
      else {
        setLesTitle("");
        setLesVideo("");
        setLesPpt("");
        setLesExcel("");
        setStatusMsg("Materi Video / PPT / Excel baru berhasil ditambahkan.");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteLesson(moduleId: string, lessonId: string) {
    setSaving(true);
    setErrorMsg("");
    try {
      const res = await fetch(`/api/admin/modules/${moduleId}/lessons?lessonId=${lessonId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        if (editingLessonId === lessonId) setEditingLessonId(null);
        setStatusMsg("Materi dihapus.");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleAddQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!course.quiz?.id || !qPrompt.trim()) return;
    setSaving(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/quiz-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType: "FINAL_QUIZ",
          targetId: course.quiz.id,
          prompt: qPrompt,
          options: [qOptA, qOptB, qOptC, qOptD],
          correctIndex: Number(qCorrect),
          explanation: qExplanation,
        }),
      });
      if (!res.ok) setErrorMsg("Gagal menambahkan soal.");
      else {
        setQPrompt("");
        setQOptA("");
        setQOptB("");
        setQOptC("");
        setQOptD("");
        setQExplanation("");
        setStatusMsg("Soal ujian akhir berhasil ditambahkan.");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteQuestion(questionId: string) {
    setSaving(true);
    setErrorMsg("");
    try {
      const res = await fetch(
        `/api/admin/quiz-questions?targetType=FINAL_QUIZ&questionId=${questionId}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setStatusMsg("Soal ujian akhir berhasil dihapus.");
        router.refresh();
      } else {
        setErrorMsg("Gagal menghapus soal.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {errorMsg && <div className="alert-error" role="alert">{errorMsg}</div>}
      {statusMsg && <div className="alert-success">{statusMsg}</div>}

      {/* Clean Tab Navigation */}
      <div className="filter-tabs" role="tablist" onKeyDown={onTablistKeyDown} aria-label="Navigasi editor materi">
        <button
          type="button"
          className={`filter-tab ${activeTab === "content" ? "active" : ""}`}
          onClick={() => setActiveTab("content")}
        >
          Modul &amp; Materi ({course.modules.length})
        </button>
        <button
          type="button"
          className={`filter-tab ${activeTab === "settings" ? "active" : ""}`}
          onClick={() => setActiveTab("settings")}
        >
          Pengaturan &amp; Google Drive
        </button>
        {requireFinalQuiz && course.quiz && (
          <button
            type="button"
            className={`filter-tab ${activeTab === "quiz" ? "active" : ""}`}
            onClick={() => setActiveTab("quiz")}
          >
            Ujian Akhir ({course.quiz.questions.length})
          </button>
        )}
      </div>

      {/* TAB 1: MODUL & MATERI (VIDEO, PPT & EXCEL) */}
      {activeTab === "content" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* Existing Modules & Lessons */}
          <div className="surface-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h2 style={{ fontSize: "1.1rem", fontWeight: 600 }}>
                  Struktur Modul &amp; Materi ({course.modules.length} modul)
                </h2>
                <p style={{ fontSize: "0.82rem", color: "var(--ink-muted)", marginTop: 2 }}>
                  Peserta akan menyelesaikan materi secara berurutan (Video, Slide PPT &amp; Add-On Excel).
                </p>
              </div>
            </div>

            {course.modules.length === 0 ? (
              <p style={{ fontSize: "0.88rem", color: "var(--ink-muted)" }}>
                Belum ada modul. Tambahkan modul pertama di bawah.
              </p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {course.modules.map((mod) => (
                  <div
                    key={mod.id}
                    style={{
                      padding: 16,
                      border: "1px solid var(--border-subtle)",
                      borderRadius: 10,
                      background: "var(--bg-subtle)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", marginBottom: 10 }}>
                      <div>
                        <strong style={{ fontSize: "0.95rem" }}>
                          Modul {mod.order}: {mod.title}
                        </strong>
                        <p style={{ fontSize: "0.82rem", color: "var(--ink-muted)", marginTop: 2 }}>{mod.description}</p>
                      </div>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleDeleteModule(mod.id)}
                        disabled={saving}
                        title="Hapus modul"
                      >
                        <Trash2 size={14} strokeWidth={1.5} />
                      </button>
                    </div>

                    {mod.lessons.length === 0 ? (
                      <div style={{ fontSize: "0.82rem", color: "var(--ink-muted)", padding: "8px 0" }}>
                        Belum ada materi di modul ini. Tambahkan materi menggunakan form di bawah.
                      </div>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        {mod.lessons.map((les) => (
                          <div
                            key={les.id}
                            style={{
                              padding: "10px 12px",
                              background: "var(--bg-surface)",
                              border: "1px solid var(--border-subtle)",
                              borderRadius: 8,
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                              <div>
                                <div style={{ fontSize: "0.88rem", fontWeight: 500 }}>
                                  {les.order}. {les.title}
                                </div>
                                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 4 }}>
                                  {les.videoUrl && <span className="badge badge-neutral">Video</span>}
                                  {les.pptUrl && <span className="badge badge-neutral">Slide PPT</span>}
                                  {les.excelUrl && <span className="badge badge-emerald">Add-On Excel</span>}
                                  {!les.videoUrl && !les.pptUrl && !les.excelUrl && (
                                    <span className="badge badge-gold">Belum ada link media</span>
                                  )}
                                  {les.isFreePreview && <span className="badge badge-emerald">Gratis</span>}
                                  <span style={{ fontSize: "0.76rem", color: "var(--ink-muted)", alignSelf: "center" }}>
                                    {les.durationMin} mnt · timer {les.minWatchSec} dtk
                                  </span>
                                </div>
                              </div>

                              <div style={{ display: "flex", gap: 6 }}>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() =>
                                    editingLessonId === les.id ? setEditingLessonId(null) : startEditLesson(les)
                                  }
                                  disabled={saving}
                                >
                                  {editingLessonId === les.id ? (
                                    <>
                                      <X size={14} strokeWidth={1.5} />
                                      <span>Tutup</span>
                                    </>
                                  ) : (
                                    <>
                                      <Pencil size={14} strokeWidth={1.5} />
                                      <span>Edit Materi</span>
                                    </>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => handleDeleteLesson(mod.id, les.id)}
                                  disabled={saving}
                                  title="Hapus materi"
                                  style={{ color: "#991b1b" }}
                                >
                                  <Trash2 size={14} strokeWidth={1.5} />
                                </button>
                              </div>
                            </div>

                            {/* Inline Edit Form */}
                            {editingLessonId === les.id && (
                              <form
                                onSubmit={saveEditedLesson}
                                style={{
                                  marginTop: 12,
                                  paddingTop: 12,
                                  borderTop: "1px solid var(--border-subtle)",
                                }}
                              >
                                <div
                                  style={{
                                    display: "grid",
                                    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                                    gap: 10,
                                  }}
                                >
                                  <div className="form-group">
                                    <label className="form-label">Judul materi</label>
                                    <input
                                      className="input"
                                      required
                                      value={editTitle}
                                      onChange={(e) => setEditTitle(e.target.value)}
                                    />
                                  </div>
                                  <div className="form-group">
                                    <label className="form-label">Durasi (menit)</label>
                                    <input
                                      type="number"
                                      min={1}
                                      className="input"
                                      value={editDuration}
                                      onChange={(e) => setEditDuration(Number(e.target.value))}
                                    />
                                  </div>
                                  <div className="form-group">
                                    <label className="form-label">Timer minimal (detik)</label>
                                    <input
                                      type="number"
                                      min={0}
                                      className="input"
                                      value={editMinWatch}
                                      onChange={(e) => setEditMinWatch(Number(e.target.value))}
                                    />
                                  </div>
                                </div>
                                <div
                                  style={{
                                    display: "grid",
                                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                                    gap: 10,
                                  }}
                                >
                                  <div className="form-group">
                                    <label className="form-label">Link Video (Drive / YouTube / Vimeo)</label>
                                    <input
                                      className="input"
                                      placeholder="https://drive.google.com/file/d/.../view"
                                      value={editVideo}
                                      onChange={(e) => setEditVideo(e.target.value)}
                                    />
                                  </div>
                                  <div className="form-group">
                                    <label className="form-label">Link Slide PPT (Google Slides / Drive PDF)</label>
                                    <input
                                      className="input"
                                      placeholder="https://docs.google.com/presentation/d/..."
                                      value={editPpt}
                                      onChange={(e) => setEditPpt(e.target.value)}
                                    />
                                  </div>
                                </div>
                                <div
                                  style={{
                                    display: "grid",
                                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                                    gap: 10,
                                  }}
                                >
                                  <div className="form-group">
                                    <label className="form-label">Add-On Excel / Google Sheets (Opsional)</label>
                                    <input
                                      className="input"
                                      placeholder="https://docs.google.com/spreadsheets/d/..."
                                      value={editExcel}
                                      onChange={(e) => setEditExcel(e.target.value)}
                                    />
                                  </div>
                                  <div className="form-group">
                                    <label className="form-label">Label Add-On Excel</label>
                                    <input
                                      className="input"
                                      value={editExcelLabel}
                                      onChange={(e) => setEditExcelLabel(e.target.value)}
                                    />
                                  </div>
                                </div>
                                <div className="form-group">
                                  <label className="form-label">Ringkasan materi</label>
                                  <textarea
                                    className="textarea"
                                    rows={2}
                                    value={editContent}
                                    onChange={(e) => setEditContent(e.target.value)}
                                  />
                                </div>
                                <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: "0.84rem", marginBottom: 12 }}>
                                  <input
                                    type="checkbox"
                                    checked={editFreePreview}
                                    onChange={(e) => setEditFreePreview(e.target.checked)}
                                  />
                                  <span>Izinkan sebagai pratinjau gratis sebelum peserta membeli</span>
                                </label>
                                <div style={{ display: "flex", gap: 8 }}>
                                  <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                                    <Save size={14} strokeWidth={1.5} />
                                    <span>Simpan materi</span>
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => setEditingLessonId(null)}
                                  >
                                    Batal
                                  </button>
                                </div>
                              </form>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Add Lesson Form */}
          {course.modules.length > 0 && (
            <form onSubmit={handleAddLesson} className="surface-card">
              <h2 style={{ fontSize: "1.05rem", fontWeight: 600, marginBottom: 14 }}>
                Tambah Materi Baru (Video · Slide PPT · Add-On Excel)
              </h2>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                  gap: 12,
                }}
              >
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
                  <input
                    className="input"
                    required
                    placeholder="Contoh: Mekanisme Transaksi Efek"
                    value={lesTitle}
                    onChange={(e) => setLesTitle(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Durasi (menit)</label>
                  <input
                    type="number"
                    min={1}
                    className="input"
                    value={lesDuration}
                    onChange={(e) => setLesDuration(Number(e.target.value))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Timer minimal (detik)</label>
                  <input
                    type="number"
                    min={0}
                    className="input"
                    value={lesMinWatch}
                    onChange={(e) => setLesMinWatch(Number(e.target.value))}
                  />
                </div>
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                  gap: 12,
                }}
              >
                <div className="form-group">
                  <label className="form-label">Link Video (Google Drive / YouTube / Vimeo)</label>
                  <input
                    className="input"
                    placeholder="https://drive.google.com/file/d/.../view"
                    value={lesVideo}
                    onChange={(e) => setLesVideo(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Link Slide PPT (Google Slides / Drive PDF)</label>
                  <input
                    className="input"
                    placeholder="https://docs.google.com/presentation/d/..."
                    value={lesPpt}
                    onChange={(e) => setLesPpt(e.target.value)}
                  />
                </div>
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                  gap: 12,
                }}
              >
                <div className="form-group">
                  <label className="form-label">Add-On Excel / Google Sheets (Opsional)</label>
                  <input
                    className="input"
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    value={lesExcel}
                    onChange={(e) => setLesExcel(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Label Add-On Excel</label>
                  <input
                    className="input"
                    placeholder="Contoh: Kertas Kerja Valuasi DCF (.xlsx)"
                    value={lesExcelLabel}
                    onChange={(e) => setLesExcelLabel(e.target.value)}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Ringkasan materi</label>
                <textarea
                  className="textarea"
                  rows={2}
                  value={lesContent}
                  onChange={(e) => setLesContent(e.target.value)}
                />
              </div>
              <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: "0.86rem", marginBottom: 14 }}>
                <input
                  type="checkbox"
                  checked={lesFreePreview}
                  onChange={(e) => setLesFreePreview(e.target.checked)}
                />
                <span>Izinkan sebagai pratinjau gratis sebelum peserta membeli</span>
              </label>
              <div>
                <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                  <PlusCircle size={16} strokeWidth={1.5} />
                  <span>Tambahkan materi</span>
                </button>
              </div>
            </form>
          )}

          {/* Add Module Form */}
          <form onSubmit={handleAddModule} className="surface-card">
            <h2 style={{ fontSize: "1.05rem", fontWeight: 600, marginBottom: 12 }}>Tambah Modul Baru</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
              <div className="form-group">
                <label className="form-label">Judul modul</label>
                <input
                  className="input"
                  required
                  placeholder="Contoh: Modul 2: Analisis Laporan Keuangan"
                  value={newModTitle}
                  onChange={(e) => setNewModTitle(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Deskripsi singkat</label>
                <input
                  className="input"
                  placeholder="Ringkasan cakupan modul"
                  value={newModDesc}
                  onChange={(e) => setNewModDesc(e.target.value)}
                />
              </div>
            </div>
            <button type="submit" className="btn btn-secondary btn-sm" disabled={saving}>
              <PlusCircle size={16} strokeWidth={1.5} />
              <span>Tambah modul</span>
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: PENGATURAN PROGRAM & GOOGLE DRIVE */}
      {activeTab === "settings" && (
        <form onSubmit={saveCourseSettings} className="surface-card">
          <h2 style={{ fontSize: "1.1rem", fontWeight: 600, marginBottom: 16 }}>
            Pengaturan Program, Harga &amp; Google Drive Auto-Access
          </h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: 12,
            }}
          >
            <div className="form-group">
              <label className="form-label">Judul program</label>
              <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Harga mulai (Rp)</label>
              <input
                type="number"
                className="input"
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                min={0}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Masa akses (hari)</label>
              <input
                type="number"
                className="input"
                value={accessDays}
                onChange={(e) => setAccessDays(Number(e.target.value))}
                min={1}
              />
            </div>
            <div className="form-group">
              <label className="form-label">URL / Path foto sampul asli</label>
              <input className="input" value={thumbnail} onChange={(e) => setThumbnail(e.target.value)} />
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
      )}

      {/* TAB 3: UJIAN AKHIR (HANYA MUNCUL JIKA requireFinalQuiz AKTIF) */}
      {activeTab === "quiz" && requireFinalQuiz && course.quiz && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div className="surface-card">
            <h2 style={{ fontSize: "1.05rem", fontWeight: 600, marginBottom: 12 }}>
              Daftar Soal {course.quiz.title} ({course.quiz.questions.length} soal)
            </h2>
            {course.quiz.questions.length === 0 ? (
              <p style={{ fontSize: "0.86rem", color: "var(--ink-muted)" }}>
                Belum ada soal ujian akhir. Tambahkan soal melalui form di bawah.
              </p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {course.quiz.questions.map((q) => (
                  <div
                    key={q.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 10,
                      padding: "8px 12px",
                      background: "var(--bg-subtle)",
                      borderRadius: 8,
                    }}
                  >
                    <span style={{ fontSize: "0.86rem" }}>
                      <strong>Soal {q.order}:</strong> {q.prompt}
                    </span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleDeleteQuestion(q.id)}
                      disabled={saving}
                    >
                      <Trash2 size={13} strokeWidth={1.5} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={handleAddQuestion} className="surface-card">
            <h2 style={{ fontSize: "1.05rem", fontWeight: 600, marginBottom: 12 }}>Tambah Soal Ujian Akhir</h2>
            <div className="form-group">
              <label className="form-label">Pertanyaan</label>
              <textarea
                className="textarea"
                rows={2}
                required
                value={qPrompt}
                onChange={(e) => setQPrompt(e.target.value)}
              />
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
                <input className="input" required value={qOptC} onChange={(e) => setQOptC(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Pilihan D</label>
                <input className="input" required value={qOptD} onChange={(e) => setQOptD(e.target.value)} />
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
      )}
    </div>
  );
}
