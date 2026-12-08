import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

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
                modules: { include: { lessons: { select: { id: true } } } },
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

    // Ensure enrollment exists
    await prisma.enrollment.upsert({
      where: { userId_courseId: { userId: user.id, courseId: course.id } },
      update: {},
      create: { userId: user.id, courseId: course.id, progressPct: 0 },
    });

    await prisma.lessonProgress.upsert({
      where: { userId_lessonId: { userId: user.id, lessonId } },
      update: {
        completed,
        completedAt: completed ? new Date() : null,
      },
      create: {
        userId: user.id,
        lessonId,
        completed,
        completedAt: completed ? new Date() : null,
      },
    });

    const allLessonIds = course.modules.flatMap((m) => m.lessons.map((l) => l.id));
    const completedCount = await prisma.lessonProgress.count({
      where: {
        userId: user.id,
        lessonId: { in: allLessonIds },
        completed: true,
      },
    });

    const progressPct =
      allLessonIds.length > 0
        ? Math.round((completedCount / allLessonIds.length) * 100)
        : 0;

    await prisma.enrollment.update({
      where: { userId_courseId: { userId: user.id, courseId: course.id } },
      data: { progressPct },
    });

    return NextResponse.json({
      lessonId,
      completed,
      progressPct,
      completedCount,
      totalLessons: allLessonIds.length,
    });
  } catch (err) {
    console.error("Progress update error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan progres belajar." },
      { status: 500 }
    );
  }
}
