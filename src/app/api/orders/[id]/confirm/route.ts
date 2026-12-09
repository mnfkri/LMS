import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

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
    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) {
      return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
    }

    if (order.status === "PAID") {
      return NextResponse.json({ order, alreadyPaid: true });
    }

    const updated = await prisma.order.update({
      where: { id },
      data: {
        status: "PAID",
        paidAt: new Date(),
      },
    });

    if (order.voucherCode) {
      await prisma.voucher
        .update({
          where: { code: order.voucherCode },
          data: { usedCount: { increment: 1 } },
        })
        .catch(() => {});
    }

    await prisma.enrollment.upsert({
      where: {
        userId_courseId: {
          userId: order.userId,
          courseId: order.courseId,
        },
      },
      update: {},
      create: {
        userId: order.userId,
        courseId: order.courseId,
        progressPct: 0,
      },
    });

    return NextResponse.json({ order: updated });
  } catch (err) {
    console.error("Confirm order error:", err);
    return NextResponse.json(
      { error: "Gagal mengonfirmasi pembayaran." },
      { status: 500 }
    );
  }
}
