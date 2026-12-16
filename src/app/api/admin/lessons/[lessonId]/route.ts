import { NextResponse } from "next/server";
import { invalidateCatalog } from "@/lib/catalog";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ lessonId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "INSTRUCTOR")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { lessonId } = await context.params;
    const existing = await prisma.lesson.findUnique({
      where: { id: lessonId },
      include: { module: { include: { course: { select: { instructorId: true } } } } },
    });

    if (!existing) {
      return NextResponse.json({ error: "Materi tidak ditemukan." }, { status: 404 });
    }
    if (user.role === "INSTRUCTOR" && existing.module.course.instructorId !== user.id) {
      return NextResponse.json(
        { error: "Anda hanya dapat mengedit materi pada pelatihan milik Anda." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const title = body.title !== undefined ? String(body.title).trim() : existing.title;
    if (!title) {
      return NextResponse.json({ error: "Judul materi wajib diisi." }, { status: 400 });
    }

    const videoUrl = body.videoUrl !== undefined ? (String(body.videoUrl).trim() || null) : existing.videoUrl;
    const pptUrl = body.pptUrl !== undefined ? (String(body.pptUrl).trim() || null) : existing.pptUrl;
    const excelUrl = body.excelUrl !== undefined ? (String(body.excelUrl).trim() || null) : existing.excelUrl;
    const excelLabel = body.excelLabel !== undefined ? (String(body.excelLabel).trim() || null) : existing.excelLabel;
    const durationMin =
      body.durationMin !== undefined ? Math.max(1, Number(body.durationMin) || 15) : existing.durationMin;
    const minWatchSec =
      body.minWatchSec !== undefined ? Math.max(0, Number(body.minWatchSec) || 0) : existing.minWatchSec;
    const isFreePreview =
      typeof body.isFreePreview === "boolean" ? body.isFreePreview : existing.isFreePreview;
    const content =
      body.content !== undefined ? String(body.content).trim() || existing.content : existing.content;
    const type = videoUrl ? "VIDEO" : pptUrl ? "PPT" : "ARTICLE";

    const updated = await prisma.lesson.update({
      where: { id: lessonId },
      data: {
        title,
        type,
        durationMin,
        minWatchSec,
        isFreePreview,
        videoUrl,
        pptUrl,
        excelUrl,
        excelLabel,
        content,
      },
    });

    invalidateCatalog();
    return NextResponse.json({ lesson: updated });
  } catch (err) {
    console.error("Update lesson error:", err);
    return NextResponse.json({ error: "Gagal memperbarui materi." }, { status: 500 });
  }
}
