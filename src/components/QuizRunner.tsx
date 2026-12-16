"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Award, CheckCircle2, XCircle, RotateCcw, ArrowLeft, Timer } from "lucide-react";

type QuizQuestionItem = {
  id: string;
  order: number;
  prompt: string;
  options: string[];
};

type SubmissionResult = {
  score: number;
  passed: boolean;
  passingScore: number;
  correctCount: number;
  totalQuestions: number;
  details: Array<{
    questionId: string;
    selected: number;
    correctIndex?: number;
    isCorrect: boolean;
    explanation?: string;
  }>;
  certificate: { id: string; certificateNo: string } | null;
};

export function QuizRunner({
  courseId,
  courseSlug,
  quizTitle,
  passingScore,
  timeLimitMin,
  questions,
}: {
  courseId: string;
  courseSlug: string;
  quizTitle: string;
  passingScore: number;
  timeLimitMin: number;
  questions: QuizQuestionItem[];
}) {
  const [answers, setAnswers] = useState<number[]>(Array(questions.length).fill(-1));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<SubmissionResult | null>(null);

  const allAnswered = answers.every((a) => a >= 0);

  // Server-side exam clock (POST /api/quiz/[id]/start). The browser only mirrors it.
  const [started, setStarted] = useState(false);
  const [starting, setStarting] = useState(false);
  const [remainingSec, setRemainingSec] = useState<number | null>(null);
  const deadlineRef = useRef<number | null>(null);
  const answersRef = useRef(answers);
  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  async function handleStart() {
    setError("");
    setStarting(true);
    try {
      const res = await fetch(`/api/quiz/${courseId}/start`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal memulai ujian.");
        return;
      }
      if (data.timeLimitMin > 0) {
        const skew = new Date(data.serverNow).getTime() - Date.now();
        deadlineRef.current = new Date(data.startedAt).getTime() + data.timeLimitMin * 60_000 - skew;
        setRemainingSec(Math.max(0, Math.round((deadlineRef.current - Date.now()) / 1000)));
      } else {
        deadlineRef.current = null;
        setRemainingSec(null);
      }
      setStarted(true);
    } catch {
      setError("Koneksi terganggu. Silakan coba lagi.");
    } finally {
      setStarting(false);
    }
  }

  async function submitAnswers(auto: boolean) {
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch(`/api/quiz/${courseId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: answersRef.current }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal memproses ujian.");
        if (auto || res.status === 403) setStarted(false);
      } else {
        setResult(data);
        setStarted(false);
      }
    } catch {
      setError("Koneksi terganggu. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  useEffect(() => {
    if (!started || deadlineRef.current === null || result) return;
    const timer = setInterval(() => {
      const left = Math.max(0, Math.round(((deadlineRef.current as number) - Date.now()) / 1000));
      setRemainingSec(left);
      if (left <= 0) {
        clearInterval(timer);
        void submitAnswers(true); // time is up: send what has been answered
      }
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, result]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!allAnswered) {
      setError("Harap jawab seluruh pertanyaan sebelum mengirim ujian.");
      return;
    }
    await submitAnswers(false);
  }

  function handleRetry() {
    setAnswers(Array(questions.length).fill(-1));
    setResult(null);
    setError("");
    setStarted(false); // a new attempt needs a fresh server-side start
  }

  return (
    <div style={{ maxWidth: 820, margin: "0 auto" }}>
      <Link
        href={`/learn/${courseSlug}`}
        className="btn btn-ghost btn-sm"
        style={{ paddingLeft: 0, marginBottom: 16 }}
      >
        <ArrowLeft size={16} />
        <span>Kembali ke Ruang Belajar</span>
      </Link>

      <div className="surface-card" style={{ marginBottom: 24 }}>
        <div className="course-tags" style={{ marginBottom: 10 }}>
          <span className="badge badge-navy">{questions.length} Pertanyaan</span>
          <span className="badge badge-gold">Nilai Lulus ≥ {passingScore}%</span>
          <span className="badge badge-neutral">Estimasi {timeLimitMin} menit</span>
        </div>
        <h1
          style={{
            fontFamily: "var(--font-serif)",
            fontSize: "1.85rem",
            marginBottom: 6,
          }}
        >
          {quizTitle}
        </h1>
        <p style={{ color: "var(--ink-secondary)", fontSize: "0.92rem" }}>
          Penilaian dilakukan secara otomatis. Jika mencapai nilai kelulusan minimal,
          sertifikat digital Absolfin Academy akan langsung diterbitkan.
        </p>
      </div>

      {result && (
        <div
          className="surface-card"
          style={{
            marginBottom: 24,
            borderColor: result.passed ? "var(--brand-emerald)" : "var(--danger)",
            background: result.passed ? "var(--brand-emerald-soft)" : "var(--danger-soft)",
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 16,
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                {result.passed ? (
                  <CheckCircle2 size={22} color="var(--brand-emerald)" />
                ) : (
                  <XCircle size={22} color="var(--danger)" />
                )}
                <h2 style={{ fontSize: "1.2rem", fontWeight: 500 }}>
                  {result.passed
                    ? "Lulus ujian sertifikasi"
                    : "Belum mencapai nilai kelulusan"}
                </h2>
              </div>
              <p style={{ fontSize: "0.92rem", color: "var(--ink-primary)" }}>
                Skor Anda:{" "}
                <strong style={{ fontFamily: "var(--font-mono)", fontSize: "1.05rem" }}>
                  {result.score}%
                </strong>{" "}
                ({result.correctCount} dari {result.totalQuestions} jawaban benar · Minimal{" "}
                {result.passingScore}%)
              </p>
            </div>

            {!result.passed && (
              <p style={{ fontSize: "0.84rem", color: "var(--ink-secondary)", flexBasis: "100%" }}>
                Pembahasan dan kunci jawaban tampil setelah Anda lulus. Pelajari kembali materi, lalu ulangi ujian.
              </p>
            )}
            <div style={{ display: "flex", gap: 10 }}>
              {result.certificate && (
                <Link
                  href={`/certificates/${result.certificate.id}`}
                  id="btn-open-issued-cert"
                  className="btn btn-primary"
                >
                  <Award size={16} />
                  <span>Buka Sertifikat ({result.certificate.certificateNo})</span>
                </Link>
              )}
              <button
                type="button"
                onClick={handleRetry}
                className="btn btn-secondary"
              >
                <RotateCcw size={15} />
                <span>Ulangi Ujian</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {error && <div className="alert-error" role="alert">{error}</div>}

      {!started && !result && (
        <div className="surface-card" style={{ textAlign: "center", padding: 32 }}>
          <p style={{ color: "var(--ink-secondary)", marginBottom: 16, fontSize: "0.92rem" }}>
            Waktu pengerjaan {timeLimitMin} menit dihitung oleh server sejak tombol di bawah ditekan,
            dan tetap berjalan meski halaman dimuat ulang. Maksimal 5 kali percobaan.
          </p>
          <button
            type="button"
            id="btn-start-quiz"
            className="btn btn-primary btn-lg"
            onClick={handleStart}
            disabled={starting}
          >
            <Timer size={18} />
            <span>{starting ? "Memulai..." : "Mulai ujian"}</span>
          </button>
        </div>
      )}

      {started && remainingSec !== null && !result && (
        <div
          role="timer"
          aria-live="off"
          className="badge badge-gold"
          style={{ position: "sticky", top: 72, zIndex: 5, marginBottom: 12, fontFamily: "var(--font-mono)" }}
        >
          <Timer size={14} /> Sisa waktu {String(Math.floor(remainingSec / 60)).padStart(2, "0")}:
          {String(remainingSec % 60).padStart(2, "0")}
        </div>
      )}

      {(started || result) && (
      <form onSubmit={handleSubmit}>
        {questions.map((q, qIdx) => {
          const detail = result?.details[qIdx];
          return (
            <div key={q.id} className="quiz-question-card">
              <div
                style={{
                  fontSize: "0.78rem",
                  fontWeight: 700,
                  color: "var(--ink-muted)",
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  marginBottom: 6,
                }}
              >
                Pertanyaan {qIdx + 1} dari {questions.length}
              </div>
              <div style={{ fontWeight: 600, fontSize: "1rem", marginBottom: 12 }}>
                {q.prompt}
              </div>

              <div>
                {q.options.map((opt, optIdx) => {
                  const selected = answers[qIdx] === optIdx;
                  let stateClass = selected ? "selected" : "";
                  if (detail) {
                    if (typeof detail.correctIndex === "number" && optIdx === detail.correctIndex) {
                      stateClass = "correct";
                    } else if (selected && !detail.isCorrect) {
                      stateClass = "incorrect";
                    } else if (selected && detail.isCorrect) {
                      stateClass = "correct";
                    }
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={Boolean(result)}
                      id={`quiz-q${qIdx}-opt${optIdx}`}
                      aria-pressed={selected}
                      className={`quiz-option ${stateClass}`}
                      onClick={() => {
                        const next = [...answers];
                        next[qIdx] = optIdx;
                        setAnswers(next);
                      }}
                    >
                      <span
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 999,
                          border: "1px solid var(--border-strong)",
                          display: "grid",
                          placeItems: "center",
                          fontSize: "0.78rem",
                          fontFamily: "var(--font-mono)",
                          flexShrink: 0,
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
              </div>

              {detail && detail.explanation && (
                <div
                  style={{
                    marginTop: 14,
                    padding: "11px 14px",
                    borderRadius: "var(--radius-sm)",
                    background: "var(--bg-canvas)",
                    fontSize: "0.86rem",
                    color: "var(--ink-secondary)",
                  }}
                >
                  <strong style={{ color: "var(--ink-primary)" }}>Pembahasan: </strong>
                  {detail.explanation}
                </div>
              )}
              {detail && !detail.explanation && !detail.isCorrect && (
                <div
                  style={{
                    marginTop: 12,
                    fontSize: "0.82rem",
                    color: "var(--ink-muted)",
                  }}
                >
                  Jawaban belum tepat. Pelajari kembali materi terkait — pembahasan lengkap tampil setelah lulus ujian.
                </div>
              )}
            </div>
          );
        })}

        {!result && (
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 20 }}>
            <button
              type="submit"
              id="btn-submit-quiz"
              className="btn btn-primary btn-lg"
              disabled={submitting}
            >
              <span>{submitting ? "Menilai Jawaban..." : "Kirim Jawaban & Lihat Skor"}</span>
            </button>
          </div>
        )}
      </form>
      )}
    </div>
  );
}
