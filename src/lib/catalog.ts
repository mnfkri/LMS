import { unstable_cache, revalidateTag } from "next/cache";
import { prisma } from "./prisma";
import { DEFAULT_SITE_CONTENT, sanitizeSiteContent } from "./site-content";
import { DEFAULT_SITE_STATS, computeAlumni, sanitizeSiteStats, type SiteStats } from "./site-stats";

const TAG = "catalog";
const TTL_SEC = 300;

export type PublicCourse = {
  id: string;
  slug: string;
  code: string | null;
  title: string;
  subtitle: string;
  level: string;
  audience: string;
  category: string;
  durationHours: number;
  price: number;
  thumbnail: string;
  instructorName: string;
  lessonCount: number;
  enrollmentCount: number;
};

/** Published courses, identical for every visitor. Cached 5 min; dropped immediately by invalidateCatalog(). */
export const getPublicCourses = unstable_cache(
  async (): Promise<PublicCourse[]> => {
    const courses = await prisma.course.findMany({
      where: { published: true },
      include: {
        instructor: { select: { name: true } },
        modules: { include: { _count: { select: { lessons: true } } } },
        _count: { select: { enrollments: true } },
      },
      orderBy: { createdAt: "asc" },
    });
    return courses.map((c) => ({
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
    }));
  },
  ["public-courses"],
  { revalidate: TTL_SEC, tags: [TAG] }
);

export const getActiveTrainers = unstable_cache(
  async () =>
    prisma.trainerProfile.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        title: true,
        licenses: true,
        bio: true,
        expertise: true,
        photoUrl: true,
        linkedinUrl: true,
      },
      orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    }),
  ["active-trainers"],
  { revalidate: TTL_SEC, tags: [TAG] }
);

export const getPublicStats = unstable_cache(
  async () => {
    const [totalStudents, totalCertificates] = await Promise.all([
      prisma.user.count({ where: { role: "STUDENT" } }),
      prisma.certificate.count(),
    ]);
    return { totalStudents, totalCertificates };
  },
  ["public-stats"],
  { revalidate: TTL_SEC, tags: [TAG] }
);

export async function readSiteStats(): Promise<SiteStats> {
  const row = await prisma.siteSetting.findUnique({ where: { key: "stats" } });
  if (!row) return DEFAULT_SITE_STATS;
  try {
    return sanitizeSiteStats(JSON.parse(row.valueJson));
  } catch {
    return DEFAULT_SITE_STATS;
  }
}

/** Marketing numbers shown on the home page: admin-edited settings + live alumni count. Cached 5 min. */
export const getSiteStats = unstable_cache(
  async () => {
    const settings = await readSiteStats();
    const issued = await prisma.certificate.count({ where: { issuedAt: { gte: new Date(settings.alumniSince) } } });
    return { ...settings, alumniTotal: computeAlumni(settings.alumniBaseline, issued) };
  },
  ["site-stats"],
  { revalidate: TTL_SEC, tags: [TAG] }
);

export async function readSiteContent() {
  const row = await prisma.siteSetting.findUnique({ where: { key: "content" } });
  if (!row) return DEFAULT_SITE_CONTENT;
  try {
    return sanitizeSiteContent(JSON.parse(row.valueJson));
  } catch {
    return DEFAULT_SITE_CONTENT;
  }
}

export const getSiteContent = unstable_cache(readSiteContent, ["site-content"], { revalidate: TTL_SEC, tags: [TAG] });

/** Call from any route handler that changes courses, modules, lessons or trainers. */
export function invalidateCatalog() {
  revalidateTag(TAG, { expire: 0 });
}
