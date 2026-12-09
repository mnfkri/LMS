import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { grantDriveFolderViewer, revokeDriveFolderAccess } from "@/lib/google-drive";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getCurrentUser();
    if (!admin || admin.role !== "ADMIN") {
      return NextResponse.json({ error: "Hanya Admin yang dapat mengelola akses Google Drive." }, { status: 403 });
    }

    const { id } = await context.params;
    const enrollment = await prisma.enrollment.findUnique({
      where: { id },
      include: {
        user: { select: { email: true } },
        course: { select: { driveFolderId: true } },
      },
    });

    if (!enrollment) {
      return NextResponse.json({ error: "Enrollment tidak ditemukan." }, { status: 404 });
    }

    if (!enrollment.course.driveFolderId) {
      return NextResponse.json(
        { error: "Kursus ini belum memiliki Google Drive Folder ID. Atur di Editor Kurikulum terlebih dahulu." },
        { status: 400 }
      );
    }

    const result = await grantDriveFolderViewer(
      enrollment.course.driveFolderId,
      enrollment.user.email
    );

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error || "Gagal memberikan akses Google Drive." },
        { status: 400 }
      );
    }

    const updated = await prisma.enrollment.update({
      where: { id },
      data: {
        drivePermissionId: result.permissionId || null,
        driveAccessGrantedAt: new Date(),
      },
    });

    return NextResponse.json({ enrollment: updated, permissionId: result.permissionId });
  } catch (err) {
    console.error("Sync Drive error:", err);
    return NextResponse.json({ error: "Gagal sinkronisasi akses Google Drive." }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getCurrentUser();
    if (!admin || admin.role !== "ADMIN") {
      return NextResponse.json({ error: "Hanya Admin yang dapat mencabut akses Google Drive." }, { status: 403 });
    }

    const { id } = await context.params;
    const enrollment = await prisma.enrollment.findUnique({
      where: { id },
      include: { course: { select: { driveFolderId: true } } },
    });

    if (!enrollment) {
      return NextResponse.json({ error: "Enrollment tidak ditemukan." }, { status: 404 });
    }

    if (enrollment.course.driveFolderId && enrollment.drivePermissionId) {
      const result = await revokeDriveFolderAccess(
        enrollment.course.driveFolderId,
        enrollment.drivePermissionId
      );
      if (!result.ok && !result.skipped) {
        return NextResponse.json(
          { error: result.error || "Gagal mencabut izin dari Google Drive." },
          { status: 400 }
        );
      }
    }

    const updated = await prisma.enrollment.update({
      where: { id },
      data: {
        drivePermissionId: null,
        driveAccessGrantedAt: null,
      },
    });

    return NextResponse.json({ enrollment: updated });
  } catch (err) {
    console.error("Revoke Drive error:", err);
    return NextResponse.json({ error: "Gagal mencabut akses Google Drive." }, { status: 500 });
  }
}
