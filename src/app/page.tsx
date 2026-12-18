import Link from "next/link";
import { ArrowRight, ShieldCheck, GraduationCap, Building2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getPublicCourses, getActiveTrainers, getPublicStats, getSiteStats } from "@/lib/catalog";
import { formatIdNumber, formatPercent } from "@/lib/site-stats";
import { getCurrentUser } from "@/lib/auth";
import { CourseCatalog, type CatalogCourse } from "@/components/CourseCatalog";
import { FacultyShowcase } from "@/components/FacultyShowcase";

const CORPORATE_CLIENTS = [
  { code: "BRI", name: "Bank BRI" },
  { code: "BNI", name: "BNI Life" },
  { code: "HKS", name: "Heksa Life" },
  { code: "BSM", name: "Bank Sumut" },
  { code: "DPM", name: "Dapen Mandiri" },
  { code: "DPP", name: "Dapen Pusri" },
  { code: "YKB", name: "YKP BNI" },
  { code: "YKP", name: "YKP Permata" },
];

export default async function HomePage() {
  const user = await getCurrentUser();

  // Public, visitor-independent data comes from a 5-minute cache; only the personal part hits the DB.
  const [courses, trainers, stats, siteStats, userEnrollments, pendingOrders] = await Promise.all([
    getPublicCourses(),
    getActiveTrainers(),
    getPublicStats(),
    getSiteStats(),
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
  const { totalStudents, totalCertificates } = stats;

  const progressMap = new Map(userEnrollments.map((e) => [e.courseId, e.progressPct]));
  const pendingSet = new Set(pendingOrders.map((o) => o.courseId));

  const catalogCourses: CatalogCourse[] = courses.map((c) => ({
    ...c,
    userProgressPct: progressMap.has(c.id) ? (progressMap.get(c.id) ?? 0) : null,
    hasPendingOrder: pendingSet.has(c.id),
  }));

  return (
    <>
      <section className="hero-section">
        <div className="container hero-grid">
          <div>
            <p className="hero-eyebrow">
              {siteStats.legalName} · Standar SKKNI 2024 &amp; LSP IKEPAMI
            </p>
            <h1 className="hero-title">
              Pelatihan dan sertifikasi pasar modal untuk umum, mahasiswa, dan korporat
            </h1>
            <p className="hero-desc">
              Kurikulum persiapan lisensi WMI, WPPE, WAPERD, serta analisis saham dan portofolio
              dengan akses video, slide PPT, add-on Excel, dan e-sertifikat resmi.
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
              src="/images/training-banksulteng.jpg"
              alt="Dokumentasi In-House Training Sertifikasi Treasury Absolfin"
              className="hero-visual-img"
            />
            <div className="hero-visual-caption">
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <img
                  src="/images/logo-mark.png"
                  alt="Absolfin"
                  style={{ width: 28, height: 28, objectFit: "contain", borderRadius: 6 }}
                />
                <div>
                  <div className="hero-visual-title">Absolfin Learning Hub</div>
                  <div className="hero-visual-meta">
                    Video, slide PPT, add-on Excel, dan e-sertifikat
                  </div>
                </div>
              </div>
              <span className="course-code-mono" style={{ fontSize: "0.78rem" }}>
                SKKNI 2024
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Trust statistics (admin-editable in Dashboard > Statistik situs) */}
      <section className="section" aria-label="Capaian Absolfin Academy" style={{ paddingBlock: 32 }}>
        <div className="container">
          <div className="hero-metrics" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 24 }}>
            <div className="metric-item">
              <span className="metric-value">{formatIdNumber(siteStats.alumniTotal)}+</span>
              <span className="metric-label">Alumni tersertifikasi</span>
            </div>
            <div className="metric-item">
              <span className="metric-value">{formatPercent(siteStats.passRate)}</span>
              <span className="metric-label">{siteStats.passRateLabel}</span>
              <span className="metric-label" style={{ color: "var(--success, #15803d)" }}>{siteStats.passRateNote}</span>
            </div>
            <div className="metric-item">
              <span className="metric-value">{siteStats.yearsExperience} thn</span>
              <span className="metric-label">Pengalaman pengajar</span>
            </div>
            <div className="metric-item">
              <span className="metric-value">{siteStats.partnerCount}</span>
              <span className="metric-label">Mitra korporasi</span>
            </div>
          </div>
          <ul style={{ listStyle: "none", padding: 0, margin: "24px 0 0", display: "flex", gap: 24, flexWrap: "wrap" }} aria-label="Kelulusan per program">
            {siteStats.programRates.map((r) => (
              <li key={r.code} style={{ minWidth: 160, flex: "1 1 160px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem" }}>
                  <span>{r.name}</span>
                  <strong>{formatPercent(r.rate)}</strong>
                </div>
                <div style={{ height: 6, background: "var(--border)", borderRadius: 3, marginTop: 4 }}>
                  <div style={{ width: `${r.rate}%`, height: "100%", background: "var(--brand-navy)", borderRadius: 3 }} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Catalog Section (Balanced 2x2 Grid with 4 unique editorial photos) */}
      <section className="section" id="katalog">
        <div className="container">
          <div className="section-header">
            <div>
              <h2 className="section-title">Katalog pelatihan &amp; sertifikasi</h2>
              <p className="section-subtitle">
                Pilih program, gunakan kode voucher kampus/korporat atau pembayaran, lalu belajar berurutan di LMS
              </p>
            </div>
            <Link href="/lms" className="btn btn-secondary btn-sm">
              Semua program
            </Link>
          </div>

          <CourseCatalog courses={catalogCourses} />
        </div>
      </section>

      {/* Deep Navy Editorial Contrast Band: Corporate B2B & Client Monogram Crests */}
      <section className="navy-band">
        <div className="container">
          <div className="navy-band-grid">
            <div>
              <div className="navy-eyebrow">Solusi Korporasi &amp; Galeri Investasi</div>
              <h2 className="navy-title">
                Satu invoice untuk tim perusahaan, dana pensiun, dan mahasiswa KSPM
              </h2>
              <p className="navy-desc">
                Aktifkan pelatihan massal dengan sistem kode voucher khusus dan pantau progres belajar peserta serta rekap e-sertifikat secara terpusat.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
                <Link href="/corporate" className="btn btn-on-navy">
                  <span>Pelajari solusi korporat</span>
                  <ArrowRight size={16} strokeWidth={1.5} />
                </Link>
                {user?.role === "ADMIN" && (
                  <Link href="/verify" className="btn btn-outline-navy">
                    Verifikasi sertifikat
                  </Link>
                )}
              </div>
            </div>

            <div>
              <div style={{ fontSize: "0.8rem", color: "rgba(255,255,255,0.68)", marginBottom: 12 }}>
                Dipercaya institusi keuangan &amp; korporasi Indonesia
              </div>
              <div className="client-crest-grid">
                {CORPORATE_CLIENTS.map((c) => (
                  <div key={c.name} className="client-crest">
                    <span className="client-crest-code">{c.code}</span>
                    <span className="client-crest-name">{c.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Compact Faculty & Pillars Section */}
      <section className="section">
        <div className="container">
          <FacultyShowcase trainers={trainers} />

          <div style={{ marginBottom: 32 }}>
            <div className="section-header" style={{ marginBottom: 16 }}>
              <div>
                <h2 className="section-title">Dokumentasi pelatihan &amp; in-house training</h2>
                <p className="section-subtitle">
                  Rekam jejak kelas korporat dan pembekalan sertifikasi bersama institusi keuangan Indonesia
                </p>
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                gap: 16,
              }}
            >
              <div className="surface-card" style={{ padding: 0, overflow: "hidden" }}>
                <img
                  src="/images/training-sumselbabel.jpg"
                  alt="In-House Learning Carbon Trading dan Keuangan Berkelanjutan Bank Sumsel Babel"
                  style={{ width: "100%", aspectRatio: "4 / 3", objectFit: "cover", display: "block" }}
                />
                <div style={{ padding: "12px 16px" }}>
                  <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>
                    In-House Learning · Carbon Trading
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)", marginTop: 2 }}>
                    Keuangan Berkelanjutan · Bank Sumsel Babel
                  </div>
                </div>
              </div>

              <div className="surface-card" style={{ padding: 0, overflow: "hidden" }}>
                <img
                  src="/images/training-banksulteng.jpg"
                  alt="In-House Training Pembekalan Ujian Sertifikasi Treasury Bank Sulteng"
                  style={{ width: "100%", aspectRatio: "4 / 3", objectFit: "cover", display: "block" }}
                />
                <div style={{ padding: "12px 16px" }}>
                  <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>
                    In-House Training · Sertifikasi Treasury
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)", marginTop: 2 }}>
                    Pembekalan Ujian Kompetensi · Bank Sulteng
                  </div>
                </div>
              </div>

              <div className="surface-card" style={{ padding: 0, overflow: "hidden" }}>
                <img
                  src="/images/training-workshop.jpg"
                  alt="Executive Workshop Pasar Modal dan Keuangan Korporat Absolfin"
                  style={{ width: "100%", aspectRatio: "4 / 3", objectFit: "cover", display: "block" }}
                />
                <div style={{ padding: "12px 16px" }}>
                  <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>
                    Executive Workshop · Pasar Modal
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)", marginTop: 2 }}>
                    Pelatihan Praktis &amp; Studi Kasus Korporat
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: 16,
            }}
          >
            <div className="surface-card" style={{ padding: 16, display: "flex", gap: 12, alignItems: "flex-start" }}>
              <ShieldCheck size={16} strokeWidth={1.5} color="var(--ink-muted)" style={{ marginTop: 3, flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: "0.88rem", fontWeight: 600 }}>Berstandar SKKNI &amp; BNSP</div>
                <div style={{ fontSize: "0.8rem", color: "var(--ink-secondary)" }}>Selaras uji kompetensi LSP IKEPAMI dan regulasi OJK</div>
              </div>
            </div>
            <div className="surface-card" style={{ padding: 16, display: "flex", gap: 12, alignItems: "flex-start" }}>
              <GraduationCap size={16} strokeWidth={1.5} color="var(--ink-muted)" style={{ marginTop: 3, flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: "0.88rem", fontWeight: 600 }}>Subsidi Mahasiswa &amp; Dosen</div>
                <div style={{ fontSize: "0.8rem", color: "var(--ink-secondary)" }}>Tarif khusus akademisi dan kode voucher KSPM</div>
              </div>
            </div>
            <div className="surface-card" style={{ padding: 16, display: "flex", gap: 12, alignItems: "flex-start" }}>
              <Building2 size={16} strokeWidth={1.5} color="var(--ink-muted)" style={{ marginTop: 3, flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: "0.88rem", fontWeight: 600 }}>Legalitas Resmi</div>
                <div style={{ fontSize: "0.8rem", color: "var(--ink-secondary)" }}>PT Salasa Inovasi Investama · AHU-003671.AH.01.30.2022</div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
