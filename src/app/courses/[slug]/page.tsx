import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Clock,
  BookOpen,
  Award,
  FileText,
  PlayCircle,
  Presentation,
  ArrowLeft,
  CheckCircle2,
  Lock,
  ArrowRight,
  ShoppingCart,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { AUDIENCE_LABELS, LEVEL_LABELS, formatRupiah, parsePricingTiers } from "@/lib/format";
import { eligibleTiers, activeVerification } from "@/lib/eligibility";
import { FreePreviewPanel } from "@/components/FreePreviewPanel";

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
          moduleQuiz: { include: { _count: { select: { questions: true } } } },
        },
      },
      quiz: { include: { _count: { select: { questions: true } } } },
      _count: { select: { enrollments: true } },
    },
  });

  if (!course) notFound();

  const isStaff = user?.role === "ADMIN" || user?.role === "INSTRUCTOR";
  if (!course.published && !isStaff) notFound();
  const [enrollment, pendingOrder] = user
    ? await Promise.all([
        prisma.enrollment.findUnique({
          where: { userId_courseId: { userId: user.id, courseId: course.id } },
        }),
        prisma.order.findFirst({
          where: { userId: user.id, courseId: course.id, status: "PENDING" },
        }),
      ])
    : [null, null];

  const isUnlocked = Boolean(enrollment) || isStaff;
  const allTiers = parsePricingTiers(course.pricingTiersJson, course.price);
  // Visitors only see the price lists they may actually buy.
  const tiers = eligibleTiers(allTiers, user);
  const lowestPrice = tiers.length > 0 ? Math.min(...tiers.map((t) => t.price)) : course.price;
  const verifiedAs = activeVerification(user);
  const totalLessons = course.modules.reduce((acc, m) => acc + m.lessons.length, 0);

  return (
    <div className="section">
      <div className="container">
        <Link
          href="/lms"
          className="btn btn-ghost btn-sm"
          style={{ marginBottom: 20, paddingLeft: 0 }}
        >
          <ArrowLeft size={16} />
          <span>Kembali ke Katalog LMS</span>
        </Link>

        <div className="detail-layout">
          <div>
            <div className="course-tags" style={{ marginBottom: 14 }}>
              {course.code && <span className="badge badge-gold">{course.code}</span>}
              <span className="badge badge-navy">
                Segmen: {AUDIENCE_LABELS[course.audience] || course.audience}
              </span>
              <span className="badge badge-neutral">
                Level: {LEVEL_LABELS[course.level] || course.level}
              </span>
              {isUnlocked ? (
                <span className="badge badge-emerald">Akses Terbuka</span>
              ) : (
                <span className="badge badge-neutral">
                  <Lock size={11} /> Perlu Pembelian / Voucher
                </span>
              )}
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
                </div>
                <div>
                  <span style={{ color: "var(--ink-muted)" }}>Masa Akses LMS: </span>
                  <strong style={{ color: "var(--ink-primary)" }}>{course.accessDays} hari</strong>
                </div>
              </div>
            </div>

            <h2
              style={{
                fontFamily: "var(--font-serif)",
                fontSize: "1.4rem",
                fontWeight: 500,
                marginBottom: 8,
              }}
            >
              Silabus berurutan ({course.modules.length} modul · {totalLessons} materi)
            </h2>
            <p style={{ fontSize: "0.86rem", color: "var(--ink-secondary)", marginBottom: 12 }}>
              Peserta wajib menyelesaikan setiap materi (Video &amp; Slide PPT) serta lulus Mini-Quiz modul secara berurutan sebelum membuka modul berikutnya.
            </p>

            {!isUnlocked && course.modules[0]?.lessons[0] && (
              <div style={{ marginBottom: 20 }}>
                <FreePreviewPanel
                  lessonTitle={course.modules[0].lessons[0].title}
                  videoUrl={course.modules[0].lessons[0].videoUrl}
                  content={course.modules[0].lessons[0].content}
                />
              </div>
            )}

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
                        {!isUnlocked ? (
                          <Lock size={15} color="var(--ink-muted)" />
                        ) : lesson.type === "VIDEO" ? (
                          <PlayCircle size={16} color="var(--brand-navy)" />
                        ) : lesson.type === "PPT" ? (
                          <Presentation size={16} color="var(--brand-gold)" />
                        ) : (
                          <FileText size={16} color="var(--brand-emerald)" />
                        )}
                        <span>{lesson.title}</span>
                      </div>
                      <span
                        style={{
                          fontSize: "0.78rem",
                          color: "var(--ink-muted)",
                          fontFamily: "var(--font-mono)",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {lesson.type} · {lesson.durationMin} mnt
                      </span>
                    </div>
                  ))}
                  {mod.moduleQuiz && (
                    <div className="syllabus-lesson-row" style={{ background: "var(--bg-canvas)" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <Award size={16} color="var(--brand-gold)" />
                        <span style={{ fontWeight: 600 }}>{mod.moduleQuiz.title}</span>
                      </div>
                      <span className="badge badge-gold">
                        Syarat Lulus ≥ {mod.moduleQuiz.passingScore}%
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <aside style={{ position: "sticky", top: 92 }}>
            <div className="surface-card" style={{ padding: 0, overflow: "hidden" }}>
              <img
                src={course.thumbnail}
                alt={course.title}
                style={{ width: "100%", aspectRatio: "16 / 9", objectFit: "cover" }}
              />
              <div style={{ padding: 22 }}>
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)", marginBottom: 2 }}>
                    Investasi Pelatihan
                  </div>
                  <div
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "1.45rem",
                      fontWeight: 800,
                      color: "var(--brand-navy)",
                    }}
                  >
                    {lowestPrice > 0 ? `Mulai ${formatRupiah(lowestPrice)}` : "Gratis"}
                  </div>
                  {tiers.length > 1 && (
                    <div style={{ fontSize: "0.78rem", color: "var(--brand-emerald)", marginTop: 2 }}>
                      {verifiedAs
                        ? `Harga ${verifiedAs === "DOSEN" ? "Dosen" : "Mahasiswa"} terverifikasi aktif · ${tiers.length} paket tersedia`
                        : `${tiers.length} paket tersedia · Harga Mahasiswa/Dosen untuk akun terverifikasi`}
                    </div>
                  )}
                </div>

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
                        Sudah Dibeli · Progres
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

                {isUnlocked ? (
                  <Link
                    href={`/learn/${course.slug}`}
                    id="btn-open-learning-room"
                    className="btn btn-emerald btn-lg"
                    style={{ width: "100%" }}
                  >
                    <span>Masuk Ruang Belajar</span>
                    <ArrowRight size={18} />
                  </Link>
                ) : pendingOrder ? (
                  <Link
                    href="/dashboard"
                    className="btn btn-secondary btn-lg"
                    style={{ width: "100%" }}
                  >
                    <span>Menunggu Konfirmasi ({pendingOrder.invoiceNo})</span>
                  </Link>
                ) : (
                  <Link
                    href={user ? `/checkout/${course.slug}` : "/login"}
                    id="btn-buy-course"
                    className="btn btn-primary btn-lg"
                    style={{ width: "100%" }}
                  >
                    <ShoppingCart size={18} />
                    <span>{user ? "Beli Pelatihan / Pakai Voucher" : "Masuk untuk Membeli"}</span>
                  </Link>
                )}

                <div
                  style={{
                    marginTop: 20,
                    paddingTop: 18,
                    borderTop: "1px solid var(--border-subtle)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                    fontSize: "0.85rem",
                    color: "var(--ink-secondary)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                    <Clock size={16} color="var(--ink-muted)" />
                    <span>Durasi {course.durationHours} jam · Akses {course.accessDays} hari</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                    <BookOpen size={16} color="var(--ink-muted)" />
                    <span>Video + Slide PPT + Ringkasan &amp; Mini-Quiz</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                    <CheckCircle2 size={16} color="var(--ink-muted)" />
                    <span>Alur belajar berurutan (anti-skip)</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                    <Award size={16} color="var(--ink-muted)" />
                    <span>E-Sertifikat Resmi PT Salasa Inovasi Investama</span>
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
