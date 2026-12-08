import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { LearningPlayer } from "@/components/LearningPlayer";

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
        },
      },
      quiz: { select: { id: true } },
    },
  });

  if (!course) notFound();

  await prisma.enrollment.upsert({
    where: { userId_courseId: { userId: user.id, courseId: course.id } },
    update: {},
    create: { userId: user.id, courseId: course.id, progressPct: 0 },
  });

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

  return (
    <LearningPlayer
      courseSlug={course.slug}
      courseTitle={course.title}
      modules={course.modules}
      initialCompletedIds={completedProgress.map((p) => p.lessonId)}
      hasQuiz={Boolean(course.quiz)}
      certificateId={certificate?.id ?? null}
    />
  );
}
