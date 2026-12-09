import Link from "next/link";
import { ArrowRight, ShieldCheck, GraduationCap, Building2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { CourseCatalog, type CatalogCourse } from "@/components/CourseCatalog";

const CORPORATE_CLIENTS = [
  "Bank BRI",
  "BNI Life",
  "Heksa Life",
  "Bank Sumut",
  "Dapen Mandiri",
  "Dapen Pusri",
  "YKP BNI",
  "YKP Permata",
];

export default async function HomePage() {
  const user = await getCurrentUser();

  const [courses, totalStudents, totalCertificates, userEnrollments, pendingOrders] =
    await Promise.all([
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
      user
        ? prisma.order.findMany({
            where: { userId: user.id, status: "PENDING" },
            select: { courseId: true },
          })
        : Promise.resolve([]),
    ]);

  const progressMap = new Map(userEnrollments.map((e) => [e.courseId, e.progressPct]));
  const pendingSet = new Set(pendingOrders.map((o) => o.courseId));

  const catalogCourses: CatalogCourse[] = courses.map((c) => ({
    id: c.id,
    slug: c.slug,
    code: c.code,
    title: c.title,
    subtitle: c.subtitle,
    level: c.level,
    audience: c.audience,
    category: c.category,
    durationHours: c.durationHours,
    price: c.price,
    thumbnail: c.thumbnail,
    instructorName: c.instructor.name,
    lessonCount: c.modules.reduce((acc, m) => acc + m._count.lessons, 0),
    enrollmentCount: c._count.enrollments,
    userProgressPct: progressMap.has(c.id) ? (progressMap.get(c.id) ?? 0) : null,
    hasPendingOrder: pendingSet.has(c.id),
  }));

  return (
    <>
      <section className="hero-section">
        <div className="container hero-grid">
          <div>
            <p className="hero-eyebrow">
              PT Salasa Inovasi Investama · Standar SKKNI 2024 &amp; LSP IKEPAMI
            </p>
            <h1 className="hero-title">
              Pelatihan dan sertifikasi pasar modal untuk umum, mahasiswa, dan korporat
            </h1>
            <p className="hero-desc">
              Kurikulum persiapan lisensi WMI, WPPE, WAPERD, serta analisis saham dan portofolio
              dengan akses video, slide PPT, kuis berurutan, dan e-sertifikat resmi.
            </p>
            <div className="hero-cta-row">
              <a href="#katalog" className="btn btn-primary btn-lg" id="hero-explore-btn">
                <span>Lihat katalog pelatihan</span>
                <ArrowRight size={16} strokeWidth={1.5} />
              </a>
              {user ? (
                <Link href="/dashboard" className="btn btn-secondary btn-lg" id="hero-dashboard-btn">
                  Buka kelas saya
                </Link>
              ) : (
                <Link href="/login" className="btn btn-secondary btn-lg" id="hero-login-btn">
                  Masuk akun LMS
                </Link>
              )}
            </div>

            <div className="hero-metrics">
              <div className="metric-item">
                <span className="metric-value">{courses.length}</span>
                <span className="metric-label">Program aktif</span>
              </div>
              <div className="metric-item">
                <span className="metric-value">{totalStudents}</span>
                <span className="metric-label">Peserta terdaftar</span>
              </div>
              <div className="metric-item">
                <span className="metric-value">{totalCertificates}</span>
                <span className="metric-label">E-sertifikat terbit</span>
              </div>
            </div>
          </div>

          <div className="hero-visual-card">
            <img
              src="/images/course-pasar-modal.jpg"
              alt="Sesi pelatihan sertifikasi pasar modal Absolfin"
              className="hero-visual-img"
            />
            <div className="hero-visual-caption">
              <div>
                <div className="hero-visual-title">Ruang belajar berurutan Absolfin LMS</div>
                <div className="hero-visual-meta">
                  Video, slide PPT, mini-quiz modul, dan ujian akhir CBT
                </div>
              </div>
              <span className="course-code-mono" style={{ fontSize: "0.78rem" }}>
                SKKNI 2024
              </span>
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
              gap: 24,
            }}
          >
            <div className="surface-card" style={{ padding: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8, color: "var(--ink-secondary)" }}>
                <ShieldCheck size={16} strokeWidth={1.5} />
                <span style={{ fontSize: "0.94rem", fontWeight: 600, color: "var(--ink-primary)" }}>
                  Sertifikasi berbasis kompetensi
                </span>
              </div>
              <p style={{ fontSize: "0.875rem", color: "var(--ink-secondary)" }}>
                Persiapan lisensi WMI, WPPE, WPPE-P, WAPERD, dan WPEE selaras SKKNI dan LSP IKEPAMI / BNSP.
              </p>
            </div>
            <div className="surface-card" style={{ padding: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8, color: "var(--ink-secondary)" }}>
                <GraduationCap size={16} strokeWidth={1.5} />
                <span style={{ fontSize: "0.94rem", fontWeight: 600, color: "var(--ink-primary)" }}>
                  Jalur mahasiswa &amp; KSPM
                </span>
              </div>
              <p style={{ fontSize: "0.875rem", color: "var(--ink-secondary)" }}>
                Tarif subsidi mahasiswa dan kode voucher kampus untuk akselerasi karir di industri pasar modal.
              </p>
            </div>
            <div className="surface-card" style={{ padding: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8, color: "var(--ink-secondary)" }}>
                <Building2 size={16} strokeWidth={1.5} />
                <span style={{ fontSize: "0.94rem", fontWeight: 600, color: "var(--ink-primary)" }}>
                  In-house training &amp; voucher B2B
                </span>
              </div>
              <p style={{ fontSize: "0.875rem", color: "var(--ink-secondary)" }}>
                Pembelian massal satu invoice dengan kode voucher korporat serta laporan progres CSV terpusat.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="katalog">
        <div className="container">
          <div className="section-header">
            <div>
              <h2 className="section-title">Katalog pelatihan &amp; sertifikasi</h2>
              <p className="section-subtitle">
                Pilih program, selesaikan pembayaran atau gunakan kode voucher, lalu pelajari materi secara berurutan
              </p>
            </div>
            <Link href="/lms" className="btn btn-secondary btn-sm">
              Lihat semua program
            </Link>
          </div>

          <CourseCatalog courses={catalogCourses} />
        </div>
      </section>

      <section className="section" style={{ paddingTop: 16 }}>
        <div className="container">
          <div className="surface-card" style={{ padding: 24 }}>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 16,
                marginBottom: 16,
              }}
            >
              <div>
                <h2 style={{ fontSize: "1.05rem", fontWeight: 600, marginBottom: 4 }}>
                  Mitra pelatihan institusi &amp; korporasi
                </h2>
                <p style={{ fontSize: "0.84rem", color: "var(--ink-muted)" }}>
                  SK Kemenkumham RI No. AHU-003671.AH.01.30.tahun 2022
                </p>
              </div>
              <Link href="/corporate" className="btn btn-secondary btn-sm">
                Solusi korporat B2B
              </Link>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {CORPORATE_CLIENTS.map((client) => (
                <span key={client} className="badge badge-neutral" style={{ padding: "4px 12px", fontSize: "0.82rem" }}>
                  {client}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
