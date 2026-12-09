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
        { error: "Hanya Admin yang dapat menolak atau membatalkan pesanan." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) {
      return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
    }

    if (order.status === "PAID") {
      return NextResponse.json(
        { error: "Pesanan yang sudah lunas tidak dapat dibatalkan di sini." },
        { status: 400 }
      );
    }

    const updated = await prisma.order.update({
      where: { id },
      data: {
        status: "CANCELLED",
        confirmedByName: user.name,
      },
    });

    return NextResponse.json({ order: updated });
  } catch (err) {
    console.error("Cancel order error:", err);
    return NextResponse.json({ error: "Gagal membatalkan pesanan." }, { status: 500 });
  }
}
