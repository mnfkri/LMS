import Link from "next/link";
import { redirect } from "next/navigation";
import { Award, ArrowRight, Download, BookOpen, CheckCircle2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { AUDIENCE_LABELS, LEVEL_LABELS, ROLE_LABELS, formatDateID } from "@/lib/format";
import { CreateCourseForm } from "@/components/CreateCourseForm";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const isStaff = user.role === "ADMIN" || user.role === "INSTRUCTOR";

  if (!isStaff) {
    // STUDENT PORTAL
    const [enrollments, certificates, attempts] = await Promise.all([
      prisma.enrollment.findMany({
        where: { userId: user.id },
        include: {
          course: {
            include: {
              modules: { include: { _count: { select: { lessons: true } } } },
            },
          },
        },
        orderBy: { enrolledAt: "desc" },
      }),
      prisma.certificate.findMany({
        where: { userId: user.id },
        include: { course: { select: { title: true, slug: true } } },
        orderBy: { issuedAt: "desc" },
      }),
      prisma.quizAttempt.findMany({
        where: { userId: user.id },
        include: { quiz: { select: { title: true } } },
        orderBy: { submittedAt: "desc" },
        take: 5,
      }),
    ]);

    const avgProgress =
      enrollments.length > 0
        ? Math.round(
            enrollments.reduce((acc, e) => acc + e.progressPct, 0) / enrollments.length
          )
        : 0;

    return (
      <div className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <p className="hero-eyebrow" style={{ marginBottom: 6 }}>
                Portal Peserta · {AUDIENCE_LABELS[user.segment] || user.segment}
              </p>
              <h1 className="section-title">Halo, {user.name}</h1>
              <p className="section-subtitle">
                {user.organization
                  ? `${user.organization} · Pantau progres kursus dan sertifikasi pasar modal Anda.`
                  : "Pantau progres kursus, nilai ujian, dan sertifikasi pasar modal Anda."}
              </p>
            </div>
            <Link href="/" className="btn btn-primary btn-sm">
              <BookOpen size={15} />
              <span>Jelajahi Katalog</span>
            </Link>
          </div>

          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">Kursus Diikuti</div>
              <div className="kpi-value">{enrollments.length}</div>
              <div className="kpi-sub">Program aktif terdaftar</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Rata-rata Progres</div>
              <div className="kpi-value">{avgProgress}%</div>
              <div className="kpi-sub">Penyelesaian materi</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Sertifikat Diraih</div>
              <div className="kpi-value">{certificates.length}</div>
              <div className="kpi-sub">Terverifikasi Absolfin</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Percobaan Ujian</div>
              <div className="kpi-value">{attempts.length}</div>
              <div className="kpi-sub">Riwayat evaluasi</div>
            </div>
          </div>

          <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "1.4rem", marginBottom: 16 }}>
            Kursus Saya
          </h2>

          {enrollments.length === 0 ? (
            <div className="surface-card" style={{ textAlign: "center", padding: "40px 20px", marginBottom: 32 }}>
              <p style={{ fontWeight: 600, marginBottom: 8 }}>Anda belum terdaftar pada kursus apa pun.</p>
              <Link href="/" className="btn btn-primary btn-sm">
                Pilih Program di Katalog
              </Link>
            </div>
          ) : (
            <div className="courses-grid" style={{ marginBottom: 36 }}>
              {enrollments.map((enr) => (
                <div key={enr.id} className="course-card">
                  <div className="course-thumb-wrap">
                    <img
                      src={enr.course.thumbnail}
                      alt={enr.course.title}
                      className="course-thumb"
                    />
                  </div>
                  <div className="course-body">
                    <div className="course-tags">
                      <span className="badge badge-navy">
                        {AUDIENCE_LABELS[enr.course.audience]}
                      </span>
                      <span className="badge badge-neutral">
                        {LEVEL_LABELS[enr.course.level]}
                      </span>
                      {enr.progressPct === 100 && (
                        <span className="badge badge-emerald">
                          <CheckCircle2 size={12} /> Selesai
                        </span>
                      )}
                    </div>
                    <h3 className="course-title">{enr.course.title}</h3>
                    <div style={{ margin: "12px 0 16px" }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: "0.8rem",
                          marginBottom: 6,
                        }}
                      >
                        <span style={{ color: "var(--ink-secondary)" }}>Progres</span>
                        <strong style={{ fontFamily: "var(--font-mono)" }}>
                          {enr.progressPct}%
                        </strong>
                      </div>
                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{ width: `${enr.progressPct}%` }}
                        />
                      </div>
                    </div>
                    <Link
                      href={`/learn/${enr.course.slug}`}
                      className="btn btn-primary btn-sm"
                      style={{ width: "100%", marginTop: "auto" }}
                    >
                      <span>{enr.progressPct === 100 ? "Review Materi & Ujian" : "Lanjutkan Belajar"}</span>
                      <ArrowRight size={15} />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}

          {certificates.length > 0 && (
            <div className="surface-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <h2 style={{ fontSize: "1.15rem" }}>Sertifikat Terbaru</h2>
                <Link href="/certificates" className="btn btn-ghost btn-sm">
                  Lihat Semua
                </Link>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>No. Sertifikat</th>
                      <th>Program</th>
                      <th>Nilai</th>
                      <th>Tanggal Terbit</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {certificates.map((cert) => (
                      <tr key={cert.id}>
                        <td style={{ fontFamily: "var(--font-mono)", fontWeight: 700 }}>
                          {cert.certificateNo}
                        </td>
                        <td>{cert.course.title}</td>
                        <td style={{ fontFamily: "var(--font-mono)", color: "var(--brand-emerald)", fontWeight: 700 }}>
                          {cert.score}%
                        </td>
                        <td>{formatDateID(cert.issuedAt)}</td>
                        <td>
                          <Link href={`/certificates/${cert.id}`} className="btn btn-secondary btn-sm">
                            <Award size={14} /> Buka
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ADMIN & INSTRUCTOR ANALYTICS + COURSE STUDIO
  const [students, courses, enrollments, attempts, certificates] = await Promise.all([
    prisma.user.findMany({ where: { role: "STUDENT" } }),
    prisma.course.findMany({
      include: {
        _count: { select: { enrollments: true, certificates: true } },
        enrollments: { select: { progressPct: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.enrollment.findMany({
      include: {
        user: { select: { name: true, email: true, segment: true, organization: true } },
        course: { select: { title: true, slug: true, level: true } },
      },
      orderBy: { enrolledAt: "desc" },
    }),
    prisma.quizAttempt.findMany(),
    prisma.certificate.findMany(),
  ]);

  const certMap = new Map(certificates.map((c) => [`${c.userId}_${c.courseId}`, c]));
  const avgProgress =
    enrollments.length > 0
      ? Math.round(
          enrollments.reduce((acc, e) => acc + e.progressPct, 0) / enrollments.length
        )
      : 0;
  const avgQuizScore =
    attempts.length > 0
      ? Math.round(attempts.reduce((acc, a) => acc + a.score, 0) / attempts.length)
      : 0;

  const segments = ["UMUM", "MAHASISWA", "KORPORAT"].map((seg) => {
    const segEnr = enrollments.filter((e) => e.user.segment === seg);
    const segAvg =
      segEnr.length > 0
        ? Math.round(segEnr.reduce((acc, e) => acc + e.progressPct, 0) / segEnr.length)
        : 0;
    const segCerts = segEnr.filter((e) => certMap.has(`${e.userId}_${e.courseId}`)).length;
    return {
      segment: seg,
      label: AUDIENCE_LABELS[seg],
      learners: students.filter((s) => s.segment === seg).length,
      enrollments: segEnr.length,
      avgProgress: segAvg,
      certificates: segCerts,
    };
  });

  return (
    <div className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <p className="hero-eyebrow" style={{ marginBottom: 6 }}>
              Panel {ROLE_LABELS[user.role]} · Absolfin Academy
            </p>
            <h1 className="section-title">Manajemen Kursus &amp; Analitik Peserta</h1>
            <p className="section-subtitle">
              Pantau keterlibatan peserta lintas segmen Umum, Mahasiswa, dan Korporat serta kelola kurikulum.
            </p>
          </div>

          <a
            href="/api/analytics/export"
            id="btn-export-csv"
            className="btn btn-secondary btn-sm"
          >
            <Download size={16} />
            <span>Ekspor Laporan CSV</span>
          </a>
        </div>

        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label">Total Peserta</div>
            <div className="kpi-value">{students.length}</div>
            <div className="kpi-sub">Umum, Mahasiswa &amp; Korporat</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Total Pendaftaran</div>
            <div className="kpi-value">{enrollments.length}</div>
            <div className="kpi-sub">Rata-rata progres {avgProgress}%</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Rata-rata Skor Ujian</div>
            <div className="kpi-value">{avgQuizScore}%</div>
            <div className="kpi-sub">Dari {attempts.length} pengerjaan ujian</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Sertifikat Diterbitkan</div>
            <div className="kpi-value">{certificates.length}</div>
            <div className="kpi-sub">Lulus standar kompetensi</div>
          </div>
        </div>

        <CreateCourseForm />

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
            gap: 20,
            marginBottom: 28,
          }}
        >
          <div className="surface-card">
            <h2 style={{ fontSize: "1.1rem", marginBottom: 14 }}>
              Analitik per Segmen Peserta
            </h2>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Segmen</th>
                    <th>Peserta</th>
                    <th>Progres</th>
                    <th>Sertifikat</th>
                  </tr>
                </thead>
                <tbody>
                  {segments.map((s) => (
                    <tr key={s.segment}>
                      <td>
                        <span className="badge badge-navy">{s.label}</span>
                      </td>
                      <td style={{ fontFamily: "var(--font-mono)" }}>{s.learners}</td>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <div className="progress-track" style={{ width: 80 }}>
                            <div
                              className="progress-fill"
                              style={{ width: `${s.avgProgress}%` }}
                            />
                          </div>
                          <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.8rem" }}>
                            {s.avgProgress}%
                          </span>
                        </div>
                      </td>
                      <td style={{ fontFamily: "var(--font-mono)", fontWeight: 700, color: "var(--brand-emerald)" }}>
                        {s.certificates}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="surface-card">
            <h2 style={{ fontSize: "1.1rem", marginBottom: 14 }}>
              Performa Kursus ({courses.length})
            </h2>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Program</th>
                    <th>Peserta</th>
                    <th>Lulus</th>
                  </tr>
                </thead>
                <tbody>
                  {courses.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <Link
                          href={`/courses/${c.slug}`}
                          style={{ fontWeight: 600, color: "var(--brand-navy)" }}
                        >
                          {c.title}
                        </Link>
                      </td>
                      <td style={{ fontFamily: "var(--font-mono)" }}>{c._count.enrollments}</td>
                      <td style={{ fontFamily: "var(--font-mono)", color: "var(--brand-emerald)", fontWeight: 700 }}>
                        {c._count.certificates}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="surface-card">
          <h2 style={{ fontSize: "1.15rem", marginBottom: 14 }}>
            Laporan Progres &amp; Sertifikasi Peserta
          </h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Nama Peserta</th>
                  <th>Segmen &amp; Instansi</th>
                  <th>Kursus</th>
                  <th>Progres</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {enrollments.map((enr) => {
                  const cert = certMap.get(`${enr.userId}_${enr.courseId}`);
                  return (
                    <tr key={enr.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{enr.user.name}</div>
                        <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                          {enr.user.email}
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-neutral" style={{ marginBottom: 3 }}>
                          {AUDIENCE_LABELS[enr.user.segment] || enr.user.segment}
                        </span>
                        <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                          {enr.user.organization || "-"}
                        </div>
                      </td>
                      <td>{enr.course.title}</td>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <div className="progress-track" style={{ width: 76 }}>
                            <div
                              className="progress-fill"
                              style={{ width: `${enr.progressPct}%` }}
                            />
                          </div>
                          <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.8rem" }}>
                            {enr.progressPct}%
                          </span>
                        </div>
                      </td>
                      <td>
                        {cert ? (
                          <Link
                            href={`/certificates/${cert.id}`}
                            className="badge badge-emerald"
                          >
                            <Award size={12} /> Lulus ({cert.score}%)
                          </Link>
                        ) : (
                          <span className="badge badge-gold">Sedang Belajar</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
