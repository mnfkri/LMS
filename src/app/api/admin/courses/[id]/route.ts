import { NextResponse } from "next/server";
import { invalidateCatalog } from "@/lib/catalog";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { extractDriveFolderId, lockDriveFolderFiles } from "@/lib/google-drive";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "INSTRUCTOR")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    const existing = await prisma.course.findUnique({ where: { id }, select: { instructorId: true } });
    if (!existing) {
      return NextResponse.json({ error: "Kursus tidak ditemukan." }, { status: 404 });
    }
    if (user.role === "INSTRUCTOR" && existing.instructorId !== user.id) {
      return NextResponse.json({ error: "Anda hanya dapat mengedit pelatihan milik Anda sendiri." }, { status: 403 });
    }

    const body = await req.json();

    const updated = await prisma.course.update({
      where: { id },
      data: {
        title: body.title ? String(body.title).trim() : undefined,
        subtitle: body.subtitle ? String(body.subtitle).trim() : undefined,
        price: typeof body.price === "number" ? Math.max(0, body.price) : undefined,
        accessDays:
          typeof body.accessDays === "number"
            ? Math.max(1, body.accessDays)
            : undefined,
        driveFolderId:
          body.driveFolderId !== undefined
            ? extractDriveFolderId(String(body.driveFolderId || ""))
            : undefined,
        requireFinalQuiz:
          typeof body.requireFinalQuiz === "boolean" ? body.requireFinalQuiz : undefined,
        thumbnail: body.thumbnail ? String(body.thumbnail).trim() : undefined,
        published: typeof body.published === "boolean" ? body.published : undefined,
      },
    });

    if (updated.driveFolderId && body.driveFolderId !== undefined) {
      await lockDriveFolderFiles(updated.driveFolderId).catch((err) => {
        console.warn("Auto-lock Drive on course save warning:", err);
      });
    }

    invalidateCatalog();
    return NextResponse.json({ course: updated });
  } catch (err) {
    console.error("Update course error:", err);
    return NextResponse.json({ error: "Gagal memperbarui kursus." }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "INSTRUCTOR")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    const existing = await prisma.course.findUnique({
      where: { id },
      select: { instructorId: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Kursus tidak ditemukan." }, { status: 404 });
    }
    if (user.role === "INSTRUCTOR" && existing.instructorId !== user.id) {
      return NextResponse.json(
        { error: "Anda hanya dapat menghapus pelatihan milik Anda sendiri." },
        { status: 403 }
      );
    }

    await prisma.course.delete({ where: { id } });
    invalidateCatalog();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Delete course error:", err);
    return NextResponse.json({ error: "Gagal menghapus kursus." }, { status: 500 });
  }
}
