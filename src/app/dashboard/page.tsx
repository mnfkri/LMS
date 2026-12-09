import Link from "next/link";
import { redirect } from "next/navigation";
import { Award, ArrowRight, Download, BookOpen, CheckCircle2, Clock } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  AUDIENCE_LABELS,
  LEVEL_LABELS,
  ROLE_LABELS,
  formatDateID,
  formatRupiah,
} from "@/lib/format";
import { CreateCourseForm } from "@/components/CreateCourseForm";
import { AdminOrderConfirmButton } from "@/components/AdminOrderConfirmButton";
import { VoucherManager } from "@/components/VoucherManager";
import { ProofPreviewModal } from "@/components/ProofPreviewModal";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const isStaff = user.role === "ADMIN" || user.role === "INSTRUCTOR";

  if (!isStaff) {
    // STUDENT PORTAL
    const [enrollments, orders, certificates] = await Promise.all([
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
      prisma.order.findMany({
        where: { userId: user.id },
        include: { course: { select: { title: true, slug: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.certificate.findMany({
        where: { userId: user.id },
        include: { course: { select: { title: true, slug: true } } },
        orderBy: { issuedAt: "desc" },
      }),
    ]);

    const avgProgress =
      enrollments.length > 0
        ? Math.round(
            enrollments.reduce((acc, e) => acc + e.progressPct, 0) / enrollments.length
          )
        : 0;
    const pendingCount = orders.filter((o) => o.status === "PENDING").length;

    return (
      <div className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <p className="hero-eyebrow" style={{ marginBottom: 8 }}>
                {user.name} · {AUDIENCE_LABELS[user.segment] || user.segment}
              </p>
              <h1 className="section-title">Kelas &amp; progres belajar</h1>
              <p className="section-subtitle">
                {user.organization
                  ? `${user.organization} · Daftar pelatihan aktif, riwayat pesanan, dan e-sertifikat`
                  : "Daftar pelatihan aktif, riwayat pesanan, dan e-sertifikat"}
              </p>
            </div>
            <Link href="/lms" className="btn btn-primary btn-sm">
              <BookOpen size={15} />
              <span>Beli Pelatihan Lain</span>
            </Link>
          </div>

          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">Kelas Terbuka</div>
              <div className="kpi-value">{enrollments.length}</div>
              <div className="kpi-sub">Sudah dibeli / aktif</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Rata-rata Progres</div>
              <div className="kpi-value">{avgProgress}%</div>
              <div className="kpi-sub">Materi &amp; Mini-Quiz</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Menunggu Konfirmasi</div>
              <div className="kpi-value">{pendingCount}</div>
              <div className="kpi-sub">Pesanan transfer manual</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">E-Sertifikat</div>
              <div className="kpi-value">{certificates.length}</div>
              <div className="kpi-sub">Terverifikasi Absolfin</div>
            </div>
          </div>

          <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "1.4rem", marginBottom: 16 }}>
            Kelas Saya (Akses Terbuka)
          </h2>

          {enrollments.length === 0 ? (
            <div className="surface-card" style={{ textAlign: "center", padding: "40px 20px", marginBottom: 32 }}>
              <p style={{ fontWeight: 600, marginBottom: 8 }}>
                Anda belum memiliki pelatihan yang aktif.
              </p>
              <p style={{ fontSize: "0.88rem", color: "var(--ink-secondary)", marginBottom: 16 }}>
                Pilih program di katalog dan gunakan kode voucher atau pembayaran untuk membuka akses LMS.
              </p>
              <Link href="/lms" className="btn btn-primary btn-sm">
                Buka Katalog Pelatihan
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
                      {enr.course.code && <span className="badge badge-gold">{enr.course.code}</span>}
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
                    {enr.expiresAt && (
                      <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)", marginBottom: 4 }}>
                        Akses aktif s.d. {formatDateID(enr.expiresAt)}
                      </div>
                    )}
                    <div style={{ margin: "12px 0 16px" }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: "0.8rem",
                          marginBottom: 6,
                        }}
                      >
                        <span style={{ color: "var(--ink-secondary)" }}>Progres berurutan</span>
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
                      <span>{enr.progressPct === 100 ? "Review & ujian akhir" : "Lanjutkan belajar"}</span>
                      <ArrowRight size={15} strokeWidth={1.5} />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}

          {orders.length > 0 && (
            <div className="surface-card" style={{ marginBottom: 28 }}>
              <h2 style={{ fontSize: "1.1rem", fontWeight: 600, marginBottom: 14 }}>Riwayat pesanan &amp; pembelian</h2>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Invoice</th>
                      <th>Program</th>
                      <th>Paket</th>
                      <th>Total bayar</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((ord) => (
                      <tr key={ord.id}>
                        <td style={{ fontFamily: "var(--font-mono)", fontWeight: 500 }}>{ord.invoiceNo}</td>
                        <td>{ord.course.title}</td>
                        <td>{ord.tierLabel}</td>
                        <td style={{ fontFamily: "var(--font-mono)" }}>
                          {formatRupiah(ord.finalAmount)}
                          {ord.voucherCode && (
                            <span style={{ display: "block", fontSize: "0.74rem", color: "var(--brand-emerald)" }}>
                              Voucher: {ord.voucherCode}
                            </span>
                          )}
                        </td>
                        <td>
                          {ord.status === "PAID" ? (
                            <span className="badge badge-emerald">
                              <CheckCircle2 size={12} strokeWidth={1.5} /> Lunas · Terbuka
                            </span>
                          ) : ord.status === "CANCELLED" ? (
                            <span className="badge badge-neutral">Dibatalkan / ditolak</span>
                          ) : (
                            <span className="badge badge-gold">
                              <Clock size={12} strokeWidth={1.5} /> Menunggu konfirmasi Admin
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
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

  // ADMIN & INSTRUCTOR PANEL
  const [students, courses, enrollments, orders, vouchers, certificates] = await Promise.all([
    prisma.user.findMany({ where: { role: "STUDENT" } }),
    prisma.course.findMany({
      include: { _count: { select: { enrollments: true, certificates: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.enrollment.findMany({
      include: {
        user: { select: { name: true, email: true, segment: true, organization: true } },
        course: { select: { title: true, slug: true, level: true } },
      },
      orderBy: { enrolledAt: "desc" },
    }),
    prisma.order.findMany({
      include: {
        user: { select: { name: true, email: true, segment: true } },
        course: { select: { title: true, code: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.voucher.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.certificate.findMany(),
  ]);

  const certMap = new Map(certificates.map((c) => [`${c.userId}_${c.courseId}`, c]));
  const pendingOrders = orders.filter((o) => o.status === "PENDING");
  const totalRevenue = orders
    .filter((o) => o.status === "PAID")
    .reduce((acc, o) => acc + o.finalAmount, 0);

  return (
    <div className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <p className="hero-eyebrow" style={{ marginBottom: 6 }}>
              Panel {ROLE_LABELS[user.role]} · Absolfin LMS
            </p>
            <h1 className="section-title">Pembayaran, Voucher, Kurikulum &amp; Analitik</h1>
            <p className="section-subtitle">
              Konfirmasi transfer peserta, kelola kode voucher korporat/kampus, terbitkan pelatihan, dan ekspor laporan progres.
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
            <div className="kpi-sub">{enrollments.length} kelas aktif terbuka</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Order Menunggu</div>
            <div className="kpi-value" style={{ color: pendingOrders.length > 0 ? "var(--brand-gold)" : undefined }}>
              {pendingOrders.length}
            </div>
            <div className="kpi-sub">Perlu konfirmasi manual</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Transaksi Lunas</div>
            <div className="kpi-value" style={{ fontSize: "1.35rem" }}>
              {formatRupiah(totalRevenue)}
            </div>
            <div className="kpi-sub">{orders.filter((o) => o.status === "PAID").length} pesanan paid</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">E-Sertifikat</div>
            <div className="kpi-value">{certificates.length}</div>
            <div className="kpi-sub">Dari {courses.length} program aktif</div>
          </div>
        </div>

        {/* Orders & Manual Payment Confirmation */}
        <div className="surface-card" style={{ marginBottom: 28 }}>
          <h2 style={{ fontSize: "1.15rem", marginBottom: 14 }}>
            Manajemen Pesanan &amp; Konfirmasi Pembayaran ({orders.length})
          </h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Peserta</th>
                  <th>Program &amp; Paket</th>
                  <th>Total</th>
                  <th>Status / Aksi</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((ord) => (
                  <tr key={ord.id}>
                    <td style={{ fontFamily: "var(--font-mono)", fontWeight: 700 }}>
                      {ord.invoiceNo}
                      {ord.paymentNote && (
                        <div style={{ fontSize: "0.73rem", color: "var(--ink-muted)", fontFamily: "var(--font-sans)", fontWeight: 400 }}>
                          {ord.paymentNote}
                        </div>
                      )}
                      {ord.proofUrl && (
                        <div>
                          <ProofPreviewModal proofUrl={ord.proofUrl} invoiceNo={ord.invoiceNo} />
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{ord.user.name}</div>
                      <div style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}>{ord.user.email}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{ord.course.title}</div>
                      <div style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}>{ord.tierLabel}</div>
                    </td>
                    <td style={{ fontFamily: "var(--font-mono)" }}>
                      {formatRupiah(ord.finalAmount)}
                      {ord.voucherCode && (
                        <div style={{ fontSize: "0.73rem", color: "var(--brand-emerald)" }}>
                          Voucher: {ord.voucherCode}
                        </div>
                      )}
                    </td>
                    <td>
                      {ord.status === "PAID" ? (
                        <span className="badge badge-emerald">
                          <CheckCircle2 size={12} strokeWidth={1.5} /> Lunas
                        </span>
                      ) : ord.status === "CANCELLED" ? (
                        <span className="badge badge-neutral">Ditolak / dibatalkan</span>
                      ) : user.role === "ADMIN" ? (
                        <AdminOrderConfirmButton orderId={ord.id} />
                      ) : (
                        <span className="badge badge-gold">Menunggu Admin</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Corporate & Campus Voucher Manager */}
        {user.role === "ADMIN" && <VoucherManager initialVouchers={vouchers} />}

        {/* Course Curriculum Management List */}
        <div className="surface-card" style={{ marginBottom: 28 }}>
          <h2 style={{ fontSize: "1.1rem", fontWeight: 600, marginBottom: 14 }}>
            Kelola Kurikulum, Video, Slide PPT &amp; Bank Soal ({courses.length})
          </h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Program</th>
                  <th>Harga mulai</th>
                  <th>Peserta</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {courses.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 500 }}>{c.title}</td>
                    <td className="tabular" style={{ fontFamily: "var(--font-mono)" }}>
                      {formatRupiah(c.price)}
                    </td>
                    <td className="tabular" style={{ fontFamily: "var(--font-mono)" }}>
                      {c._count.enrollments}
                    </td>
                    <td>
                      <Link
                        href={`/dashboard/courses/${c.id}`}
                        className="btn btn-secondary btn-sm"
                      >
                        Edit kurikulum &amp; soal
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Course Builder Studio */}
        <CreateCourseForm />

        {/* Student Progress Table */}
        <div className="surface-card">
          <h2 style={{ fontSize: "1.15rem", marginBottom: 14 }}>
            Laporan Progres &amp; Sertifikasi Peserta ({enrollments.length})
          </h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Nama Peserta</th>
                  <th>Segmen &amp; Instansi</th>
                  <th>Program</th>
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
                          <Link href={`/certificates/${cert.id}`} className="badge badge-emerald">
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
