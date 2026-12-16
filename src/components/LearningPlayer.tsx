"use client";

import { useState, useEffect, useMemo } from "react";
import { onTablistKeyDown } from "@/lib/a11y";
import Link from "next/link";
import {
  CheckCircle2,
  Circle,
  Lock,
  PlayCircle,
  FileText,
  Presentation,
  FileSpreadsheet,
  Award,
  ArrowLeft,
  Clock,
  ExternalLink,
} from "lucide-react";
import { toVideoEmbedUrl, toPptEmbedUrl, toExcelEmbedUrl, safeHttpsUrl } from "@/lib/embeds";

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
  excelUrl: string | null;
  excelLabel: string | null;
  attachmentName: string | null;
  /** True when media/content was withheld by the server because the lesson was still locked. */
  locked?: boolean;
  hasExcel?: boolean;
};

type LessonDetails = Pick<
  PlayerLesson,
  "content" | "videoUrl" | "pptUrl" | "excelUrl" | "excelLabel" | "attachmentName"
>;

export type PlayerModule = {
  id: string;
  title: string;
  order: number;
  lessons: PlayerLesson[];
};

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

type MediaTab = "video" | "ppt" | "excel" | "notes";

export function LearningPlayer({
  courseSlug,
  courseTitle,
  requireFinalQuiz,
  modules,
  initialCompletedLessonIds,
  initialUnlockedLessonIds,
  initialFinalQuizUnlocked,
  initialProgressPct,
  hasQuiz,
  initialCertificateId,
}: {
  courseSlug: string;
  courseTitle: string;
  requireFinalQuiz: boolean;
  modules: PlayerModule[];
  initialCompletedLessonIds: string[];
  initialUnlockedLessonIds: string[];
  initialFinalQuizUnlocked: boolean;
  initialProgressPct: number;
  hasQuiz: boolean;
  initialCertificateId: string | null;
}) {
  // Media & content of locked lessons are withheld by the server; they are fetched on unlock.
  const [lessonDetails, setLessonDetails] = useState<Record<string, LessonDetails>>({});

  const flatLessons = useMemo(
    () =>
      modules
        .flatMap((m) => m.lessons)
        .map((l) => (lessonDetails[l.id] ? { ...l, ...lessonDetails[l.id], locked: false } : l)),
    [modules, lessonDetails]
  );

  const [completedLessons, setCompletedLessons] = useState<string[]>(initialCompletedLessonIds);
  const [unlockedLessons, setUnlockedLessons] = useState<string[]>(initialUnlockedLessonIds);
  const [finalQuizUnlocked, setFinalQuizUnlocked] = useState<boolean>(initialFinalQuizUnlocked);
  const [progressPct, setProgressPct] = useState<number>(initialProgressPct);
  const [certificateId, setCertificateId] = useState<string | null>(initialCertificateId);

  const defaultLesson =
    flatLessons.find(
      (l) => initialUnlockedLessonIds.includes(l.id) && !initialCompletedLessonIds.includes(l.id)
    ) || flatLessons[0];

  const [activeId, setActiveId] = useState<string>(defaultLesson?.id || "");
  const [mediaTab, setMediaTab] = useState<MediaTab>("video");
  const [saving, setSaving] = useState(false);
  const [lockToast, setLockToast] = useState("");

  const activeIndex = flatLessons.findIndex((l) => l.id === activeId);
  const activeLesson = flatLessons[activeIndex] || flatLessons[0] || null;
  const isCurrentLessonDone = activeLesson ? completedLessons.includes(activeLesson.id) : false;

  const videoEmbed = activeLesson ? toVideoEmbedUrl(activeLesson.videoUrl) : null;
  const pptEmbed =
    activeLesson && activeLesson.pptUrl && !activeLesson.pptUrl.includes("1E-6Y8Z-sample")
      ? toPptEmbedUrl(activeLesson.pptUrl)
      : null;
  const excelEmbed = activeLesson ? toExcelEmbedUrl(activeLesson.excelUrl) : null;

  // Pick best default media tab when switching lessons
  useEffect(() => {
    if (!activeLesson) return;
    if (videoEmbed) setMediaTab("video");
    else if (pptEmbed) setMediaTab("ppt");
    else if (excelEmbed) setMediaTab("excel");
    else setMediaTab("notes");
  }, [activeLesson?.id, Boolean(videoEmbed), Boolean(pptEmbed), Boolean(excelEmbed)]);

  useEffect(() => {
    if (!activeLesson?.locked) return;
    if (!unlockedLessons.includes(activeLesson.id)) return;
    let cancelled = false;
    const id = activeLesson.id;
    fetch(`/api/lessons/${id}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("forbidden"))))
      .then((data) => {
        if (!cancelled && data.lesson) {
          setLessonDetails((prev) => ({ ...prev, [id]: data.lesson }));
        }
      })
      .catch(() => {
        if (!cancelled) setLockToast("Gagal memuat materi. Muat ulang halaman.");
      });
    return () => {
      cancelled = true;
    };
  }, [activeLesson?.id, activeLesson?.locked, unlockedLessons]);

  const [remainingSec, setRemainingSec] = useState<number>(0);

  useEffect(() => {
    if (!activeLesson || isCurrentLessonDone) {
      setRemainingSec(0);
      return;
    }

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
      if (typeof data.finalQuizUnlocked === "boolean") setFinalQuizUnlocked(data.finalQuizUnlocked);
      if (typeof data.progressPct === "number") setProgressPct(data.progressPct);
      if (data.certificateId) setCertificateId(data.certificateId);

      if (activeIndex >= 0 && activeIndex < flatLessons.length - 1) {
        setActiveId(flatLessons[activeIndex + 1].id);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="player-shell">
      <aside className="player-sidebar">
        <Link
          href={`/courses/${courseSlug}`}
          className="btn btn-ghost btn-sm"
          style={{ paddingLeft: 0, marginBottom: 12 }}
        >
          <ArrowLeft size={16} strokeWidth={1.5} />
          <span>Detail program</span>
        </Link>

        <h2 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: 12 }}>
          {courseTitle}
        </h2>

        <div style={{ marginBottom: 16 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: "0.8rem",
              color: "var(--ink-secondary)",
              marginBottom: 6,
            }}
          >
            <span>Progres Video &amp; PPT</span>
            <strong className="tabular" style={{ fontFamily: "var(--font-mono)" }}>
              {progressPct}%
            </strong>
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
                  const isActive = lesson.id === activeLesson?.id;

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
                        setActiveId(lesson.id);
                      }}
                      className={`lesson-nav-btn ${isActive ? "active" : ""}`}
                      style={{
                        opacity: unlocked ? 1 : 0.55,
                        cursor: unlocked ? "pointer" : "not-allowed",
                      }}
                    >
                      {done ? (
                        <CheckCircle2 size={16} strokeWidth={1.5} color="var(--brand-emerald)" style={{ flexShrink: 0, marginTop: 2 }} />
                      ) : unlocked ? (
                        <Circle size={16} strokeWidth={1.5} color="var(--brand-navy)" style={{ flexShrink: 0, marginTop: 2 }} />
                      ) : (
                        <Lock size={15} strokeWidth={1.5} color="var(--ink-muted)" style={{ flexShrink: 0, marginTop: 2 }} />
                      )}
                      <span style={{ flex: 1 }}>
                        <span style={{ display: "block" }}>{lesson.title}</span>
                        <span style={{ fontSize: "0.74rem", color: "var(--ink-muted)" }}>
                          {lesson.durationMin} mnt
                          {lesson.hasExcel ?? Boolean(lesson.excelUrl) ? " · +Excel" : ""}
                          {!unlocked ? " · Terkunci" : ""}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            marginTop: 24,
            paddingTop: 16,
            borderTop: "1px solid var(--border-subtle)",
            display: "flex",
            flexDirection: "column",
            gap: 8,
          }}
        >
          {certificateId && (
            <Link
              href={`/certificates/${certificateId}`}
              id="btn-view-certificate"
              className="btn btn-primary"
              style={{ width: "100%" }}
            >
              <Award size={16} strokeWidth={1.5} />
              <span>Lihat E-Sertifikat Saya</span>
            </Link>
          )}

          {hasQuiz && requireFinalQuiz && (
            finalQuizUnlocked ? (
              <Link
                href={`/learn/${courseSlug}/quiz`}
                id="btn-go-to-quiz"
                className="btn btn-secondary"
                style={{ width: "100%" }}
              >
                <Award size={16} strokeWidth={1.5} />
                <span>Kerjakan ujian akhir</span>
              </Link>
            ) : (
              <button
                type="button"
                disabled
                id="btn-quiz-locked"
                className="btn btn-secondary"
                style={{ width: "100%", opacity: 0.65 }}
              >
                <Lock size={15} strokeWidth={1.5} />
                <span>Ujian akhir (Terkunci)</span>
              </button>
            )
          )}
        </div>
      </aside>

      <div className="player-main">
        {lockToast && <div className="alert-error" role="alert">{lockToast}</div>}

        {activeLesson ? (
          <>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: "0.8rem", color: "var(--ink-muted)", marginBottom: 4 }}>
                  Materi {activeIndex + 1} dari {flatLessons.length} · Estimasi {activeLesson.durationMin} menit
                </div>
                <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "1.75rem", fontWeight: 500, lineHeight: 1.2 }}>
                  {activeLesson.title}
                </h1>
              </div>

              {isCurrentLessonDone && (
                <span className="badge badge-emerald">Selesai dipelajari</span>
              )}
            </div>

            {/* Video / PPT / Excel Add-On / Notes Switcher Tabs */}
            <div className="workspace-tabs" role="tablist" onKeyDown={onTablistKeyDown} style={{ marginBottom: 20 }}>
              <button
                type="button"
                role="tab"
                aria-selected={mediaTab === "video"}
                className={`workspace-tab ${mediaTab === "video" ? "active" : ""}`}
                onClick={() => setMediaTab("video")}
              >
                <PlayCircle size={16} strokeWidth={1.5} />
                <span>Video</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={mediaTab === "ppt"}
                className={`workspace-tab ${mediaTab === "ppt" ? "active" : ""}`}
                onClick={() => setMediaTab("ppt")}
              >
                <Presentation size={16} strokeWidth={1.5} />
                <span>Slide PPT</span>
              </button>

              {activeLesson.excelUrl && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={mediaTab === "excel"}
                  className={`workspace-tab ${mediaTab === "excel" ? "active" : ""}`}
                  onClick={() => setMediaTab("excel")}
                >
                  <FileSpreadsheet size={16} strokeWidth={1.5} />
                  <span>{activeLesson.excelLabel || "Add-On Excel"}</span>
                </button>
              )}

              <button
                type="button"
                role="tab"
                aria-selected={mediaTab === "notes"}
                className={`workspace-tab ${mediaTab === "notes" ? "active" : ""}`}
                onClick={() => setMediaTab("notes")}
              >
                <FileText size={16} strokeWidth={1.5} />
                <span>Ringkasan</span>
              </button>
            </div>

            {/* STAGE 1: VIDEO */}
            {mediaTab === "video" && (
              <div style={{ marginBottom: 24 }}>
                {videoEmbed ? (
                  <div
                    style={{
                      position: "relative",
                      width: "100%",
                      aspectRatio: "16 / 9",
                      borderRadius: "var(--radius-md)",
                      overflow: "hidden",
                      background: "#0B1220",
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
                ) : (
                  <div className="surface-card" style={{ textAlign: "center", padding: "40px 24px" }}>
                    <p style={{ fontWeight: 500, marginBottom: 6 }}>Video belum ditambahkan pada materi ini</p>
                    <p style={{ fontSize: "0.86rem", color: "var(--ink-muted)" }}>
                      Silakan buka tab Slide PPT atau Ringkasan, atau tempel link Video di Editor Kurikulum.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* STAGE 2: SLIDE PPT */}
            {mediaTab === "ppt" && (
              <div style={{ marginBottom: 24 }}>
                {pptEmbed ? (
                  <div className="surface-card" style={{ padding: 0, overflow: "hidden" }}>
                    <iframe
                      src={pptEmbed}
                      title={`Slide ${activeLesson.title}`}
                      style={{ width: "100%", aspectRatio: "16 / 9", border: 0, display: "block" }}
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <div className="surface-card" style={{ textAlign: "center", padding: "40px 24px" }}>
                    <p style={{ fontWeight: 500, marginBottom: 6 }}>Slide PPT belum ditautkan pada materi ini</p>
                    <p style={{ fontSize: "0.86rem", color: "var(--ink-muted)" }}>
                      Admin dapat menambahkan link Google Slides / PDF PPT melalui Editor Kurikulum.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* STAGE 3: EXCEL / TOOLKIT ADD-ON */}
            {mediaTab === "excel" && activeLesson.excelUrl && (
              <div style={{ marginBottom: 24 }}>
                <div
                  className="surface-card"
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    padding: "14px 18px",
                    marginBottom: 16,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <FileSpreadsheet size={18} strokeWidth={1.5} color="var(--brand-emerald)" />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: "0.92rem" }}>
                        {activeLesson.excelLabel || "Toolkit Excel / Kertas Kerja"}
                      </div>
                      <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                        Add-On pelengkap praktik analisis &amp; simulasi pasar modal
                      </div>
                    </div>
                  </div>
                  <a
                    href={safeHttpsUrl(activeLesson.excelUrl) ?? undefined}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-primary btn-sm"
                  >
                    <span>Buka / Salin File Excel</span>
                    <ExternalLink size={14} strokeWidth={1.5} />
                  </a>
                </div>

                {excelEmbed && (
                  <div className="surface-card" style={{ padding: 0, overflow: "hidden" }}>
                    <iframe
                      src={excelEmbed}
                      title={activeLesson.excelLabel || "Excel Add-On"}
                      style={{ width: "100%", height: 500, border: 0, display: "block" }}
                    />
                  </div>
                )}
              </div>
            )}

            {/* STAGE 4: RINGKASAN MATERI */}
            {mediaTab === "notes" && (
              <div className="surface-card" style={{ padding: "24px 28px", marginBottom: 24 }}>
                {activeLesson.locked ? (
                  <p style={{ color: "var(--ink-secondary)" }}>Memuat materi…</p>
                ) : (
                  <div className="lesson-prose">{renderFormattedContent(activeLesson.content)}</div>
                )}
              </div>
            )}

            {/* Bottom Sequential Controls */}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                paddingTop: 16,
                borderTop: "1px solid var(--border-subtle)",
              }}
            >
              <button
                type="button"
                className="btn btn-secondary"
                disabled={activeIndex <= 0}
                onClick={() => setActiveId(flatLessons[activeIndex - 1].id)}
              >
                <ArrowLeft size={16} strokeWidth={1.5} />
                <span>Materi sebelumnya</span>
              </button>

              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                {!isCurrentLessonDone && remainingSec > 0 && (
                  <span
                    className="tabular"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      fontSize: "0.82rem",
                      color: "var(--ink-muted)",
                      fontFamily: "var(--font-mono)",
                    }}
                  >
                    <Clock size={14} strokeWidth={1.5} /> Simak ({remainingSec} dtk)
                  </span>
                )}

                <button
                  type="button"
                  id="btn-complete-lesson"
                  className="btn btn-primary"
                  disabled={saving || (!isCurrentLessonDone && remainingSec > 0)}
                  onClick={markCompleteAndContinue}
                >
                  <CheckCircle2 size={16} strokeWidth={1.5} />
                  <span>
                    {saving
                      ? "Menyimpan..."
                      : !isCurrentLessonDone && remainingSec > 0
                        ? `Tunggu ${remainingSec} detik...`
                        : activeIndex < flatLessons.length - 1
                          ? "Tandai selesai & lanjut"
                          : "Selesaikan pelatihan"}
                  </span>
                </button>
              </div>
            </div>
          </>
        ) : (
          <p>Belum ada materi pada pelatihan ini.</p>
        )}
      </div>
    </div>
  );
}
