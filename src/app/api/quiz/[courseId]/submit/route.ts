import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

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

    const quiz = await prisma.quiz.findUnique({
      where: { courseId },
      include: {
        questions: { orderBy: { order: "asc" } },
      },
    });

    if (!quiz || quiz.questions.length === 0) {
      return NextResponse.json({ error: "Ujian tidak ditemukan." }, { status: 404 });
    }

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
      await prisma.enrollment.upsert({
        where: { userId_courseId: { userId: user.id, courseId } },
        update: { completedAt: new Date(), progressPct: 100 },
        create: {
          userId: user.id,
          courseId,
          progressPct: 100,
          completedAt: new Date(),
        },
      });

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
        const certNo = `ABS-${new Date().getFullYear()}-${String(count + 101).padStart(4, "0")}`;
        certificate = await prisma.certificate.create({
          data: {
            certificateNo: certNo,
            userId: user.id,
            courseId,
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
      details,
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
