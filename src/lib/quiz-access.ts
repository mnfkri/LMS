import { prisma } from "./prisma";
import { computeCourseProgression } from "./progression";

/** Max Ujian Akhir attempts per participant (staff exempt). */
export const MAX_FINAL_QUIZ_ATTEMPTS = 5;
/** Grace for network latency / clock rounding after the time limit. */
export const QUIZ_GRACE_SEC = 60;

type Viewer = { id: string; role: string };

export type FinalQuizAccess =
  | { ok: false; status: number; error: string }
  | {
      ok: true;
      isStaff: boolean;
      enrollment: Awaited<ReturnType<typeof prisma.enrollment.findUnique>>;
      course: NonNullable<Awaited<ReturnType<typeof loadCourse>>>;
    };

function loadCourse(courseId: string) {
  return prisma.course.findUnique({
    where: { id: courseId },
    include: {
      modules: {
        orderBy: { order: "asc" },
        include: {
          lessons: { orderBy: { order: "asc" }, select: { id: true, order: true, title: true } },
          moduleQuiz: { select: { id: true, title: true } },
        },
      },
      quiz: { include: { questions: { orderBy: { order: "asc" } } } },
    },
  });
}

/** Shared gate for starting/submitting the final exam: enrolment, expiry, 100% progress. */
export async function getFinalQuizAccess(user: Viewer, courseId: string): Promise<FinalQuizAccess> {
  const course = await loadCourse(courseId);
  if (!course || !course.quiz || course.quiz.questions.length === 0) {
    return { ok: false, status: 404, error: "Ujian akhir tidak ditemukan." };
  }

  const isStaff = user.role === "ADMIN" || user.role === "INSTRUCTOR";
  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId: user.id, courseId } },
  });
  if (!enrollment && !isStaff) {
    return { ok: false, status: 403, error: "Anda belum membeli pelatihan ini." };
  }
  if (enrollment?.expiresAt && enrollment.expiresAt < new Date() && !isStaff) {
    return { ok: false, status: 403, error: "Masa akses pelatihan Anda telah berakhir." };
  }

  const allLessonIds = course.modules.flatMap((m) => m.lessons.map((l) => l.id));
  const done = await prisma.lessonProgress.findMany({
    where: { userId: user.id, lessonId: { in: allLessonIds }, completed: true },
    select: { lessonId: true },
  });
  const progression = computeCourseProgression(
    course.modules,
    new Set(done.map((d) => d.lessonId)),
    undefined,
    isStaff
  );
  if (!progression.finalQuizUnlocked) {
    return { ok: false, status: 403, error: "Ujian Akhir masih terkunci. Selesaikan 100% materi terlebih dahulu." };
  }

  return { ok: true, isStaff, enrollment, course };
}
