"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Circle,
  Lock,
  PlayCircle,
  FileText,
  Presentation,
  Award,
  ArrowRight,
  ArrowLeft,
  Download,
  Clock,
  XCircle,
  RotateCcw,
} from "lucide-react";
import { toVideoEmbedUrl, toPptEmbedUrl } from "@/lib/embeds";

export type PlayerLesson = {
  id: string;
  title: string;
  order: number;
  type: string;
  durationMin: number;
  minWatchSec: number;
  content: string;
  videoUrl: string | null;
  pptUrl: string | null;
  attachmentName: string | null;
};

export type PlayerModuleQuiz = {
  id: string;
  moduleId: string;
  title: string;
  passingScore: number;
  questions: Array<{
    id: string;
    order: number;
    prompt: string;
    options: string[];
  }>;
};

export type PlayerModule = {
  id: string;
  title: string;
  order: number;
  lessons: PlayerLesson[];
  moduleQuiz: PlayerModuleQuiz | null;
};

type ActiveItem =
  | { kind: "LESSON"; id: string }
  | { kind: "MODULE_QUIZ"; id: string; moduleId: string };

function renderInlineBold(text: string) {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    return <span key={i}>{part}</span>;
  });
}

function renderFormattedContent(raw: string) {
  const lines = raw.split("\n");
  const elements: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i++;
      continue;
    }
    if (line.startsWith("### ")) {
      elements.push(<h3 key={`h-${i}`}>{line.slice(4)}</h3>);
      i++;
      continue;
    }
    if (line.startsWith("> ")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("> ")) {
        quoteLines.push(lines[i].trim().slice(2));
        i++;
      }
      elements.push(
        <blockquote key={`q-${i}`}>{renderInlineBold(quoteLines.join(" "))}</blockquote>
      );
      continue;
    }
    if (line.startsWith("|")) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        tableLines.push(lines[i].trim());
        i++;
      }
      const rows = tableLines
        .filter((l) => !l.includes(":---"))
        .map((l) =>
          l
            .split("|")
            .map((cell) => cell.trim())
            .filter(Boolean)
        );
      if (rows.length >= 2) {
        const [head, ...body] = rows;
        elements.push(
          <div key={`t-${i}`} className="table-wrap" style={{ margin: "16px 0" }}>
            <table className="data-table">
              <thead>
                <tr>
                  {head.map((h, hi) => (
                    <th key={hi}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {body.map((r, ri) => (
                  <tr key={ri}>
                    {r.map((cell, ci) => (
                      <td key={ci}>{renderInlineBold(cell)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }
      continue;
    }
    if (line.startsWith("- ")) {
      const items: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("- ")) {
        items.push(lines[i].trim().slice(2));
        i++;
      }
      elements.push(
        <ul key={`ul-${i}`}>
          {items.map((item, li) => (
            <li key={li}>{renderInlineBold(item)}</li>
          ))}
        </ul>
      );
      continue;
    }
    if (/^\d+\.\s/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      elements.push(
        <ol key={`ol-${i}`}>
          {items.map((item, li) => (
            <li key={li}>{renderInlineBold(item)}</li>
          ))}
        </ol>
      );
      continue;
    }
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith("### ") &&
      !lines[i].trim().startsWith("> ") &&
      !lines[i].trim().startsWith("|") &&
      !lines[i].trim().startsWith("- ") &&
      !/^\d+\.\s/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    elements.push(<p key={`p-${i}`}>{renderInlineBold(paraLines.join(" "))}</p>);
  }

  return elements;
}

export function LearningPlayer({
  courseSlug,
  courseTitle,
  modules,
  initialCompletedLessonIds,
  initialPassedModuleQuizIds,
  initialUnlockedLessonIds,
  initialUnlockedModuleQuizIds,
  initialFinalQuizUnlocked,
  initialProgressPct,
  hasQuiz,
  certificateId,
}: {
  courseSlug: string;
  courseTitle: string;
  modules: PlayerModule[];
  initialCompletedLessonIds: string[];
  initialPassedModuleQuizIds: string[];
  initialUnlockedLessonIds: string[];
  initialUnlockedModuleQuizIds: string[];
  initialFinalQuizUnlocked: boolean;
  initialProgressPct: number;
  hasQuiz: boolean;
  certificateId: string | null;
}) {
  const orderedItems = useMemo<ActiveItem[]>(() => {
    const list: ActiveItem[] = [];
    for (const m of modules) {
      for (const l of m.lessons) {
        list.push({ kind: "LESSON", id: l.id });
      }
      if (m.moduleQuiz) {
        list.push({ kind: "MODULE_QUIZ", id: m.moduleQuiz.id, moduleId: m.id });
      }
    }
    return list;
  }, [modules]);

  const lessonMap = useMemo(() => {
    const map = new Map<string, PlayerLesson>();
    for (const m of modules) for (const l of m.lessons) map.set(l.id, l);
    return map;
  }, [modules]);

  const moduleQuizMap = useMemo(() => {
    const map = new Map<string, PlayerModuleQuiz>();
    for (const m of modules) if (m.moduleQuiz) map.set(m.moduleQuiz.id, m.moduleQuiz);
    return map;
  }, [modules]);

  const [completedLessons, setCompletedLessons] = useState<string[]>(initialCompletedLessonIds);
  const [passedModuleQuizzes, setPassedModuleQuizzes] = useState<string[]>(initialPassedModuleQuizIds);
  const [unlockedLessons, setUnlockedLessons] = useState<string[]>(initialUnlockedLessonIds);
  const [unlockedModuleQuizzes, setUnlockedModuleQuizzes] = useState<string[]>(initialUnlockedModuleQuizIds);
  const [finalQuizUnlocked, setFinalQuizUnlocked] = useState<boolean>(initialFinalQuizUnlocked);
  const [progressPct, setProgressPct] = useState<number>(initialProgressPct);

  // Pick first unlocked incomplete item
  const defaultActive = useMemo<ActiveItem>(() => {
    for (const item of orderedItems) {
      if (item.kind === "LESSON") {
        if (initialUnlockedLessonIds.includes(item.id) && !initialCompletedLessonIds.includes(item.id)) {
          return item;
        }
      } else {
        if (initialUnlockedModuleQuizIds.includes(item.id) && !initialPassedModuleQuizIds.includes(item.id)) {
          return item;
        }
      }
    }
    return orderedItems[0] || { kind: "LESSON", id: "" };
  }, [
    orderedItems,
    initialUnlockedLessonIds,
    initialCompletedLessonIds,
    initialUnlockedModuleQuizIds,
    initialPassedModuleQuizIds,
  ]);

  const [active, setActive] = useState<ActiveItem>(defaultActive);
  const [saving, setSaving] = useState(false);
  const [lockToast, setLockToast] = useState("");

  // Minimum watch/dwell timer for current incomplete lesson
  const activeLesson = active.kind === "LESSON" ? lessonMap.get(active.id) || null : null;
  const activeModuleQuiz = active.kind === "MODULE_QUIZ" ? moduleQuizMap.get(active.id) || null : null;
  const isCurrentLessonDone = activeLesson ? completedLessons.includes(activeLesson.id) : false;

  const [remainingSec, setRemainingSec] = useState<number>(0);

  useEffect(() => {
    if (!activeLesson || isCurrentLessonDone) {
      setRemainingSec(0);
      return;
    }

    // Record server-side startedAt timestamp for anti-bypass timer validation
    fetch("/api/progress/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lessonId: activeLesson.id }),
    }).catch(() => {});

    const target = Math.max(0, activeLesson.minWatchSec || 10);
    setRemainingSec(target);
    if (target === 0) return;

    const timer = setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [activeLesson?.id, isCurrentLessonDone]);

  // Mini-Quiz state
  const [mqAnswers, setMqAnswers] = useState<number[]>([]);
  const [mqResult, setMqResult] = useState<{
    score: number;
    passed: boolean;
    passingScore: number;
    details: Array<{ correctIndex: number; isCorrect: boolean; explanation: string }>;
  } | null>(null);
  const [mqError, setMqError] = useState("");

  useEffect(() => {
    if (activeModuleQuiz) {
      setMqAnswers(Array(activeModuleQuiz.questions.length).fill(-1));
      setMqResult(null);
      setMqError("");
    }
  }, [activeModuleQuiz?.id]);

  const activeIndex = orderedItems.findIndex(
    (item) => item.kind === active.kind && item.id === active.id
  );

  async function markCompleteAndContinue() {
    if (!activeLesson) return;
    setSaving(true);
    setLockToast("");
    try {
      const res = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId: activeLesson.id, completed: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLockToast(data.error || "Materi masih terkunci.");
        return;
      }
      setCompletedLessons((prev) =>
        prev.includes(activeLesson.id) ? prev : [...prev, activeLesson.id]
      );
      if (Array.isArray(data.unlockedLessonIds)) setUnlockedLessons(data.unlockedLessonIds);
      if (Array.isArray(data.unlockedModuleQuizIds)) setUnlockedModuleQuizzes(data.unlockedModuleQuizIds);
      if (typeof data.finalQuizUnlocked === "boolean") setFinalQuizUnlocked(data.finalQuizUnlocked);
      if (typeof data.progressPct === "number") setProgressPct(data.progressPct);

      if (activeIndex >= 0 && activeIndex < orderedItems.length - 1) {
        setActive(orderedItems[activeIndex + 1]);
      }
    } finally {
      setSaving(false);
    }
  }

  async function submitModuleQuiz(e: React.FormEvent) {
    e.preventDefault();
    if (!activeModuleQuiz) return;
    if (mqAnswers.some((a) => a < 0)) {
      setMqError("Harap jawab seluruh pertanyaan Mini-Quiz terlebih dahulu.");
      return;
    }
    setMqError("");
    setSaving(true);
    try {
      const res = await fetch(`/api/module-quiz/${activeModuleQuiz.moduleId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: mqAnswers }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMqError(data.error || "Gagal memproses Mini-Quiz.");
        return;
      }
      setMqResult(data);
      if (data.passed) {
        setPassedModuleQuizzes((prev) =>
          prev.includes(activeModuleQuiz.id) ? prev : [...prev, activeModuleQuiz.id]
        );
      }
      if (Array.isArray(data.unlockedLessonIds)) setUnlockedLessons(data.unlockedLessonIds);
      if (Array.isArray(data.unlockedModuleQuizIds)) setUnlockedModuleQuizzes(data.unlockedModuleQuizIds);
      if (typeof data.finalQuizUnlocked === "boolean") setFinalQuizUnlocked(data.finalQuizUnlocked);
      if (typeof data.progressPct === "number") setProgressPct(data.progressPct);
    } finally {
      setSaving(false);
    }
  }

  const videoEmbed = activeLesson ? toVideoEmbedUrl(activeLesson.videoUrl) : null;
  const pptEmbed =
    activeLesson && activeLesson.pptUrl && !activeLesson.pptUrl.includes("1E-6Y8Z-sample")
      ? toPptEmbedUrl(activeLesson.pptUrl)
      : null;

  return (
    <div className="player-shell">
      <aside className="player-sidebar">
        <Link
          href={`/courses/${courseSlug}`}
          className="btn btn-ghost btn-sm"
          style={{ paddingLeft: 0, marginBottom: 12 }}
        >
          <ArrowLeft size={15} />
          <span>Detail Program</span>
        </Link>

        <h2 style={{ fontSize: "1rem", fontWeight: 700, marginBottom: 12 }}>
          {courseTitle}
        </h2>

        <div style={{ marginBottom: 20 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: "0.78rem",
              color: "var(--ink-secondary)",
              marginBottom: 6,
            }}
          >
            <span>Progres Berurutan</span>
            <strong style={{ fontFamily: "var(--font-mono)" }}>{progressPct}%</strong>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {modules.map((mod) => (
            <div key={mod.id}>
              <div
                style={{
                  fontSize: "0.78rem",
                  fontWeight: 500,
                  color: "var(--ink-muted)",
                  marginBottom: 8,
                }}
              >
                Modul {mod.order} · {mod.title}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                {mod.lessons.map((lesson) => {
                  const done = completedLessons.includes(lesson.id);
                  const unlocked = unlockedLessons.includes(lesson.id);
                  const isActive = active.kind === "LESSON" && active.id === lesson.id;

                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      id={`lesson-nav-${lesson.id}`}
                      disabled={!unlocked}
                      onClick={() => {
                        if (!unlocked) {
                          setLockToast("Selesaikan materi sebelumnya terlebih dahulu.");
                          return;
                        }
                        setLockToast("");
                        setActive({ kind: "LESSON", id: lesson.id });
                      }}
                      className={`lesson-nav-btn ${isActive ? "active" : ""}`}
                      style={{ opacity: unlocked ? 1 : 0.55, cursor: unlocked ? "pointer" : "not-allowed" }}
                    >
                      {done ? (
                        <CheckCircle2 size={16} color="var(--brand-emerald)" style={{ flexShrink: 0, marginTop: 2 }} />
                      ) : unlocked ? (
                        <Circle size={16} color="var(--brand-navy)" style={{ flexShrink: 0, marginTop: 2 }} />
                      ) : (
                        <Lock size={15} color="var(--ink-muted)" style={{ flexShrink: 0, marginTop: 2 }} />
                      )}
                      <span style={{ flex: 1 }}>
                        <span style={{ display: "block" }}>{lesson.title}</span>
                        <span style={{ fontSize: "0.73rem", color: "var(--ink-muted)" }}>
                          {lesson.type} · {lesson.durationMin} mnt {!unlocked ? "· Terkunci" : ""}
                        </span>
                      </span>
                    </button>
                  );
                })}

                {mod.moduleQuiz && (
                  (() => {
                    const mq = mod.moduleQuiz;
                    const passed = passedModuleQuizzes.includes(mq.id);
                    const unlocked = unlockedModuleQuizzes.includes(mq.id);
                    const isActive = active.kind === "MODULE_QUIZ" && active.id === mq.id;
                    return (
                      <button
                        type="button"
                        id={`mq-nav-${mq.id}`}
                        disabled={!unlocked}
                        onClick={() => {
                          if (!unlocked) return;
                          setLockToast("");
                          setActive({ kind: "MODULE_QUIZ", id: mq.id, moduleId: mod.id });
                        }}
                        className={`lesson-nav-btn ${isActive ? "active" : ""}`}
                        style={{ opacity: unlocked ? 1 : 0.55, cursor: unlocked ? "pointer" : "not-allowed" }}
                      >
                        {passed ? (
                          <CheckCircle2 size={16} color="var(--brand-emerald)" style={{ flexShrink: 0, marginTop: 2 }} />
                        ) : unlocked ? (
                          <Award size={16} color="var(--brand-gold)" style={{ flexShrink: 0, marginTop: 2 }} />
                        ) : (
                          <Lock size={15} color="var(--ink-muted)" style={{ flexShrink: 0, marginTop: 2 }} />
                        )}
                        <span style={{ flex: 1 }}>
                          <span style={{ display: "block", fontWeight: 600 }}>{mq.title}</span>
                          <span style={{ fontSize: "0.73rem", color: "var(--ink-muted)" }}>
                            Mini-Quiz · Lulus ≥ {mq.passingScore}% {!unlocked ? "· Terkunci" : ""}
                          </span>
                        </span>
                      </button>
                    );
                  })()
                )}
              </div>
            </div>
          ))}
        </div>

        {hasQuiz && (
          <div
            style={{
              marginTop: 24,
              paddingTop: 18,
              borderTop: "1px solid var(--border-subtle)",
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            {finalQuizUnlocked ? (
              <Link
                href={`/learn/${courseSlug}/quiz`}
                id="btn-go-to-quiz"
                className="btn btn-primary"
                style={{ width: "100%" }}
              >
                <Award size={16} />
                <span>Kerjakan Ujian Akhir</span>
              </Link>
            ) : (
              <button
                type="button"
                disabled
                id="btn-quiz-locked"
                className="btn btn-secondary"
                style={{ width: "100%", opacity: 0.65 }}
                title="Selesaikan 100% materi & Mini-Quiz modul untuk membuka Ujian Akhir"
              >
                <Lock size={15} />
                <span>Ujian Akhir (Terkunci)</span>
              </button>
            )}
            {certificateId && (
              <Link
                href={`/certificates/${certificateId}`}
                id="btn-view-certificate"
                className="btn btn-emerald"
                style={{ width: "100%" }}
              >
                <span>Lihat E-Sertifikat Saya</span>
              </Link>
            )}
          </div>
        )}
      </aside>

      <div className="player-main">
        {lockToast && <div className="alert-error">{lockToast}</div>}

        {/* LESSON STAGE */}
        {activeLesson && (
          <>
            <div className="course-tags" style={{ marginBottom: 12 }}>
              <span className="badge badge-navy">
                {activeLesson.type === "VIDEO" ? (
                  <PlayCircle size={12} />
                ) : activeLesson.type === "PPT" ? (
                  <Presentation size={12} />
                ) : (
                  <FileText size={12} />
                )}
                {activeLesson.type}
              </span>
              <span className="badge badge-neutral">
                Estimasi {activeLesson.durationMin} menit
              </span>
              {isCurrentLessonDone && (
                <span className="badge badge-emerald">
                  <CheckCircle2 size={12} /> Selesai Dipelajari
                </span>
              )}
            </div>

            <h1
              style={{
                fontFamily: "var(--font-serif)",
                fontSize: "1.9rem",
                lineHeight: 1.25,
                marginBottom: 20,
              }}
            >
              {activeLesson.title}
            </h1>

            {/* Video Player Embed */}
            {videoEmbed && (
              <div
                style={{
                  position: "relative",
                  width: "100%",
                  aspectRatio: "16 / 9",
                  borderRadius: "var(--radius-md)",
                  overflow: "hidden",
                  background: "#0B1220",
                  marginBottom: 22,
                  boxShadow: "var(--shadow-sm)",
                }}
              >
                <iframe
                  src={videoEmbed}
                  title={activeLesson.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  style={{ width: "100%", height: "100%", border: 0 }}
                />
              </div>
            )}

            {/* Embedded PPT / Google Slides Viewer */}
            {pptEmbed && (
              <div
                className="surface-card"
                style={{ padding: 0, overflow: "hidden", marginBottom: 22 }}
              >
                <div
                  style={{
                    padding: "12px 18px",
                    background: "var(--bg-canvas)",
                    borderBottom: "1px solid var(--border-subtle)",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    fontSize: "0.86rem",
                    fontWeight: 700,
                  }}
                >
                  <Presentation size={16} color="var(--brand-gold)" />
                  <span>Materi Presentasi (Slide PPT)</span>
                </div>
                <iframe
                  src={pptEmbed}
                  title={`Slide ${activeLesson.title}`}
                  style={{ width: "100%", aspectRatio: "16 / 9", border: 0, display: "block" }}
                  allowFullScreen
                />
              </div>
            )}

            {/* Downloadable Slide / Handout Attachment */}
            {activeLesson.attachmentName && (
              <div
                className="surface-card"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 16,
                  padding: "14px 18px",
                  marginBottom: 22,
                  background: "var(--bg-canvas)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <Presentation size={20} color="var(--brand-gold)" />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>
                      {activeLesson.attachmentName}
                    </div>
                    <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                      Handout Slide PPT &amp; ringkasan referensi peserta
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    const blob = new Blob([activeLesson.content], {
                      type: "text/plain;charset=utf-8",
                    });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `${activeLesson.attachmentName}.txt`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                >
                  <Download size={14} />
                  <span>Unduh Ringkasan</span>
                </button>
              </div>
            )}

            <div className="surface-card" style={{ padding: "28px 32px", marginBottom: 28 }}>
              <div className="lesson-prose">{renderFormattedContent(activeLesson.content)}</div>
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <button
                type="button"
                className="btn btn-secondary"
                disabled={activeIndex <= 0}
                onClick={() => setActive(orderedItems[activeIndex - 1])}
              >
                <ArrowLeft size={16} />
                <span>Sebelumnya</span>
              </button>

              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                {!isCurrentLessonDone && remainingSec > 0 && (
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      fontSize: "0.82rem",
                      color: "var(--ink-muted)",
                      fontFamily: "var(--font-mono)",
                    }}
                  >
                    <Clock size={14} /> Simak materi ({remainingSec} dtk)
                  </span>
                )}

                <button
                  type="button"
                  id="btn-complete-lesson"
                  className="btn btn-emerald"
                  disabled={saving || (!isCurrentLessonDone && remainingSec > 0)}
                  onClick={markCompleteAndContinue}
                >
                  <CheckCircle2 size={16} />
                  <span>
                    {saving
                      ? "Menyimpan..."
                      : !isCurrentLessonDone && remainingSec > 0
                        ? `Tunggu ${remainingSec} detik...`
                        : activeIndex < orderedItems.length - 1
                          ? "Tandai Selesai & Lanjut"
                          : "Tandai Materi Selesai"}
                  </span>
                </button>
              </div>
            </div>
          </>
        )}

        {/* INLINE MODULE MINI-QUIZ STAGE */}
        {activeModuleQuiz && (
          <div>
            <div className="course-tags" style={{ marginBottom: 10 }}>
              <span className="badge badge-gold">Mini-Quiz Gerbang Modul</span>
              <span className="badge badge-navy">Syarat Lulus ≥ {activeModuleQuiz.passingScore}%</span>
            </div>
            <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "1.85rem", marginBottom: 8 }}>
              {activeModuleQuiz.title}
            </h1>
            <p style={{ color: "var(--ink-secondary)", fontSize: "0.92rem", marginBottom: 22 }}>
              Lulus Mini-Quiz ini untuk membuka akses ke modul berikutnya (atau Ujian Akhir).
            </p>

            {mqError && <div className="alert-error">{mqError}</div>}

            {mqResult && (
              <div
                className="surface-card"
                style={{
                  marginBottom: 20,
                  borderColor: mqResult.passed ? "var(--brand-emerald)" : "var(--danger)",
                  background: mqResult.passed ? "var(--brand-emerald-soft)" : "var(--danger-soft)",
                }}
              >
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 14 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    {mqResult.passed ? (
                      <CheckCircle2 size={22} color="var(--brand-emerald)" />
                    ) : (
                      <XCircle size={22} color="var(--danger)" />
                    )}
                    <div>
                      <strong style={{ fontSize: "1.05rem" }}>
                        {mqResult.passed ? "Lulus Mini-Quiz! Tahap Berikutnya Terbuka." : "Belum Lulus Mini-Quiz"}
                      </strong>
                      <div style={{ fontSize: "0.86rem" }}>
                        Skor Anda: <strong style={{ fontFamily: "var(--font-mono)" }}>{mqResult.score}%</strong> (Minimal {mqResult.passingScore}%)
                      </div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    {mqResult.passed && activeIndex < orderedItems.length - 1 && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => setActive(orderedItems[activeIndex + 1])}
                      >
                        <span>Lanjut ke Modul Berikutnya</span>
                        <ArrowRight size={15} />
                      </button>
                    )}
                    {mqResult.passed && finalQuizUnlocked && (
                      <Link href={`/learn/${courseSlug}/quiz`} className="btn btn-primary btn-sm">
                        <span>Buka Ujian Akhir</span>
                        <ArrowRight size={15} />
                      </Link>
                    )}
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        setMqAnswers(Array(activeModuleQuiz.questions.length).fill(-1));
                        setMqResult(null);
                      }}
                    >
                      <RotateCcw size={14} /> Ulangi
                    </button>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={submitModuleQuiz}>
              {activeModuleQuiz.questions.map((q, qIdx) => {
                const detail = mqResult?.details[qIdx];
                return (
                  <div key={q.id} className="quiz-question-card">
                    <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--ink-muted)", marginBottom: 4 }}>
                      SOAL {qIdx + 1} DARI {activeModuleQuiz.questions.length}
                    </div>
                    <div style={{ fontWeight: 600, marginBottom: 10 }}>{q.prompt}</div>
                    {q.options.map((opt, optIdx) => {
                      const selected = mqAnswers[qIdx] === optIdx;
                      let stateClass = selected ? "selected" : "";
                      if (detail) {
                        if (optIdx === detail.correctIndex) stateClass = "correct";
                        else if (selected && !detail.isCorrect) stateClass = "incorrect";
                      }
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={Boolean(mqResult)}
                          className={`quiz-option ${stateClass}`}
                          onClick={() => {
                            const next = [...mqAnswers];
                            next[qIdx] = optIdx;
                            setMqAnswers(next);
                          }}
                        >
                          <span
                            style={{
                              width: 22,
                              height: 22,
                              borderRadius: 999,
                              border: "1px solid var(--border-strong)",
                              display: "grid",
                              placeItems: "center",
                              fontSize: "0.75rem",
                              fontFamily: "var(--font-mono)",
                              background: selected ? "var(--brand-navy)" : "#fff",
                              color: selected ? "#fff" : "var(--ink-secondary)",
                            }}
                          >
                            {String.fromCharCode(65 + optIdx)}
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                    {detail && (
                      <div
                        style={{
                          marginTop: 12,
                          padding: "10px 14px",
                          background: "var(--bg-canvas)",
                          borderRadius: "var(--radius-sm)",
                          fontSize: "0.84rem",
                          color: "var(--ink-secondary)",
                        }}
                      >
                        <strong>Pembahasan: </strong>
                        {detail.explanation}
                      </div>
                    )}
                  </div>
                );
              })}

              {!mqResult && (
                <button
                  type="submit"
                  id="btn-submit-module-quiz"
                  className="btn btn-primary btn-lg"
                  disabled={saving}
                >
                  <span>{saving ? "Menilai..." : "Kirim Jawaban Mini-Quiz"}</span>
                </button>
              )}
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
