import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { computeCourseProgression } from "@/lib/progression";

export async function POST(
  req: Request,
  context: { params: Promise<{ courseId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }

    const { courseId } = await context.params;
    const body = await req.json();
    const answers: number[] = Array.isArray(body.answers) ? body.answers : [];

    const course = await prisma.course.findUnique({
      where: { id: courseId },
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

    if (!course || !course.quiz || course.quiz.questions.length === 0) {
      return NextResponse.json({ error: "Ujian akhir tidak ditemukan." }, { status: 404 });
    }

    const isStaff = user.role === "ADMIN" || user.role === "INSTRUCTOR";
    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: user.id, courseId } },
    });

    if (!enrollment && !isStaff) {
      return NextResponse.json({ error: "Anda belum membeli pelatihan ini." }, { status: 403 });
    }

    const allLessonIds = course.modules.flatMap((m) => m.lessons.map((l) => l.id));
    const allModuleQuizIds = course.modules
      .map((m) => m.moduleQuiz?.id)
      .filter(Boolean) as string[];

    const [existingProgress, passedModuleAttempts] = await Promise.all([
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
      new Set(existingProgress.map((p) => p.lessonId)),
      new Set(passedModuleAttempts.map((a) => a.moduleQuizId)),
      isStaff
    );

    if (!progression.finalQuizUnlocked) {
      return NextResponse.json(
        { error: "Ujian Akhir masih terkunci. Selesaikan 100% materi dan Mini-Quiz modul terlebih dahulu." },
        { status: 403 }
      );
    }

    const quiz = course.quiz;
    let correctCount = 0;
    const details = quiz.questions.map((q, idx) => {
      const selected = typeof answers[idx] === "number" ? answers[idx] : -1;
      const isCorrect = selected === q.correctIndex;
      if (isCorrect) correctCount += 1;
      return {
        questionId: q.id,
        selected,
        correctIndex: q.correctIndex,
        isCorrect,
        explanation: q.explanation,
      };
    });

    const score = Math.round((correctCount / quiz.questions.length) * 100);
    const passed = score >= quiz.passingScore;

    // Hide answer key & explanations if the student did not pass (prevent answer-key harvesting)
    const safeDetails = details.map((d) =>
      passed
        ? d
        : {
            questionId: d.questionId,
            selected: d.selected,
            isCorrect: d.isCorrect,
          }
    );

    const attempt = await prisma.quizAttempt.create({
      data: {
        userId: user.id,
        quizId: quiz.id,
        score,
        passed,
        answersJson: JSON.stringify(answers),
      },
    });

    let certificate = null;
    if (passed) {
      if (enrollment) {
        await prisma.enrollment.update({
          where: { userId_courseId: { userId: user.id, courseId } },
          data: { completedAt: new Date(), progressPct: 100 },
        });
      }

      const existingCert = await prisma.certificate.findUnique({
        where: { userId_courseId: { userId: user.id, courseId } },
      });

      if (existingCert) {
        certificate =
          score > existingCert.score
            ? await prisma.certificate.update({
                where: { id: existingCert.id },
                data: { score },
              })
            : existingCert;
      } else {
        const count = await prisma.certificate.count();
        const certNo = `ABS-${new Date().getFullYear()}-${String(count + 201).padStart(4, "0")}`;
        certificate = await prisma.certificate.create({
          data: {
            certificateNo: certNo,
            userId: user.id,
            courseId,
            recipientName: user.name,
            recipientOrg: user.organization,
            score,
          },
        });
      }
    }

    return NextResponse.json({
      attemptId: attempt.id,
      score,
      passed,
      passingScore: quiz.passingScore,
      correctCount,
      totalQuestions: quiz.questions.length,
      details: safeDetails,
      certificate,
    });
  } catch (err) {
    console.error("Quiz submit error:", err);
    return NextResponse.json(
      { error: "Gagal memproses hasil ujian." },
      { status: 500 }
    );
  }
}
