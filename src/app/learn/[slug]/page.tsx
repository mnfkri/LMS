import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { computeCourseProgression } from "@/lib/progression";
import { LearningPlayer, type PlayerModule } from "@/components/LearningPlayer";

export default async function LearnCoursePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { slug } = await params;
  const course = await prisma.course.findUnique({
    where: { slug },
    include: {
      modules: {
        orderBy: { order: "asc" },
        include: {
          lessons: { orderBy: { order: "asc" } },
          moduleQuiz: { select: { id: true, title: true } },
        },
      },
      quiz: { select: { id: true } },
    },
  });

  if (!course) notFound();

  const isStaff = user.role === "ADMIN" || user.role === "INSTRUCTOR";
  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId: user.id, courseId: course.id } },
  });

  if (!enrollment && !isStaff) {
    redirect(`/checkout/${course.slug}`);
  }
  if (enrollment?.expiresAt && enrollment.expiresAt < new Date() && !isStaff) {
    redirect(`/courses/${course.slug}`);
  }

  const allLessonIds = course.modules.flatMap((m) => m.lessons.map((l) => l.id));

  const [completedProgress, certificate] = await Promise.all([
    prisma.lessonProgress.findMany({
      where: {
        userId: user.id,
        lessonId: { in: allLessonIds },
        completed: true,
      },
      select: { lessonId: true },
    }),
    prisma.certificate.findUnique({
      where: { userId_courseId: { userId: user.id, courseId: course.id } },
      select: { id: true },
    }),
  ]);

  const completedLessonIds = completedProgress.map((p) => p.lessonId);

  const progression = computeCourseProgression(
    course.modules,
    new Set(completedLessonIds),
    undefined,
    isStaff
  );

  const playerModules: PlayerModule[] = course.modules.map((m) => ({
    id: m.id,
    title: m.title,
    order: m.order,
    lessons: m.lessons.map((l) => {
      // Never ship media/content of locked lessons to the browser (sequential lock must hold server-side).
      const open = progression.unlockedLessonIds.includes(l.id);
      return {
        id: l.id,
        title: l.title,
        order: l.order,
        type: l.type,
        durationMin: l.durationMin,
        minWatchSec: l.minWatchSec,
        content: open ? l.content : "",
        videoUrl: open ? l.videoUrl : null,
        pptUrl: open ? l.pptUrl : null,
        excelUrl: open ? l.excelUrl : null,
        excelLabel: open ? l.excelLabel : null,
        attachmentName: open ? l.attachmentName : null,
        locked: !open,
        hasExcel: Boolean(l.excelUrl),
      };
    }),
  }));

  return (
    <LearningPlayer
      courseSlug={course.slug}
      courseTitle={course.title}
      requireFinalQuiz={course.requireFinalQuiz}
      modules={playerModules}
      initialCompletedLessonIds={completedLessonIds}
      initialUnlockedLessonIds={progression.unlockedLessonIds}
      initialFinalQuizUnlocked={progression.finalQuizUnlocked}
      initialProgressPct={progression.overallProgressPct}
      hasQuiz={Boolean(course.quiz)}
      initialCertificateId={certificate?.id ?? null}
    />
  );
}
