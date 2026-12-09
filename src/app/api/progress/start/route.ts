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
    if (!lessonId) {
      return NextResponse.json({ error: "lessonId wajib diisi." }, { status: 400 });
    }

    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonId },
      include: { module: { select: { courseId: true } } },
    });
    if (!lesson) {
      return NextResponse.json({ error: "Materi tidak ditemukan." }, { status: 404 });
    }

    const isStaff = user.role === "ADMIN" || user.role === "INSTRUCTOR";
    if (!isStaff) {
      const enrollment = await prisma.enrollment.findUnique({
        where: {
          userId_courseId: {
            userId: user.id,
            courseId: lesson.module.courseId,
          },
        },
      });
      if (!enrollment || (enrollment.expiresAt && enrollment.expiresAt < new Date())) {
        return NextResponse.json({ error: "Akses materi tidak aktif." }, { status: 403 });
      }
    }

    const existing = await prisma.lessonProgress.findUnique({
      where: { userId_lessonId: { userId: user.id, lessonId } },
    });

    if (existing) {
      return NextResponse.json({ startedAt: existing.startedAt });
    }

    const created = await prisma.lessonProgress.create({
      data: {
        userId: user.id,
        lessonId,
        startedAt: new Date(),
        completed: false,
      },
    });

    return NextResponse.json({ startedAt: created.startedAt });
  } catch (err) {
    console.error("Progress start error:", err);
    return NextResponse.json({ error: "Gagal mencatat waktu mulai materi." }, { status: 500 });
  }
}
