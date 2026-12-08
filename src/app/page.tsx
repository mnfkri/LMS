import Link from "next/link";
import { ArrowRight, ShieldCheck, GraduationCap, Building2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { CourseCatalog, type CatalogCourse } from "@/components/CourseCatalog";

export default async function HomePage() {
  const user = await getCurrentUser();

  const [courses, totalStudents, totalCertificates, userEnrollments] = await Promise.all([
    prisma.course.findMany({
      where: { published: true },
      include: {
        instructor: { select: { name: true } },
        modules: { include: { _count: { select: { lessons: true } } } },
        _count: { select: { enrollments: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.user.count({ where: { role: "STUDENT" } }),
    prisma.certificate.count(),
    user
      ? prisma.enrollment.findMany({
          where: { userId: user.id },
          select: { courseId: true, progressPct: true },
        })
      : Promise.resolve([]),
  ]);

  const progressMap = new Map(userEnrollments.map((e) => [e.courseId, e.progressPct]));

  const catalogCourses: CatalogCourse[] = courses.map((c) => ({
    id: c.id,
    slug: c.slug,
    title: c.title,
    subtitle: c.subtitle,
    level: c.level,
    audience: c.audience,
    category: c.category,
    durationHours: c.durationHours,
    thumbnail: c.thumbnail,
    instructorName: c.instructor.name,
    lessonCount: c.modules.reduce((acc, m) => acc + m._count.lessons, 0),
    enrollmentCount: c._count.enrollments,
    userProgressPct: progressMap.has(c.id) ? (progressMap.get(c.id) ?? 0) : null,
  }));

  return (
    <>
      <section className="hero-section">
        <div className="container hero-grid">
          <div>
            <p className="hero-eyebrow">Absolfin Capital Market Academy</p>
            <h1 className="hero-title">
              Pelatihan Pasar Modal Terstruktur untuk Umum, Mahasiswa &amp; Korporat
            </h1>
            <p className="hero-desc">
              Bangun kompetensi investasi, analisis fundamental emiten, hingga tata kelola
              portofolio institusi dengan kurikulum berbasis praktik Bursa Efek Indonesia,
              ujian terstandar, dan sertifikat digital terverifikasi.
            </p>
            <div className="hero-cta-row">
              <a href="#katalog" className="btn btn-primary btn-lg" id="hero-explore-btn">
                <span>Jelajahi Katalog Kursus</span>
                <ArrowRight size={18} />
              </a>
              {user ? (
                <Link href="/dashboard" className="btn btn-secondary btn-lg" id="hero-dashboard-btn">
                  Buka Portal Saya
                </Link>
              ) : (
                <Link href="/login" className="btn btn-secondary btn-lg" id="hero-login-btn">
                  Masuk / Demo Akun
                </Link>
              )}
            </div>

            <div className="hero-metrics">
              <div className="metric-item">
                <span className="metric-value">{courses.length}</span>
                <span className="metric-label">Program Kurikulum Aktif</span>
              </div>
              <div className="metric-item">
                <span className="metric-value">{totalStudents}+</span>
                <span className="metric-label">Peserta Terdaftar</span>
              </div>
              <div className="metric-item">
                <span className="metric-value">{totalCertificates}</span>
                <span className="metric-label">Sertifikat Diterbitkan</span>
              </div>
            </div>
          </div>

          <div className="hero-visual-card">
            <img
              src="/images/course-pasar-modal.jpg"
              alt="Sesi pelatihan pasar modal Absolfin Academy"
              className="hero-visual-img"
            />
            <div className="hero-visual-caption">
              <div>
                <div className="hero-visual-title">Kurikulum Berbasis Praktik BEI &amp; OJK</div>
                <div className="hero-visual-meta">
                  Video, Modul Bacaan, Ujian Otomatis &amp; Sertifikat Resmi
                </div>
              </div>
              <span className="badge badge-emerald">Tersertifikasi</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingBottom: 16 }}>
        <div className="container">
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: 18,
            }}
          >
            <div className="surface-card" style={{ padding: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                <ShieldCheck size={20} color="var(--brand-emerald)" />
                <strong style={{ fontSize: "0.96rem" }}>Jalur Umum &amp; Investor Ritel</strong>
              </div>
              <p style={{ fontSize: "0.87rem", color: "var(--ink-secondary)" }}>
                Fondasi literasi pasar modal, mekanisme transaksi BEI, hingga mitigasi risiko investasi.
              </p>
            </div>
            <div className="surface-card" style={{ padding: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                <GraduationCap size={20} color="var(--brand-navy)" />
                <strong style={{ fontSize: "0.96rem" }}>Jalur Mahasiswa &amp; Galeri Investasi</strong>
              </div>
              <p style={{ fontSize: "0.87rem", color: "var(--ink-secondary)" }}>
                Bedah laporan keuangan, rasio valuasi PER/PBV/ROE, dan persiapan sertifikasi riset ekuitas.
              </p>
            </div>
            <div className="surface-card" style={{ padding: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                <Building2 size={20} color="var(--brand-gold)" />
                <strong style={{ fontSize: "0.96rem" }}>Jalur Korporat &amp; Treasury</strong>
              </div>
              <p style={{ fontSize: "0.87rem", color: "var(--ink-secondary)" }}>
                Penyusunan IPS, manajemen risiko portofolio institusi, GCG, dan kepatuhan regulasi OJK.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="katalog">
        <div className="container">
          <div className="section-header">
            <div>
              <h2 className="section-title">Katalog Program Pelatihan</h2>
              <p className="section-subtitle">
                Pilih program yang sesuai dengan latar belakang dan tingkat penguasaan pasar modal Anda.
              </p>
            </div>
          </div>

          <CourseCatalog courses={catalogCourses} />
        </div>
      </section>
    </>
  );
}
