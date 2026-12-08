import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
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
      quiz: {
        include: {
          questions: { orderBy: { order: "asc" } },
        },
      },
    },
  });

  if (!course || !course.quiz) notFound();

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
