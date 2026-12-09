import Link from "next/link";
import { ArrowRight, ShieldCheck, GraduationCap, Building2, CheckCircle2, Award } from "lucide-react";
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
              PT Salasa Inovasi Investama · Standar LSP IKEPAMI / BNSP &amp; OJK
            </p>
            <h1 className="hero-title">
              Pusat Pelatihan &amp; Sertifikasi Pasar Modal Profesional di Indonesia
            </h1>
            <p className="hero-desc">
              Absolfin mendampingi masyarakat umum, mahasiswa, dan korporasi meraih lisensi{" "}
              <strong>WMI, WPPE, WAPERD</strong> serta menguasai analisis saham &amp; portofolio
              melalui <strong>LMS Absolfin</strong> berstandar SKKNI No. 20 Tahun 2024.
            </p>
            <div className="hero-cta-row">
              <a href="#katalog" className="btn btn-primary btn-lg" id="hero-explore-btn">
                <span>Pilih &amp; Beli Pelatihan</span>
                <ArrowRight size={18} />
              </a>
              {user ? (
                <Link href="/dashboard" className="btn btn-emerald btn-lg" id="hero-dashboard-btn">
                  Buka Kelas LMS Saya
                </Link>
              ) : (
                <Link href="/login" className="btn btn-secondary btn-lg" id="hero-login-btn">
                  Masuk Akun / Google
                </Link>
              )}
            </div>

            <div className="hero-metrics">
              <div className="metric-item">
                <span className="metric-value">97.8%</span>
                <span className="metric-label">Tingkat Kelulusan Asesmen</span>
              </div>
              <div className="metric-item">
                <span className="metric-value">{courses.length}</span>
                <span className="metric-label">Program LMS Aktif</span>
              </div>
              <div className="metric-item">
                <span className="metric-value">{totalStudents + 450}+</span>
                <span className="metric-label">Alumni &amp; Peserta</span>
              </div>
              <div className="metric-item">
                <span className="metric-value">{totalCertificates}</span>
                <span className="metric-label">E-Sertifikat Digital</span>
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
                <div className="hero-visual-title">Terintegrasi: Website Resmi + Portal LMS</div>
                <div className="hero-visual-meta">
                  Video + Slide PPT + Kunci Urutan Materi + Mini-Quiz + E-Sertifikat
                </div>
              </div>
              <span className="badge badge-emerald">
                <Award size={12} /> SKKNI 2024
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Pillars from Project.zip */}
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
                <strong style={{ fontSize: "0.96rem" }}>Training Based on Competency</strong>
              </div>
              <p style={{ fontSize: "0.87rem", color: "var(--ink-secondary)" }}>
                Persiapan sertifikasi profesi pasar modal WMI, WPPE, WPPE-P, WAPERD, dan WPEE
                mengacu SKKNI &amp; LSP IKEPAMI / BNSP.
              </p>
            </div>
            <div className="surface-card" style={{ padding: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                <GraduationCap size={20} color="var(--brand-navy)" />
                <strong style={{ fontSize: "0.96rem" }}>Financial &amp; Investment</strong>
              </div>
              <p style={{ fontSize: "0.87rem", color: "var(--ink-secondary)" }}>
                Masterclass analisis fundamental &amp; valuasi saham, obligasi SBN, dan pengelolaan
                portofolio dengan tarif khusus mahasiswa &amp; KSPM.
              </p>
            </div>
            <div className="surface-card" style={{ padding: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                <Building2 size={20} color="var(--brand-gold)" />
                <strong style={{ fontSize: "0.96rem" }}>Corporate B2B &amp; Voucher</strong>
              </div>
              <p style={{ fontSize: "0.87rem", color: "var(--ink-secondary)" }}>
                Solusi In-House Training &amp; kode voucher korporat untuk perbankan, dana pensiun,
                asuransi, dan sekuritas.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Live LMS Course Catalog */}
      <section className="section" id="katalog">
        <div className="container">
          <div className="section-header">
            <div>
              <h2 className="section-title">Katalog Program Sertifikasi &amp; LMS</h2>
              <p className="section-subtitle">
                Pilih pelatihan, selesaikan pembayaran atau gunakan kode voucher kampus/korporat,
                dan akses materi Video + PPT secara berurutan di LMS Absolfin.
              </p>
            </div>
            <Link href="/lms" className="btn btn-secondary btn-sm">
              Buka Halaman Katalog Penuh
            </Link>
          </div>

          <CourseCatalog courses={catalogCourses} />
        </div>
      </section>

      {/* Corporate Clients Strip */}
      <section className="section" style={{ paddingTop: 12 }}>
        <div className="container">
          <div className="surface-card" style={{ padding: "24px 28px" }}>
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
                <h2 style={{ fontSize: "1.1rem", marginBottom: 2 }}>
                  Dipercaya Institusi Keuangan &amp; Korporasi Terkemuka
                </h2>
                <p style={{ fontSize: "0.85rem", color: "var(--ink-muted)" }}>
                  Legalitas resmi SK Kemenkumham RI No. AHU-003671.AH.01.30.tahun 2022
                </p>
              </div>
              <Link href="/corporate" className="btn btn-secondary btn-sm">
                Pelajari Solusi Korporat B2B
              </Link>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              {CORPORATE_CLIENTS.map((client) => (
                <span key={client} className="badge badge-neutral" style={{ padding: "6px 14px", fontSize: "0.82rem" }}>
                  <CheckCircle2 size={13} color="var(--brand-emerald)" /> {client}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
