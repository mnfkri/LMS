import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { grantDriveFolderViewer } from "@/lib/google-drive";

export async function PATCH(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Hanya Admin yang dapat mengonfirmasi pembayaran." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        course: { select: { accessDays: true, driveFolderId: true } },
        user: { select: { email: true } },
      },
    });
    if (!order) {
      return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
    }

    if (order.status === "PAID") {
      return NextResponse.json({ order, alreadyPaid: true });
    }
    if (order.status === "CANCELLED") {
      return NextResponse.json(
        { error: "Pesanan ini sudah dibatalkan. Minta peserta membuat pesanan baru." },
        { status: 409 }
      );
    }

    // Atomic claim: only one concurrent confirmation can move PENDING -> PAID.
    // Orders created before slot reservation existed (voucherReserved=false) claim their slot here.
    const claimed = await prisma.$transaction(async (tx) => {
      const res = await tx.order.updateMany({
        where: { id, status: "PENDING" },
        data: { status: "PAID", confirmedByName: user.name, paidAt: new Date() },
      });
      if (res.count === 1 && order.voucherCode && !order.voucherReserved) {
        await tx.$executeRaw`UPDATE "Voucher" SET "usedCount" = "usedCount" + 1 WHERE "code" = ${order.voucherCode}`;
        await tx.order.update({ where: { id }, data: { voucherReserved: true } });
      }
      return res;
    });
    if (claimed.count === 0) {
      return NextResponse.json({ order, alreadyPaid: true });
    }
    const updated = await prisma.order.findUniqueOrThrow({ where: { id } });

    const expiresAt = new Date(
      Date.now() + (order.course.accessDays || 365) * 24 * 60 * 60 * 1000
    );

    const driveRes = order.course.driveFolderId
      ? await grantDriveFolderViewer(order.course.driveFolderId, order.user.email)
      : null;

    await prisma.enrollment.upsert({
      where: {
        userId_courseId: {
          userId: order.userId,
          courseId: order.courseId,
        },
      },
      update: {
        expiresAt,
        ...(driveRes?.ok && driveRes.permissionId
          ? { drivePermissionId: driveRes.permissionId, driveAccessGrantedAt: new Date() }
          : {}),
      },
      create: {
        userId: order.userId,
        courseId: order.courseId,
        progressPct: 0,
        expiresAt,
        drivePermissionId: driveRes?.ok ? driveRes.permissionId || null : null,
        driveAccessGrantedAt: driveRes?.ok ? new Date() : null,
      },
    });

    return NextResponse.json({
      order: updated,
      driveAccess: driveRes,
    });
  } catch (err) {
    console.error("Confirm order error:", err);
    return NextResponse.json(
      { error: "Gagal mengonfirmasi pembayaran." },
      { status: 500 }
    );
  }
}
