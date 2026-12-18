import { NextResponse } from "next/server";
import { invalidateCatalog } from "@/lib/catalog";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(
  req: Request,
  context: { params: Promise<{ moduleId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "INSTRUCTOR")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { moduleId } = await context.params;
    const mod = await prisma.module.findUnique({
      where: { id: moduleId },
      include: { course: { select: { instructorId: true } } },
    });
    if (!mod) {
      return NextResponse.json({ error: "Modul tidak ditemukan." }, { status: 404 });
    }
    if (user.role === "INSTRUCTOR" && mod.course.instructorId !== user.id) {
      return NextResponse.json({ error: "Anda hanya dapat mengelola materi pada pelatihan milik Anda." }, { status: 403 });
    }

    const body = await req.json();
    const title = String(body.title || "").trim();
    const type = ["VIDEO", "PPT", "ARTICLE", "DOCUMENT"].includes(body.type)
      ? body.type
      : "VIDEO";
    const durationMin = Math.max(1, Number(body.durationMin) || 15);
    const minWatchSec = Math.max(0, Number(body.minWatchSec) || 10);
    const isFreePreview = Boolean(body.isFreePreview);
    const videoUrl = body.videoUrl ? String(body.videoUrl).trim() : null;
    const pptUrl = body.pptUrl ? String(body.pptUrl).trim() : null;
    const excelUrl = body.excelUrl ? String(body.excelUrl).trim() : null;
    const excelLabel = body.excelLabel ? String(body.excelLabel).trim() : null;
    const attachmentName = body.attachmentName ? String(body.attachmentName).trim() : null;
    const content = String(body.content || "### Ringkasan Materi\nMateri pembelajaran.").trim();

    if (!title) {
      return NextResponse.json({ error: "Judul materi wajib diisi." }, { status: 400 });
    }

    const count = await prisma.lesson.count({ where: { moduleId } });

    const lesson = await prisma.lesson.create({
      data: {
        moduleId,
        order: count + 1,
        title,
        type,
        durationMin,
        minWatchSec,
        isFreePreview,
        videoUrl,
        pptUrl,
        excelUrl,
        excelLabel,
        attachmentName,
        content,
      },
    });

    invalidateCatalog();
    return NextResponse.json({ lesson }, { status: 201 });
  } catch (err) {
    console.error("Create lesson error:", err);
    return NextResponse.json({ error: "Gagal menambahkan materi." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "INSTRUCTOR")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const lessonId = searchParams.get("lessonId");
  if (!lessonId) {
    return NextResponse.json({ error: "lessonId wajib diisi." }, { status: 400 });
  }

  const les = await prisma.lesson.findUnique({
    where: { id: lessonId },
    include: { module: { include: { course: { select: { instructorId: true } } } } },
  });
  if (!les) return NextResponse.json({ error: "Materi tidak ditemukan." }, { status: 404 });
  if (user.role === "INSTRUCTOR" && les.module.course.instructorId !== user.id) {
    return NextResponse.json({ error: "Anda hanya dapat menghapus materi pada pelatihan milik Anda." }, { status: 403 });
  }

  await prisma.lesson.delete({ where: { id: lessonId } });
  invalidateCatalog();
  return NextResponse.json({ ok: true });
}
