import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getFinalQuizAccess, MAX_FINAL_QUIZ_ATTEMPTS } from "@/lib/quiz-access";

/** Starts (or resumes) the server-side exam clock for the Ujian Akhir. */
export async function POST(
  _req: Request,
  context: { params: Promise<{ courseId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }
    const { courseId } = await context.params;
    const access = await getFinalQuizAccess(user, courseId);
    if (!access.ok) {
      return NextResponse.json({ error: access.error }, { status: access.status });
    }

    const quiz = access.course.quiz!;
    const limitMs = quiz.timeLimitMin > 0 ? quiz.timeLimitMin * 60_000 : 0;
    const existing = await prisma.quizSession.findUnique({
      where: { userId_quizId: { userId: user.id, quizId: quiz.id } },
    });

    // Resume a still-running session (page refresh must not reset the clock).
    if (existing && (limitMs === 0 || existing.startedAt.getTime() + limitMs > Date.now())) {
      return NextResponse.json({
        startedAt: existing.startedAt,
        timeLimitMin: quiz.timeLimitMin,
        serverNow: new Date(),
      });
    }

    // A lapsed, never-submitted session counts as a used attempt (failed, score 0).
    if (existing && !access.isStaff) {
      await prisma.$transaction([
        prisma.quizSession.delete({ where: { id: existing.id } }),
        prisma.quizAttempt.create({
          data: { userId: user.id, quizId: quiz.id, score: 0, passed: false, answersJson: "[]" },
        }),
      ]);
    }

    if (!access.isStaff) {
      const attempts = await prisma.quizAttempt.count({ where: { userId: user.id, quizId: quiz.id } });
      if (attempts >= MAX_FINAL_QUIZ_ATTEMPTS) {
        return NextResponse.json(
          { error: `Batas ${MAX_FINAL_QUIZ_ATTEMPTS} kali percobaan Ujian Akhir sudah tercapai. Hubungi admin untuk membuka kesempatan tambahan.` },
          { status: 403 }
        );
      }
    }

    const session = await prisma.quizSession.upsert({
      where: { userId_quizId: { userId: user.id, quizId: quiz.id } },
      update: { startedAt: new Date() },
      create: { userId: user.id, quizId: quiz.id },
    });

    return NextResponse.json({
      startedAt: session.startedAt,
      timeLimitMin: quiz.timeLimitMin,
      serverNow: new Date(),
    });
  } catch (err) {
    console.error("Quiz start error:", err);
    return NextResponse.json({ error: "Gagal memulai ujian." }, { status: 500 });
  }
}
