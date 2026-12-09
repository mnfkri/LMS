import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "INSTRUCTOR")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const target = String(body.target || "final"); // "module" | "final"
    const targetId = String(body.targetId || "");
    const prompt = String(body.prompt || "").trim();
    const options: string[] = Array.isArray(body.options)
      ? body.options.map((o: unknown) => String(o || "").trim()).filter(Boolean)
      : [];
    const correctIndex = Math.max(0, Math.min(options.length - 1, Number(body.correctIndex) || 0));
    const explanation = String(body.explanation || "Pembahasan jawaban sesuai kurikulum pasar modal.").trim();

    if (!targetId || !prompt || options.length < 2) {
      return NextResponse.json(
        { error: "Pertanyaan dan minimal 2 pilihan jawaban wajib diisi." },
        { status: 400 }
      );
    }

    if (target === "module") {
      const mq = await prisma.moduleQuiz.findUnique({
        where: { id: targetId },
        include: { module: { include: { course: { select: { instructorId: true } } } } },
      });
      if (!mq) return NextResponse.json({ error: "Mini-Quiz tidak ditemukan." }, { status: 404 });
      if (user.role === "INSTRUCTOR" && mq.module.course.instructorId !== user.id) {
        return NextResponse.json({ error: "Anda hanya dapat mengedit soal pada kursus milik Anda." }, { status: 403 });
      }

      const count = await prisma.moduleQuizQuestion.count({ where: { moduleQuizId: targetId } });
      const question = await prisma.moduleQuizQuestion.create({
        data: {
          moduleQuizId: targetId,
          order: count + 1,
          prompt,
          optionsJson: JSON.stringify(options),
          correctIndex,
          explanation,
        },
      });
      return NextResponse.json({ question }, { status: 201 });
    } else {
      const qz = await prisma.quiz.findUnique({
        where: { id: targetId },
        include: { course: { select: { instructorId: true } } },
      });
      if (!qz) return NextResponse.json({ error: "Ujian Akhir tidak ditemukan." }, { status: 404 });
      if (user.role === "INSTRUCTOR" && qz.course.instructorId !== user.id) {
        return NextResponse.json({ error: "Anda hanya dapat mengedit soal pada kursus milik Anda." }, { status: 403 });
      }

      const count = await prisma.quizQuestion.count({ where: { quizId: targetId } });
      const question = await prisma.quizQuestion.create({
        data: {
          quizId: targetId,
          order: count + 1,
          prompt,
          optionsJson: JSON.stringify(options),
          correctIndex,
          explanation,
        },
      });
      return NextResponse.json({ question }, { status: 201 });
    }
  } catch (err) {
    console.error("Create question error:", err);
    return NextResponse.json({ error: "Gagal menambahkan soal." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "INSTRUCTOR")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const target = searchParams.get("target") || "final";
    const questionId = searchParams.get("questionId") || "";
    if (!questionId) {
      return NextResponse.json({ error: "questionId wajib diisi." }, { status: 400 });
    }

    if (target === "module") {
      const q = await prisma.moduleQuizQuestion.findUnique({
        where: { id: questionId },
        include: { moduleQuiz: { include: { module: { include: { course: { select: { instructorId: true } } } } } } },
      });
      if (!q) return NextResponse.json({ error: "Soal tidak ditemukan." }, { status: 404 });
      if (user.role === "INSTRUCTOR" && q.moduleQuiz.module.course.instructorId !== user.id) {
        return NextResponse.json({ error: "Anda hanya dapat menghapus soal pada kursus milik Anda." }, { status: 403 });
      }
      await prisma.moduleQuizQuestion.delete({ where: { id: questionId } });
    } else {
      const q = await prisma.quizQuestion.findUnique({
        where: { id: questionId },
        include: { quiz: { include: { course: { select: { instructorId: true } } } } },
      });
      if (!q) return NextResponse.json({ error: "Soal tidak ditemukan." }, { status: 404 });
      if (user.role === "INSTRUCTOR" && q.quiz.course.instructorId !== user.id) {
        return NextResponse.json({ error: "Anda hanya dapat menghapus soal pada kursus milik Anda." }, { status: 403 });
      }
      await prisma.quizQuestion.delete({ where: { id: questionId } });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Delete question error:", err);
    return NextResponse.json({ error: "Gagal menghapus soal." }, { status: 500 });
  }
}
