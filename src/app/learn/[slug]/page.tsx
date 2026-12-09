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
          moduleQuiz: {
            include: {
              questions: { orderBy: { order: "asc" } },
            },
          },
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

  // Strict Paid Gate & Access Expiry check
  if (!enrollment && !isStaff) {
    redirect(`/checkout/${course.slug}`);
  }
  if (enrollment?.expiresAt && enrollment.expiresAt < new Date() && !isStaff) {
    redirect(`/courses/${course.slug}`);
  }

  const allLessonIds = course.modules.flatMap((m) => m.lessons.map((l) => l.id));
  const allModuleQuizIds = course.modules
    .map((m) => m.moduleQuiz?.id)
    .filter(Boolean) as string[];

  const [completedProgress, passedModuleAttempts, certificate] = await Promise.all([
    prisma.lessonProgress.findMany({
      where: {
        userId: user.id,
        lessonId: { in: allLessonIds },
        completed: true,
      },
      select: { lessonId: true },
    }),
    allModuleQuizIds.length > 0
      ? prisma.moduleQuizAttempt.findMany({
          where: {
            userId: user.id,
            moduleQuizId: { in: allModuleQuizIds },
            passed: true,
          },
          select: { moduleQuizId: true },
        })
      : Promise.resolve([]),
    prisma.certificate.findUnique({
      where: { userId_courseId: { userId: user.id, courseId: course.id } },
      select: { id: true },
    }),
  ]);

  const completedLessonIds = completedProgress.map((p) => p.lessonId);
  const passedModuleQuizIds = Array.from(
    new Set(passedModuleAttempts.map((a) => a.moduleQuizId))
  );

  const progression = computeCourseProgression(
    course.modules,
    new Set(completedLessonIds),
    new Set(passedModuleQuizIds),
    isStaff
  );

  const playerModules: PlayerModule[] = course.modules.map((m) => ({
    id: m.id,
    title: m.title,
    order: m.order,
    lessons: m.lessons.map((l) => ({
      id: l.id,
      title: l.title,
      order: l.order,
      type: l.type,
      durationMin: l.durationMin,
      minWatchSec: l.minWatchSec,
      content: l.content,
      videoUrl: l.videoUrl,
      pptUrl: l.pptUrl,
      attachmentName: l.attachmentName,
    })),
    moduleQuiz: m.moduleQuiz
      ? {
          id: m.moduleQuiz.id,
          moduleId: m.id,
          title: m.moduleQuiz.title,
          passingScore: m.moduleQuiz.passingScore,
          questions: m.moduleQuiz.questions.map((q) => ({
            id: q.id,
            order: q.order,
            prompt: q.prompt,
            options: JSON.parse(q.optionsJson) as string[],
          })),
        }
      : null,
  }));

  return (
    <LearningPlayer
      courseSlug={course.slug}
      courseTitle={course.title}
      modules={playerModules}
      initialCompletedLessonIds={completedLessonIds}
      initialPassedModuleQuizIds={passedModuleQuizIds}
      initialUnlockedLessonIds={progression.unlockedLessonIds}
      initialUnlockedModuleQuizIds={progression.unlockedModuleQuizIds}
      initialFinalQuizUnlocked={progression.finalQuizUnlocked}
      initialProgressPct={progression.overallProgressPct}
      hasQuiz={Boolean(course.quiz)}
      certificateId={certificate?.id ?? null}
    />
  );
}
