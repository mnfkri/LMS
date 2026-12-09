import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { lockDriveFolderFiles } from "@/lib/google-drive";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "INSTRUCTOR")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    const course = await prisma.course.findUnique({
      where: { id },
      select: { instructorId: true, driveFolderId: true },
    });

    if (!course) {
      return NextResponse.json({ error: "Kursus tidak ditemukan." }, { status: 404 });
    }
    if (user.role === "INSTRUCTOR" && course.instructorId !== user.id) {
      return NextResponse.json(
        { error: "Anda hanya dapat mengelola pelatihan milik Anda sendiri." },
        { status: 403 }
      );
    }

    const result = await lockDriveFolderFiles(course.driveFolderId);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error || "Gagal mengunci file Google Drive.", skipped: result.skipped },
        { status: result.skipped ? 400 : 502 }
      );
    }

    const folderLabel = result.folderName ? ` di folder "${result.folderName}"` : "";
    const failedNote = result.failedCount ? ` (${result.failedCount} file gagal dikunci)` : "";
    return NextResponse.json({
      ok: true,
      lockedCount: result.lockedCount,
      alreadyLockedCount: result.alreadyLockedCount,
      totalFilesFound: result.totalFilesFound ?? 0,
      message: `Terdeteksi ${result.totalFilesFound ?? 0} file${folderLabel}: ${result.lockedCount} file baru dikunci anti-download/anti-copy, ${result.alreadyLockedCount} sudah terkunci${failedNote}.`,
    });
  } catch (err) {
    console.error("Lock Drive course endpoint error:", err);
    return NextResponse.json({ error: "Gagal mengunci file Google Drive." }, { status: 500 });
  }
}
