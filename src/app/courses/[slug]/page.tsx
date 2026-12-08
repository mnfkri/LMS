import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Clock,
  BookOpen,
  Award,
  FileText,
  PlayCircle,
  FileSpreadsheet,
  ArrowLeft,
  CheckCircle2,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { AUDIENCE_LABELS, LEVEL_LABELS } from "@/lib/format";
import { EnrollButton } from "@/components/EnrollButton";

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await getCurrentUser();

  const course = await prisma.course.findUnique({
    where: { slug },
    include: {
      instructor: { select: { name: true, organization: true } },
      modules: {
        orderBy: { order: "asc" },
        include: {
          lessons: { orderBy: { order: "asc" } },
        },
      },
      quiz: { include: { _count: { select: { questions: true } } } },
      _count: { select: { enrollments: true } },
    },
  });

  if (!course) notFound();

  const enrollment = user
    ? await prisma.enrollment.findUnique({
        where: { userId_courseId: { userId: user.id, courseId: course.id } },
      })
    : null;

  const totalLessons = course.modules.reduce((acc, m) => acc + m.lessons.length, 0);

  return (
    <div className="section">
      <div className="container">
        <Link
          href="/"
          className="btn btn-ghost btn-sm"
          style={{ marginBottom: 20, paddingLeft: 0 }}
        >
          <ArrowLeft size={16} />
          <span>Kembali ke Katalog</span>
        </Link>

        <div className="detail-layout">
          <div>
            <div className="course-tags" style={{ marginBottom: 14 }}>
              <span className="badge badge-navy">
                Segmen: {AUDIENCE_LABELS[course.audience] || course.audience}
              </span>
              <span className="badge badge-neutral">
                Level: {LEVEL_LABELS[course.level] || course.level}
              </span>
              <span className="badge badge-gold">{course.category}</span>
            </div>

            <h1
              style={{
                fontFamily: "var(--font-serif)",
                fontSize: "clamp(1.8rem, 3vw, 2.45rem)",
                lineHeight: 1.2,
                letterSpacing: "-0.02em",
                marginBottom: 14,
              }}
            >
              {course.title}
            </h1>

            <p style={{ fontSize: "1.05rem", color: "var(--ink-secondary)", marginBottom: 24 }}>
              {course.subtitle}
            </p>

            <div className="surface-card" style={{ marginBottom: 28 }}>
              <h2 style={{ fontSize: "1.1rem", marginBottom: 10 }}>Tentang Program Ini</h2>
              <p style={{ color: "var(--ink-secondary)", lineHeight: 1.75 }}>
                {course.description}
              </p>
              <div
                style={{
                  marginTop: 18,
                  paddingTop: 16,
                  borderTop: "1px solid var(--border-subtle)",
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 20,
                  fontSize: "0.88rem",
                  color: "var(--ink-secondary)",
                }}
              >
                <div>
                  <span style={{ color: "var(--ink-muted)" }}>Instruktur: </span>
                  <strong style={{ color: "var(--ink-primary)" }}>{course.instructor.name}</strong>
                  {course.instructor.organization ? ` (${course.instructor.organization})` : ""}
                </div>
                <div>
                  <span style={{ color: "var(--ink-muted)" }}>Peserta Terdaftar: </span>
                  <strong style={{ color: "var(--ink-primary)" }}>{course._count.enrollments}</strong>
                </div>
              </div>
            </div>

            <h2
              style={{
                fontFamily: "var(--font-serif)",
                fontSize: "1.4rem",
                marginBottom: 16,
              }}
            >
              Silabus Kurikulum ({course.modules.length} Modul · {totalLessons} Materi)
            </h2>

            {course.modules.map((mod) => (
              <div key={mod.id} className="syllabus-module">
                <div className="syllabus-module-head">
                  <div
                    style={{
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                      color: "var(--brand-emerald)",
                      marginBottom: 3,
                    }}
                  >
                    Modul {mod.order}
                  </div>
                  <div style={{ fontWeight: 700, fontSize: "1rem" }}>{mod.title}</div>
                  <div style={{ fontSize: "0.84rem", color: "var(--ink-muted)", marginTop: 2 }}>
                    {mod.description}
                  </div>
                </div>
                <div>
                  {mod.lessons.map((lesson) => (
                    <div key={lesson.id} className="syllabus-lesson-row">
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        {lesson.type === "VIDEO" ? (
                          <PlayCircle size={16} color="var(--brand-navy)" />
                        ) : lesson.type === "DOCUMENT" ? (
                          <FileSpreadsheet size={16} color="var(--brand-gold)" />
                        ) : (
                          <FileText size={16} color="var(--brand-emerald)" />
                        )}
                        <span>{lesson.title}</span>
                      </div>
                      <span
                        style={{
                          fontSize: "0.8rem",
                          color: "var(--ink-muted)",
                          fontFamily: "var(--font-mono)",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {lesson.durationMin} mnt
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {course.quiz && (
              <div className="surface-card" style={{ marginTop: 18 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                  <Award size={20} color="var(--brand-gold)" />
                  <h3 style={{ fontSize: "1rem" }}>{course.quiz.title}</h3>
                </div>
                <p style={{ fontSize: "0.88rem", color: "var(--ink-secondary)" }}>
                  {course.quiz._count.questions} soal pilihan ganda · Nilai kelulusan minimal{" "}
                  <strong>{course.quiz.passingScore}%</strong> · Sertifikat digital diterbitkan otomatis
                  setelah lulus.
                </p>
              </div>
            )}
          </div>

          <aside style={{ position: "sticky", top: 92 }}>
            <div className="surface-card" style={{ padding: 0, overflow: "hidden" }}>
              <img
                src={course.thumbnail}
                alt={course.title}
                style={{ width: "100%", aspectRatio: "16 / 9", objectFit: "cover" }}
              />
              <div style={{ padding: 22 }}>
                {enrollment && (
                  <div style={{ marginBottom: 16 }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "0.82rem",
                        marginBottom: 6,
                      }}
                    >
                      <span style={{ fontWeight: 600, color: "var(--brand-emerald)" }}>
                        Terdaftar · Progres Anda
                      </span>
                      <strong style={{ fontFamily: "var(--font-mono)" }}>
                        {enrollment.progressPct}%
                      </strong>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${enrollment.progressPct}%` }}
                      />
                    </div>
                  </div>
                )}

                <EnrollButton
                  slug={course.slug}
                  isLoggedIn={Boolean(user)}
                  isEnrolled={Boolean(enrollment)}
                />

                <div
                  style={{
                    marginTop: 20,
                    paddingTop: 18,
                    borderTop: "1px solid var(--border-subtle)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 11,
                    fontSize: "0.86rem",
                    color: "var(--ink-secondary)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                    <Clock size={16} color="var(--ink-muted)" />
                    <span>Estimasi durasi {course.durationHours} jam belajar</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                    <BookOpen size={16} color="var(--ink-muted)" />
                    <span>{totalLessons} materi (Video, Bacaan &amp; Lampiran)</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                    <CheckCircle2 size={16} color="var(--ink-muted)" />
                    <span>Ujian evaluasi dengan pembahasan otomatis</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                    <Award size={16} color="var(--ink-muted)" />
                    <span>Sertifikat Kelulusan Absolfin Academy</span>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
