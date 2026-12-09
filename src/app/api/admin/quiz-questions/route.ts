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
      const count = await prisma.moduleQuizQuestion.count({
        where: { moduleQuizId: targetId },
      });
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
      const count = await prisma.quizQuestion.count({
        where: { quizId: targetId },
      });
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
