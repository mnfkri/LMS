import { NextResponse } from "next/server";
import { invalidateCatalog } from "@/lib/catalog";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "INSTRUCTOR")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id: courseId } = await context.params;
    const existing = await prisma.course.findUnique({ where: { id: courseId }, select: { instructorId: true } });
    if (!existing) {
      return NextResponse.json({ error: "Kursus tidak ditemukan." }, { status: 404 });
    }
    if (user.role === "INSTRUCTOR" && existing.instructorId !== user.id) {
      return NextResponse.json({ error: "Anda hanya dapat menambah modul pada pelatihan milik Anda." }, { status: 403 });
    }

    const body = await req.json();
    const title = String(body.title || "").trim();
    const description = String(body.description || "Modul pembelajaran pasar modal.").trim();

    if (!title) {
      return NextResponse.json({ error: "Judul modul wajib diisi." }, { status: 400 });
    }

    const count = await prisma.module.count({ where: { courseId } });

    const created = await prisma.module.create({
      data: {
        courseId,
        order: count + 1,
        title,
        description,
        moduleQuiz: {
          create: {
            title: `Mini-Quiz Modul ${count + 1}: ${title}`,
            passingScore: 70,
          },
        },
      },
      include: { moduleQuiz: true },
    });

    invalidateCatalog();
    return NextResponse.json({ module: created }, { status: 201 });
  } catch (err) {
    console.error("Create module error:", err);
    return NextResponse.json({ error: "Gagal menambahkan modul." }, { status: 500 });
  }
}
