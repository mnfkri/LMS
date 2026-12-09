import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { computeCourseProgression } from "@/lib/progression";
import { QuizRunner } from "@/components/QuizRunner";

export default async function CourseQuizPage({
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
          lessons: { orderBy: { order: "asc" }, select: { id: true, order: true, title: true } },
          moduleQuiz: { select: { id: true, title: true } },
        },
      },
      quiz: {
        include: {
          questions: { orderBy: { order: "asc" } },
        },
      },
    },
  });

  if (!course || !course.quiz) notFound();

  const isStaff = user.role === "ADMIN" || user.role === "INSTRUCTOR";
  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId: user.id, courseId: course.id } },
  });

  if (!enrollment && !isStaff) {
    redirect(`/checkout/${course.slug}`);
  }

  const allLessonIds = course.modules.flatMap((m) => m.lessons.map((l) => l.id));
  const allModuleQuizIds = course.modules
    .map((m) => m.moduleQuiz?.id)
    .filter(Boolean) as string[];

  const [completedProgress, passedModuleAttempts] = await Promise.all([
    prisma.lessonProgress.findMany({
      where: { userId: user.id, lessonId: { in: allLessonIds }, completed: true },
      select: { lessonId: true },
    }),
    allModuleQuizIds.length > 0
      ? prisma.moduleQuizAttempt.findMany({
          where: { userId: user.id, moduleQuizId: { in: allModuleQuizIds }, passed: true },
          select: { moduleQuizId: true },
        })
      : Promise.resolve([]),
  ]);

  const progression = computeCourseProgression(
    course.modules,
    new Set(completedProgress.map((p) => p.lessonId)),
    new Set(passedModuleAttempts.map((a) => a.moduleQuizId)),
    isStaff
  );

  if (!progression.finalQuizUnlocked) {
    redirect(`/learn/${course.slug}`);
  }

  const questions = course.quiz.questions.map((q) => ({
    id: q.id,
    order: q.order,
    prompt: q.prompt,
    options: JSON.parse(q.optionsJson) as string[],
  }));

  return (
    <div className="section">
      <div className="container">
        <QuizRunner
          courseId={course.id}
          courseSlug={course.slug}
          quizTitle={course.quiz.title}
          passingScore={course.quiz.passingScore}
          timeLimitMin={course.quiz.timeLimitMin}
          questions={questions}
        />
      </div>
    </div>
  );
}
