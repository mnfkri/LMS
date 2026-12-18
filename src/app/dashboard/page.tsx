import Link from "next/link";
import { redirect } from "next/navigation";
import { Award, ArrowRight, Download, BookOpen, CheckCircle2, Clock, User as UserIcon, ShieldCheck } from "lucide-react";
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
import { DashboardTabs } from "@/components/DashboardTabs";
import { UserRoleManager } from "@/components/UserRoleManager";
import { AdminDriveAccessButton } from "@/components/AdminDriveAccessButton";
import { CourseRowActions } from "@/components/CourseRowActions";
import { TrainerManager } from "@/components/TrainerManager";
import { VerificationQueue } from "@/components/VerificationQueue";
import { SiteStatsEditor } from "@/components/SiteStatsEditor";
import { getSiteStats, readSiteContent } from "@/lib/catalog";
import { SiteContentEditor } from "@/components/SiteContentEditor";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const isStaff = user.role === "ADMIN" || user.role === "INSTRUCTOR";

  if (!isStaff) {
    // STUDENT TABBED WORKSPACE (Anti-Scroll)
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

    const studentTabs = [
      {
        id: "classes",
        label: "Kelas aktif",
        count: enrollments.length,
        content:
          enrollments.length === 0 ? (
            <div className="surface-card" style={{ textAlign: "center", padding: "40px 24px" }}>
              <p style={{ fontWeight: 500, marginBottom: 8 }}>
                Anda belum memiliki pelatihan yang aktif
              </p>
              <p style={{ fontSize: "0.875rem", color: "var(--ink-secondary)", marginBottom: 16 }}>
                Pilih program di katalog dan gunakan kode voucher atau pembayaran untuk membuka akses LMS.
              </p>
              <Link href="/lms" className="btn btn-primary btn-sm">
                Buka katalog pelatihan
              </Link>
            </div>
          ) : (
            <div className="courses-grid">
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
                      <span className="course-meta-line">
                        {enr.course.code && <span className="course-code-mono">{enr.course.code}</span>}
                        {enr.course.code && <span>·</span>}
                        <span>{LEVEL_LABELS[enr.course.level]}</span>
                      </span>
                      {enr.progressPct === 100 && (
                        <span className="badge badge-emerald">Selesai</span>
                      )}
                    </div>
                    <h3 className="course-title">{enr.course.title}</h3>
                    {enr.expiresAt && (
                      <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)", marginBottom: 8 }}>
                        Akses aktif s.d. {formatDateID(enr.expiresAt)}
                      </div>
                    )}
                    <div style={{ margin: "8px 0 16px" }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: "0.8rem",
                          marginBottom: 6,
                        }}
                      >
                        <span style={{ color: "var(--ink-secondary)" }}>Progres berurutan</span>
                        <span className="tabular" style={{ fontFamily: "var(--font-mono)", fontWeight: 500 }}>
                          {enr.progressPct}%
                        </span>
                      </div>
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: `${enr.progressPct}%` }} />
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
          ),
      },
      {
        id: "orders",
        label: "Riwayat pesanan",
        count: orders.length,
        content:
          orders.length === 0 ? (
            <div className="surface-card" style={{ textAlign: "center", padding: "36px 24px" }}>
              <p style={{ color: "var(--ink-secondary)", fontSize: "0.9rem" }}>
                Belum ada riwayat pesanan pelatihan.
              </p>
            </div>
          ) : (
            <div className="surface-card" style={{ padding: 0, overflow: "hidden" }}>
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
          ),
      },
      {
        id: "certificates",
        label: "Sertifikat",
        count: certificates.length,
        content:
          certificates.length === 0 ? (
            <div className="surface-card" style={{ textAlign: "center", padding: "36px 24px" }}>
              <p style={{ color: "var(--ink-secondary)", fontSize: "0.9rem" }}>
                Selesaikan seluruh materi dan lulus ujian akhir untuk menerbitkan e-sertifikat.
              </p>
            </div>
          ) : (
            <div className="surface-card" style={{ padding: 0, overflow: "hidden" }}>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>No. sertifikat</th>
                      <th>Program</th>
                      <th>Nilai</th>
                      <th>Tanggal terbit</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {certificates.map((cert) => (
                      <tr key={cert.id}>
                        <td style={{ fontFamily: "var(--font-mono)", fontWeight: 500 }}>
                          {cert.certificateNo}
                        </td>
                        <td>{cert.course.title}</td>
                        <td style={{ fontFamily: "var(--font-mono)", color: "var(--brand-emerald)", fontWeight: 500 }}>
                          {cert.score}%
                        </td>
                        <td>{formatDateID(cert.issuedAt)}</td>
                        <td>
                          <Link href={`/certificates/${cert.id}`} className="btn btn-secondary btn-sm">
                            <Award size={14} strokeWidth={1.5} /> Buka
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ),
      },
    ];

    return (
      <div className="section" style={{ paddingTop: 32 }}>
        <div className="container">
          <div className="section-header" style={{ marginBottom: 20 }}>
            <div>
              <p className="hero-eyebrow" style={{ marginBottom: 8 }}>
                <Link href="/profile" style={{ textDecoration: "underline" }}>
                  {user.name}
                </Link>{" "}
                · {AUDIENCE_LABELS[user.segment] || user.segment}
              </p>
              <h1 className="section-title">Kelas &amp; progres belajar</h1>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <Link href="/profile" className="btn btn-secondary btn-sm">
                <UserIcon size={15} strokeWidth={1.5} />
                <span>Profil saya</span>
              </Link>
              <Link href="/lms" className="btn btn-primary btn-sm">
                <BookOpen size={15} strokeWidth={1.5} />
                <span>Beli pelatihan</span>
              </Link>
            </div>
          </div>

          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">Kelas terbuka</div>
              <div className="kpi-value">{enrollments.length}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Rata-rata progres</div>
              <div className="kpi-value">{avgProgress}%</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Menunggu konfirmasi</div>
              <div className="kpi-value">{pendingCount}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">E-sertifikat</div>
              <div className="kpi-value">{certificates.length}</div>
            </div>
          </div>

          <DashboardTabs tabs={studentTabs} defaultTab="classes" />
        </div>
      </div>
    );
  }

  // ADMIN & INSTRUCTOR TABBED WORKSPACE (Anti-Scroll)
  const isAdmin = user.role === "ADMIN";
  // Lists are capped (most recent first) so the dashboard stays fast as data grows;
  // KPI numbers come from COUNT/SUM queries, not from list lengths.
  const LIST_LIMIT = 200;
  const enrollmentWhere = isAdmin ? {} : { course: { instructorId: user.id } };
  const [
    studentCount,
    allUsers,
    courses,
    enrollments,
    enrollmentCount,
    recentOrders,
    pendingOrders,
    paidAggregate,
    vouchers,
    certificateCount,
    trainers,
    pendingVerifications,
    siteStatsRow,
  ] = await Promise.all([
    isAdmin ? prisma.user.count({ where: { role: "STUDENT" } }) : Promise.resolve(0),
    isAdmin
      ? prisma.user.findMany({
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            segment: true,
            organization: true,
            verifiedType: true,
            verifiedUntil: true,
            createdAt: true,
          },
          orderBy: { createdAt: "desc" },
          take: 500,
        })
      : Promise.resolve([]),
    prisma.course.findMany({
      where: isAdmin ? {} : { instructorId: user.id },
      include: {
        instructor: { select: { name: true } },
        _count: { select: { enrollments: true, certificates: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.enrollment.findMany({
      where: enrollmentWhere,
      include: {
        user: { select: { name: true, email: true, segment: true, organization: true } },
        course: { select: { title: true, slug: true, level: true, driveFolderId: true } },
      },
      orderBy: { enrolledAt: "desc" },
      take: LIST_LIMIT,
    }),
    prisma.enrollment.count({ where: enrollmentWhere }),
    isAdmin
      ? prisma.order.findMany({
          include: {
            user: { select: { name: true, email: true, segment: true } },
            course: { select: { title: true, code: true } },
          },
          orderBy: { createdAt: "desc" },
          take: LIST_LIMIT,
        })
      : Promise.resolve([]),
    // Every pending order must stay visible (admin action required) even if older than the cap.
    isAdmin
      ? prisma.order.findMany({
          where: { status: "PENDING" },
          include: {
            user: { select: { name: true, email: true, segment: true } },
            course: { select: { title: true, code: true } },
          },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
    isAdmin
      ? prisma.order.aggregate({ where: { status: "PAID" }, _sum: { finalAmount: true } })
      : Promise.resolve({ _sum: { finalAmount: 0 } }),
    isAdmin ? prisma.voucher.findMany({ orderBy: { createdAt: "desc" }, take: LIST_LIMIT }) : Promise.resolve([]),
    prisma.certificate.count({
      where: isAdmin ? {} : { course: { instructorId: user.id } },
    }),
    isAdmin
      ? prisma.trainerProfile.findMany({ orderBy: [{ order: "asc" }, { createdAt: "asc" }] })
      : Promise.resolve([]),
    isAdmin
      ? prisma.accountVerification.findMany({
          where: { status: "PENDING" },
          orderBy: { submittedAt: "asc" },
          take: 100,
          include: {
            user: { select: { name: true, email: true, organization: true } },
            files: { select: { id: true, kind: true } },
          },
        })
      : Promise.resolve([]),
    isAdmin ? prisma.siteSetting.findUnique({ where: { key: "stats" } }) : Promise.resolve(null),
  ]);
  const siteStats = isAdmin ? await getSiteStats() : null;
  // Editor reads fresh (uncached) data so an admin never edits a stale copy.
  const siteContent = isAdmin ? await readSiteContent() : null;

  // Only the certificates that belong to the enrollments being displayed.
  const certificates =
    enrollments.length > 0
      ? await prisma.certificate.findMany({
          where: {
            userId: { in: [...new Set(enrollments.map((e) => e.userId))] },
            courseId: { in: [...new Set(enrollments.map((e) => e.courseId))] },
          },
        })
      : [];

  const orders = [
    ...pendingOrders,
    ...recentOrders.filter((o) => o.status !== "PENDING"),
  ].sort((x, y) => y.createdAt.getTime() - x.createdAt.getTime());

  const assignableInstructors = allUsers
    .filter((u) => u.role === "INSTRUCTOR" || u.role === "ADMIN")
    .map((u) => ({ id: u.id, name: u.name, email: u.email }));

  const certMap = new Map(certificates.map((c) => [`${c.userId}_${c.courseId}`, c]));
  const pendingCount = pendingOrders.length;
  const totalRevenue = paidAggregate._sum.finalAmount ?? 0;

  const staffTabs = [
    ...(isAdmin
      ? [
          {
            id: "orders",
            label: "Pesanan & pembayaran",
            count: pendingCount,
            content: (
        <div className="surface-card" style={{ padding: 0, overflow: "hidden" }}>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Peserta</th>
                  <th>Program &amp; paket</th>
                  <th>Total</th>
                  <th>Status / aksi</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((ord) => (
                  <tr key={ord.id}>
                    <td style={{ fontFamily: "var(--font-mono)", fontWeight: 500 }}>
                      {ord.invoiceNo}
                      {ord.paymentNote && (
                        <div style={{ fontSize: "0.74rem", color: "var(--ink-muted)", fontFamily: "var(--font-sans)", fontWeight: 400 }}>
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
                        <div>
                          <span className="badge badge-emerald">
                            <CheckCircle2 size={12} strokeWidth={1.5} /> Lunas
                          </span>
                          {ord.confirmedByName && (
                            <div style={{ fontSize: "0.72rem", color: "var(--ink-muted)", marginTop: 2 }}>
                              Oleh: {ord.confirmedByName}
                            </div>
                          )}
                        </div>
                      ) : ord.status === "CANCELLED" ? (
                        <div>
                          <span className="badge badge-neutral">Ditolak / dibatalkan</span>
                          {ord.confirmedByName && (
                            <div style={{ fontSize: "0.72rem", color: "var(--ink-muted)", marginTop: 2 }}>
                              Oleh: {ord.confirmedByName}
                            </div>
                          )}
                        </div>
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
      ),
          },
        ]
      : []),
    {
      id: "curriculum",
      label: isAdmin ? "Kurikulum & pelatihan" : "Kelas & materi saya",
      count: courses.length,
      content: (
        <div>
          <div className="surface-card" style={{ padding: 0, overflow: "hidden", marginBottom: 20 }}>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Program</th>
                    <th>Status</th>
                    {isAdmin && <th>Pengajar</th>}
                    <th>Harga mulai</th>
                    <th>Peserta</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {courses.length === 0 ? (
                    <tr>
                      <td
                        colSpan={isAdmin ? 6 : 5}
                        style={{ textAlign: "center", padding: "32px 16px", color: "var(--ink-muted)" }}
                      >
                        Belum ada program pelatihan. Gunakan form <strong>Buat Pelatihan Baru</strong> di bawah untuk memulai dari 0.
                      </td>
                    </tr>
                  ) : (
                    courses.map((c) => (
                      <tr key={c.id}>
                        <td style={{ fontWeight: 500 }}>{c.title}</td>
                        <td>
                          {c.published ? (
                            <span className="badge badge-emerald">Published</span>
                          ) : (
                            <span className="badge badge-neutral">Draft</span>
                          )}
                        </td>
                        {isAdmin && (
                          <td style={{ fontSize: "0.85rem", color: "var(--ink-secondary)" }}>
                            {c.instructor.name}
                          </td>
                        )}
                        <td className="tabular" style={{ fontFamily: "var(--font-mono)" }}>
                          {formatRupiah(c.price)}
                        </td>
                        <td className="tabular" style={{ fontFamily: "var(--font-mono)" }}>
                          {c._count.enrollments}
                        </td>
                        <td>
                          <CourseRowActions
                            courseId={c.id}
                            courseTitle={c.title}
                            published={c.published}
                          />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
          <CreateCourseForm instructors={isAdmin ? assignableInstructors : []} />
        </div>
      ),
    },
    ...(isAdmin
      ? [
          {
            id: "vouchers",
            label: "Kode voucher",
            count: vouchers.length,
            content: <VoucherManager initialVouchers={vouchers} />,
          },
          {
            id: "users",
            label: "Kelola pengguna",
            count: allUsers.length,
            content: (
              <UserRoleManager
                users={allUsers.map((u) => ({
                  ...u,
                  verifiedUntil: u.verifiedUntil ? u.verifiedUntil.toISOString() : null,
                  createdAt: u.createdAt.toISOString(),
                }))}
                currentAdminId={user.id}
              />
            ),
          },
          {
            id: "verifications",
            label: "Verifikasi akun",
            count: pendingVerifications.length,
            content: (
              <VerificationQueue
                items={pendingVerifications.map((v) => ({
                  id: v.id,
                  userName: v.user.name,
                  userEmail: v.user.email,
                  organization: v.user.organization,
                  type: v.type,
                  nidn: v.nidn,
                  submittedAt: v.submittedAt.toISOString(),
                  files: v.files,
                }))}
              />
            ),
          },
          {
            id: "site-stats",
            label: "Statistik situs",
            content: siteStats ? (
              <SiteStatsEditor
                initial={siteStats}
                alumniTotal={siteStats.alumniTotal}
                updatedBy={siteStatsRow?.updatedByName ?? null}
              />
            ) : null,
          },
          {
            id: "site-content",
            label: "Konten beranda",
            content: siteContent ? <SiteContentEditor initial={siteContent} /> : null,
          },
          {
            id: "trainers",
            label: "Trainer halaman muka",
            count: trainers.length,
            content: <TrainerManager initialTrainers={trainers} />,
          },
        ]
      : []),
    {
      id: "progress",
      label: isAdmin ? "Progres peserta" : "Peserta & progres kelas",
      count: enrollmentCount,
      content: (
        <div className="surface-card" style={{ padding: 0, overflow: "hidden" }}>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Nama peserta</th>
                  <th>Segmen &amp; instansi</th>
                  <th>Program</th>
                  <th>Progres</th>
                  <th>Status</th>
                  {isAdmin && <th>Akses Google Drive</th>}
                </tr>
              </thead>
              <tbody>
                {enrollments.length === 0 ? (
                  <tr>
                    <td
                      colSpan={isAdmin ? 6 : 5}
                      style={{ textAlign: "center", padding: "32px 16px", color: "var(--ink-muted)" }}
                    >
                      Belum ada peserta terdaftar{isAdmin ? "." : " di kelas Anda."}
                    </td>
                  </tr>
                ) : (
                  enrollments.map((enr) => {
                    const cert = certMap.get(`${enr.userId}_${enr.courseId}`);
                    return (
                      <tr key={enr.id}>
                        <td>
                          <div style={{ fontWeight: 500 }}>{enr.user.name}</div>
                          <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                            {enr.user.email}
                          </div>
                        </td>
                        <td>
                          <span className="badge badge-neutral" style={{ marginBottom: 2 }}>
                            {AUDIENCE_LABELS[enr.user.segment] || enr.user.segment}
                          </span>
                          <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                            {enr.user.organization || "-"}
                          </div>
                        </td>
                        <td>{enr.course.title}</td>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <div className="progress-track" style={{ width: 72 }}>
                              <div className="progress-fill" style={{ width: `${enr.progressPct}%` }} />
                            </div>
                            <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.8rem" }}>
                              {enr.progressPct}%
                            </span>
                          </div>
                        </td>
                        <td>
                          {cert ? (
                            <Link href={`/certificates/${cert.id}`} className="badge badge-emerald">
                              <Award size={12} strokeWidth={1.5} /> Lulus ({cert.score}%)
                            </Link>
                          ) : (
                            <span className="badge badge-gold">Sedang belajar</span>
                          )}
                        </td>
                        {isAdmin && (
                          <td>
                            <AdminDriveAccessButton
                              enrollmentId={enr.id}
                              hasDriveFolder={Boolean(enr.course.driveFolderId)}
                              hasActivePermission={Boolean(enr.drivePermissionId)}
                            />
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="section" style={{ paddingTop: 32 }}>
      <div className="container">
        <div className="section-header" style={{ marginBottom: 20 }}>
          <div>
            <p className="hero-eyebrow" style={{ marginBottom: 8 }}>
              Panel {ROLE_LABELS[user.role]} ·{" "}
              <Link href="/profile" style={{ textDecoration: "underline" }}>
                {user.name}
              </Link>
            </p>
            <h1 className="section-title">
              {isAdmin ? "Operasional & analitik LMS" : "Workspace Pengajar"}
            </h1>
          </div>

          {isAdmin && (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Link href="/verify" className="btn btn-secondary btn-sm">
                <ShieldCheck size={16} strokeWidth={1.5} />
                <span>Verifikasi sertifikat</span>
              </Link>
              <a href="/api/analytics/export" id="btn-export-csv" className="btn btn-secondary btn-sm">
                <Download size={16} strokeWidth={1.5} />
                <span>Ekspor laporan CSV</span>
              </a>
            </div>
          )}
        </div>

        {isAdmin ? (
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">Total peserta</div>
              <div className="kpi-value">{studentCount}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Order menunggu</div>
              <div className="kpi-value" style={{ color: pendingCount > 0 ? "var(--brand-gold)" : undefined }}>
                {pendingCount}
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Transaksi lunas</div>
              <div className="kpi-value" style={{ fontSize: "1.3rem" }}>
                {formatRupiah(totalRevenue)}
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">E-sertifikat</div>
              <div className="kpi-value">{certificateCount}</div>
            </div>
          </div>
        ) : (
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">Kelas saya</div>
              <div className="kpi-value">{courses.length}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Peserta di kelas saya</div>
              <div className="kpi-value">{enrollmentCount}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">E-sertifikat terbit</div>
              <div className="kpi-value">{certificateCount}</div>
            </div>
          </div>
        )}

        <DashboardTabs
          tabs={staffTabs}
          defaultTab={isAdmin ? (pendingCount > 0 ? "orders" : "curriculum") : "curriculum"}
        />
      </div>
    </div>
  );
}
