import { NextResponse } from "next/server";
import { generateCertificateNo } from "@/lib/certificate-no";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getFinalQuizAccess, MAX_FINAL_QUIZ_ATTEMPTS, QUIZ_GRACE_SEC } from "@/lib/quiz-access";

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

    const access = await getFinalQuizAccess(user, courseId);
    if (!access.ok) {
      return NextResponse.json({ error: access.error }, { status: access.status });
    }
    const { course, enrollment, isStaff } = access;
    const quiz = course.quiz!;

    // Server-side exam clock: must have been started, and the time limit is enforced here.
    // Consuming the session first (deleteMany count) also blocks double/parallel submits.
    const session = await prisma.quizSession.findUnique({
      where: { userId_quizId: { userId: user.id, quizId: quiz.id } },
    });
    if (!session) {
      return NextResponse.json(
        { error: "Mulai ujian terlebih dahulu sebelum mengirim jawaban." },
        { status: 403 }
      );
    }
    const consumed = await prisma.quizSession.deleteMany({ where: { id: session.id } });
    if (consumed.count === 0) {
      return NextResponse.json({ error: "Ujian ini sudah dikirim." }, { status: 409 });
    }

    if (!isStaff) {
      const attempts = await prisma.quizAttempt.count({ where: { userId: user.id, quizId: quiz.id } });
      if (attempts >= MAX_FINAL_QUIZ_ATTEMPTS) {
        return NextResponse.json(
          { error: `Batas ${MAX_FINAL_QUIZ_ATTEMPTS} kali percobaan Ujian Akhir sudah tercapai.` },
          { status: 403 }
        );
      }
    }

    if (quiz.timeLimitMin > 0) {
      const deadline = session.startedAt.getTime() + quiz.timeLimitMin * 60_000 + QUIZ_GRACE_SEC * 1000;
      if (Date.now() > deadline) {
        await prisma.quizAttempt.create({
          data: { userId: user.id, quizId: quiz.id, score: 0, passed: false, answersJson: "[]" },
        });
        return NextResponse.json(
          { error: `Waktu ujian (${quiz.timeLimitMin} menit) telah habis. Percobaan ini dihitung gagal.` },
          { status: 403 }
        );
      }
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
        const certNo = generateCertificateNo();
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
      // Failed attempts get no per-question feedback (isCorrect/key/explanation) so answers cannot be harvested.
      details: passed ? details : [],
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
