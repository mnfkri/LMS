import { NextResponse } from "next/server";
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
      if (progressRow && !progressRow.completed) {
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

    const completedSet = new Set(existingProgress.map((p) => p.lessonId));
    const passedQuizSet = new Set(passedModuleAttempts.map((a) => a.moduleQuizId));

    const currentProg = computeCourseProgression(
      course.modules,
      completedSet,
      passedQuizSet,
      isStaff
    );

    if (!currentProg.unlockedLessonIds.includes(lessonId)) {
      return NextResponse.json(
        { error: "Materi masih terkunci. Selesaikan materi atau kuis modul sebelumnya terlebih dahulu." },
        { status: 403 }
      );
    }

    await prisma.lessonProgress.upsert({
      where: { userId_lessonId: { userId: user.id, lessonId } },
      update: {
        completed,
        completedAt: completed ? new Date() : null,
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
      passedQuizSet,
      isStaff
    );

    if (enrollment) {
      await prisma.enrollment.update({
        where: { userId_courseId: { userId: user.id, courseId: course.id } },
        data: { progressPct: nextProg.overallProgressPct },
      });
    }

    return NextResponse.json({
      lessonId,
      completed,
      progressPct: nextProg.overallProgressPct,
      unlockedLessonIds: nextProg.unlockedLessonIds,
      unlockedModuleQuizIds: nextProg.unlockedModuleQuizIds,
      finalQuizUnlocked: nextProg.finalQuizUnlocked,
    });
  } catch (err) {
    console.error("Progress update error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan progres belajar." },
      { status: 500 }
    );
  }
}
