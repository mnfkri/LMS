import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { computeCourseProgression } from "@/lib/progression";

export async function POST(
  req: Request,
  context: { params: Promise<{ moduleId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }

    const { moduleId } = await context.params;
    const body = await req.json();
    const answers: number[] = Array.isArray(body.answers) ? body.answers : [];

    const mod = await prisma.module.findUnique({
      where: { id: moduleId },
      include: {
        moduleQuiz: {
          include: { questions: { orderBy: { order: "asc" } } },
        },
        course: {
          include: {
            modules: {
              orderBy: { order: "asc" },
              include: {
                lessons: { orderBy: { order: "asc" }, select: { id: true, order: true, title: true } },
                moduleQuiz: { select: { id: true, title: true } },
              },
            },
          },
        },
      },
    });

    if (!mod || !mod.moduleQuiz || mod.moduleQuiz.questions.length === 0) {
      return NextResponse.json({ error: "Mini-Quiz modul tidak ditemukan." }, { status: 404 });
    }

    const isStaff = user.role === "ADMIN" || user.role === "INSTRUCTOR";
    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: user.id, courseId: mod.courseId } },
    });

    if (!enrollment && !isStaff) {
      return NextResponse.json({ error: "Anda belum membeli pelatihan ini." }, { status: 403 });
    }

    const allLessonIds = mod.course.modules.flatMap((m) => m.lessons.map((l) => l.id));
    const allModuleQuizIds = mod.course.modules
      .map((m) => m.moduleQuiz?.id)
      .filter(Boolean) as string[];

    const [existingProgress, passedModuleAttempts] = await Promise.all([
      prisma.lessonProgress.findMany({
        where: { userId: user.id, lessonId: { in: allLessonIds }, completed: true },
        select: { lessonId: true },
      }),
      prisma.moduleQuizAttempt.findMany({
        where: { userId: user.id, moduleQuizId: { in: allModuleQuizIds }, passed: true },
        select: { moduleQuizId: true },
      }),
    ]);

    const completedSet = new Set(existingProgress.map((p) => p.lessonId));
    const passedQuizSet = new Set(passedModuleAttempts.map((a) => a.moduleQuizId));

    const currentProg = computeCourseProgression(
      mod.course.modules,
      completedSet,
      passedQuizSet,
      isStaff
    );

    if (!currentProg.unlockedModuleQuizIds.includes(mod.moduleQuiz.id)) {
      return NextResponse.json(
        { error: "Selesaikan seluruh materi di modul ini terlebih dahulu sebelum mengerjakan Mini-Quiz." },
        { status: 403 }
      );
    }

    let correctCount = 0;
    const details = mod.moduleQuiz.questions.map((q, idx) => {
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

    const score = Math.round((correctCount / mod.moduleQuiz.questions.length) * 100);
    const passed = score >= mod.moduleQuiz.passingScore;

    await prisma.moduleQuizAttempt.create({
      data: {
        userId: user.id,
        moduleQuizId: mod.moduleQuiz.id,
        score,
        passed,
        answersJson: JSON.stringify(answers),
      },
    });

    if (passed) {
      passedQuizSet.add(mod.moduleQuiz.id);
    }

    const nextProg = computeCourseProgression(
      mod.course.modules,
      completedSet,
      passedQuizSet,
      isStaff
    );

    if (enrollment) {
      await prisma.enrollment.update({
        where: { userId_courseId: { userId: user.id, courseId: mod.courseId } },
        data: { progressPct: nextProg.overallProgressPct },
      });
    }

    return NextResponse.json({
      score,
      passed,
      passingScore: mod.moduleQuiz.passingScore,
      correctCount,
      totalQuestions: mod.moduleQuiz.questions.length,
      // Do not leak the answer key / explanations until the module quiz is passed (blocks brute-force harvesting).
      details: passed
        ? details
        : details.map((d) => ({ questionId: d.questionId, selected: d.selected, isCorrect: d.isCorrect })),
      progressPct: nextProg.overallProgressPct,
      unlockedLessonIds: nextProg.unlockedLessonIds,
      unlockedModuleQuizIds: nextProg.unlockedModuleQuizIds,
      finalQuizUnlocked: nextProg.finalQuizUnlocked,
    });
  } catch (err) {
    console.error("Module quiz submit error:", err);
    return NextResponse.json({ error: "Gagal menilai Mini-Quiz modul." }, { status: 500 });
  }
}
