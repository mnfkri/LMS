import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getCurrentUser();
    if (!admin || admin.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Hanya Admin yang dapat mengubah status voucher." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const body = await req.json();
    const active = Boolean(body.active);

    const updated = await prisma.voucher.update({
      where: { id },
      data: { active },
    });

    return NextResponse.json({ voucher: updated });
  } catch (err) {
    console.error("Toggle voucher error:", err);
    return NextResponse.json({ error: "Gagal mengubah status voucher." }, { status: 500 });
  }
}
