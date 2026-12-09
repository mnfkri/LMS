import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { CourseCatalog, type CatalogCourse } from "@/components/CourseCatalog";

export default async function LmsCatalogPage() {
  const user = await getCurrentUser();

  const [courses, userEnrollments, pendingOrders] = await Promise.all([
    prisma.course.findMany({
      where: { published: true },
      include: {
        instructor: { select: { name: true } },
        modules: { include: { _count: { select: { lessons: true } } } },
        _count: { select: { enrollments: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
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
    <div className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <p className="hero-eyebrow" style={{ marginBottom: 6 }}>
              Portal Learning Management System
            </p>
            <h1 className="section-title">Katalog Pelatihan &amp; Sertifikasi LMS Absolfin</h1>
            <p className="section-subtitle">
              Beli kelas atau masukkan kode voucher kampus/korporat untuk membuka akses Video, Slide PPT, Mini-Quiz, dan Ujian Sertifikasi.
            </p>
          </div>
          {user && (
            <Link href="/dashboard" className="btn btn-primary btn-sm">
              Kelas &amp; Progres Saya
            </Link>
          )}
        </div>

        <CourseCatalog courses={catalogCourses} />
      </div>
    </div>
  );
}
