"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Circle,
  PlayCircle,
  FileText,
  FileSpreadsheet,
  Award,
  ArrowRight,
  ArrowLeft,
  Download,
} from "lucide-react";

type PlayerLesson = {
  id: string;
  title: string;
  order: number;
  type: string;
  durationMin: number;
  content: string;
  videoUrl: string | null;
  attachmentName: string | null;
};

type PlayerModule = {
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

export function LearningPlayer({
  courseSlug,
  courseTitle,
  modules,
  initialCompletedIds,
  hasQuiz,
  certificateId,
}: {
  courseSlug: string;
  courseTitle: string;
  modules: PlayerModule[];
  initialCompletedIds: string[];
  hasQuiz: boolean;
  certificateId: string | null;
}) {
  const flatLessons = modules.flatMap((m) => m.lessons);
  const firstIncomplete =
    flatLessons.find((l) => !initialCompletedIds.includes(l.id)) || flatLessons[0];

  const [activeId, setActiveId] = useState<string>(firstIncomplete?.id || "");
  const [completedIds, setCompletedIds] = useState<string[]>(initialCompletedIds);
  const [saving, setSaving] = useState(false);

  const activeIndex = flatLessons.findIndex((l) => l.id === activeId);
  const activeLesson = flatLessons[activeIndex] || flatLessons[0];
  const progressPct =
    flatLessons.length > 0
      ? Math.round((completedIds.length / flatLessons.length) * 100)
      : 0;

  async function markCompleteAndContinue() {
    if (!activeLesson) return;
    setSaving(true);
    try {
      const res = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId: activeLesson.id, completed: true }),
      });
      if (res.ok) {
        setCompletedIds((prev) =>
          prev.includes(activeLesson.id) ? prev : [...prev, activeLesson.id]
        );
        if (activeIndex < flatLessons.length - 1) {
          setActiveId(flatLessons[activeIndex + 1].id);
        }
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
          <ArrowLeft size={15} />
          <span>Detail Kursus</span>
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
            <span>Progres Materi</span>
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
                  fontSize: "0.73rem",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  color: "var(--ink-muted)",
                  marginBottom: 6,
                }}
              >
                Modul {mod.order} · {mod.title}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                {mod.lessons.map((lesson) => {
                  const done = completedIds.includes(lesson.id);
                  const isActive = lesson.id === activeLesson?.id;
                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      id={`lesson-nav-${lesson.id}`}
                      onClick={() => setActiveId(lesson.id)}
                      className={`lesson-nav-btn ${isActive ? "active" : ""}`}
                    >
                      {done ? (
                        <CheckCircle2
                          size={16}
                          color="var(--brand-emerald)"
                          style={{ flexShrink: 0, marginTop: 2 }}
                        />
                      ) : (
                        <Circle
                          size={16}
                          color="var(--ink-muted)"
                          style={{ flexShrink: 0, marginTop: 2 }}
                        />
                      )}
                      <span style={{ flex: 1 }}>
                        <span style={{ display: "block" }}>{lesson.title}</span>
                        <span
                          style={{
                            fontSize: "0.74rem",
                            color: "var(--ink-muted)",
                          }}
                        >
                          {lesson.type} · {lesson.durationMin} mnt
                        </span>
                      </span>
                    </button>
                  );
                })}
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
            <Link
              href={`/learn/${courseSlug}/quiz`}
              id="btn-go-to-quiz"
              className="btn btn-primary"
              style={{ width: "100%" }}
            >
              <Award size={16} />
              <span>Kerjakan Ujian Akhir</span>
            </Link>
            {certificateId && (
              <Link
                href={`/certificates/${certificateId}`}
                id="btn-view-certificate"
                className="btn btn-secondary"
                style={{ width: "100%" }}
              >
                <span>Lihat Sertifikat Saya</span>
              </Link>
            )}
          </div>
        )}
      </aside>

      <div className="player-main">
        {activeLesson ? (
          <>
            <div className="course-tags" style={{ marginBottom: 12 }}>
              <span className="badge badge-navy">
                {activeLesson.type === "VIDEO" ? (
                  <PlayCircle size={12} />
                ) : activeLesson.type === "DOCUMENT" ? (
                  <FileSpreadsheet size={12} />
                ) : (
                  <FileText size={12} />
                )}
                {activeLesson.type}
              </span>
              <span className="badge badge-neutral">
                Estimasi {activeLesson.durationMin} menit
              </span>
              {completedIds.includes(activeLesson.id) && (
                <span className="badge badge-emerald">
                  <CheckCircle2 size={12} /> Selesai Dipelajari
                </span>
              )}
            </div>

            <h1
              style={{
                fontFamily: "var(--font-serif)",
                fontSize: "1.95rem",
                lineHeight: 1.25,
                marginBottom: 22,
              }}
            >
              {activeLesson.title}
            </h1>

            {activeLesson.type === "VIDEO" && (
              <div className="video-stage">
                <PlayCircle size={46} />
                <div style={{ fontWeight: 700, fontSize: "1.05rem" }}>
                  Sesi Video Pembelajaran — {activeLesson.title}
                </div>
                <p style={{ fontSize: "0.88rem", opacity: 0.85, maxWidth: 480 }}>
                  Materi video terintegrasi dengan ringkasan poin kunci di bawah ini untuk
                  memudahkan review cepat sebelum ujian sertifikasi.
                </p>
              </div>
            )}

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
                  <FileSpreadsheet size={20} color="var(--brand-gold)" />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>
                      {activeLesson.attachmentName}
                    </div>
                    <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                      Lampiran lembar kerja &amp; panduan referensi peserta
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
                onClick={() => setActiveId(flatLessons[activeIndex - 1].id)}
              >
                <ArrowLeft size={16} />
                <span>Materi Sebelumnya</span>
              </button>

              <div style={{ display: "flex", gap: 10 }}>
                <button
                  type="button"
                  id="btn-complete-lesson"
                  className="btn btn-emerald"
                  disabled={saving}
                  onClick={markCompleteAndContinue}
                >
                  <CheckCircle2 size={16} />
                  <span>
                    {saving
                      ? "Menyimpan..."
                      : activeIndex < flatLessons.length - 1
                        ? "Tandai Selesai & Lanjut"
                        : "Tandai Materi Selesai"}
                  </span>
                </button>

                {activeIndex === flatLessons.length - 1 && hasQuiz && (
                  <Link href={`/learn/${courseSlug}/quiz`} className="btn btn-primary">
                    <span>Lanjut ke Ujian Akhir</span>
                    <ArrowRight size={16} />
                  </Link>
                )}
              </div>
            </div>
          </>
        ) : (
          <p>Belum ada materi pada kursus ini.</p>
        )}
      </div>
    </div>
  );
}
