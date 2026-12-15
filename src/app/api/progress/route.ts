import { NextResponse } from "next/server";
import { generateCertificateNo } from "@/lib/certificate-no";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { computeCourseProgression } from "@/lib/progression";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const lessonId = String(body.lessonId || "");
    const completed = body.completed !== false;

    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonId },
      include: {
        module: {
          include: {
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
        },
      },
    });

    if (!lesson) {
      return NextResponse.json({ error: "Materi tidak ditemukan." }, { status: 404 });
    }

    const course = lesson.module.course;
    const isStaff = user.role === "ADMIN" || user.role === "INSTRUCTOR";

    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: user.id, courseId: course.id } },
    });

    if (!enrollment && !isStaff) {
      return NextResponse.json(
        { error: "Anda belum membeli pelatihan ini." },
        { status: 403 }
      );
    }

    if (enrollment?.expiresAt && enrollment.expiresAt < new Date() && !isStaff) {
      return NextResponse.json(
        { error: "Masa akses pelatihan Anda telah berakhir. Silakan perpanjang akses." },
        { status: 403 }
      );
    }

    // Server-side minimum watch timer validation (anti-bypass)
    if (completed && !isStaff && lesson.minWatchSec > 0) {
      const progressRow = await prisma.lessonProgress.findUnique({
        where: { userId_lessonId: { userId: user.id, lessonId } },
      });
      if (!progressRow) {
        // Never opened the lesson (no start timestamp) -> cannot prove minimum watch time.
        return NextResponse.json(
          { error: "Buka materi terlebih dahulu dan simak sampai timer selesai sebelum menandai selesai." },
          { status: 403 }
        );
      }
      if (!progressRow.completed) {
        const elapsedSec = (Date.now() - progressRow.startedAt.getTime()) / 1000;
        const requiredSec = Math.max(0, lesson.minWatchSec - 2);
        if (elapsedSec < requiredSec) {
          const waitMore = Math.ceil(requiredSec - elapsedSec);
          return NextResponse.json(
            { error: `Harap simak materi minimal ${waitMore} detik lagi sebelum menandai selesai.` },
            { status: 403 }
          );
        }
      }
    }

    const allLessonIds = course.modules.flatMap((m) => m.lessons.map((l) => l.id));

    const existingProgress = await prisma.lessonProgress.findMany({
      where: { userId: user.id, lessonId: { in: allLessonIds }, completed: true },
      select: { lessonId: true },
    });

    const completedSet = new Set(existingProgress.map((p) => p.lessonId));

    const currentProg = computeCourseProgression(
      course.modules,
      completedSet,
      undefined,
      isStaff
    );

    if (!currentProg.unlockedLessonIds.includes(lessonId)) {
      return NextResponse.json(
        { error: "Materi masih terkunci. Selesaikan materi sebelumnya terlebih dahulu." },
        { status: 403 }
      );
    }

    await prisma.lessonProgress.upsert({
      where: { userId_lessonId: { userId: user.id, lessonId } },
      update: {
        completed,
        completedAt: completed ? new Date() : null,
        // Re-opening a lesson restarts its watch timer so it can't be re-completed instantly.
        ...(completed ? {} : { startedAt: new Date() }),
      },
      create: {
        userId: user.id,
        lessonId,
        startedAt: new Date(),
        completed,
        completedAt: completed ? new Date() : null,
      },
    });

    if (completed) completedSet.add(lessonId);
    else completedSet.delete(lessonId);

    const nextProg = computeCourseProgression(
      course.modules,
      completedSet,
      undefined,
      isStaff
    );

    let certificate = null;
    const isFullyDone = nextProg.overallProgressPct === 100;

    if (enrollment) {
      await prisma.enrollment.update({
        where: { userId_courseId: { userId: user.id, courseId: course.id } },
        data: {
          progressPct: nextProg.overallProgressPct,
          ...(!course.requireFinalQuiz && isFullyDone ? { completedAt: new Date() } : {}),
        },
      });
    }

    // Auto-issue E-Certificate on 100% Video/PPT completion if requireFinalQuiz is false
    if (!course.requireFinalQuiz && isFullyDone) {
      const existingCert = await prisma.certificate.findUnique({
        where: { userId_courseId: { userId: user.id, courseId: course.id } },
      });

      if (existingCert) {
        certificate = existingCert;
      } else {
        const certNo = generateCertificateNo();
        certificate = await prisma.certificate.create({
          data: {
            certificateNo: certNo,
            userId: user.id,
            courseId: course.id,
            recipientName: user.name,
            recipientOrg: user.organization,
            score: 100,
          },
        });
      }
    }

    return NextResponse.json({
      lessonId,
      completed,
      progressPct: nextProg.overallProgressPct,
      unlockedLessonIds: nextProg.unlockedLessonIds,
      finalQuizUnlocked: nextProg.finalQuizUnlocked,
      certificateId: certificate?.id ?? null,
    });
  } catch (err) {
    console.error("Progress update error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan progres belajar." },
      { status: 500 }
    );
  }
}
