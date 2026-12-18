import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { computeCourseProgression } from "@/lib/progression";

/**
 * Returns media & content of a single lesson only if the caller has active access
 * and the lesson is unlocked by the sequential progression.
 */
export async function GET(
  _req: Request,
  context: { params: Promise<{ lessonId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { lessonId } = await context.params;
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

  if (!isStaff) {
    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: user.id, courseId: course.id } },
    });
    if (!enrollment || (enrollment.expiresAt && enrollment.expiresAt < new Date())) {
      return NextResponse.json({ error: "Akses materi tidak aktif." }, { status: 403 });
    }
  }

  const allLessonIds = course.modules.flatMap((m) => m.lessons.map((l) => l.id));
  const done = await prisma.lessonProgress.findMany({
    where: { userId: user.id, lessonId: { in: allLessonIds }, completed: true },
    select: { lessonId: true },
  });
  const prog = computeCourseProgression(
    course.modules,
    new Set(done.map((d) => d.lessonId)),
    undefined,
    isStaff
  );
  if (!prog.unlockedLessonIds.includes(lessonId)) {
    return NextResponse.json({ error: "Materi masih terkunci." }, { status: 403 });
  }

  return NextResponse.json(
    {
      lesson: {
        content: lesson.content,
        videoUrl: lesson.videoUrl,
        pptUrl: lesson.pptUrl,
        excelUrl: lesson.excelUrl,
        excelLabel: lesson.excelLabel,
        attachmentName: lesson.attachmentName,
      },
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
