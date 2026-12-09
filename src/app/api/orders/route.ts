import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { parsePricingTiers } from "@/lib/format";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }

    const body = await req.json();
    const courseId = String(body.courseId || "");
    const tierKey = String(body.tierKey || "reguler");
    const voucherCodeRaw = body.voucherCode ? String(body.voucherCode).trim().toUpperCase() : "";
    const paymentMethodRaw = String(body.paymentMethod || "TRANSFER_MANUAL");
    const paymentNote = body.paymentNote ? String(body.paymentNote).trim() : null;

    const course = await prisma.course.findUnique({ where: { id: courseId } });
    if (!course) {
      return NextResponse.json({ error: "Program pelatihan tidak ditemukan." }, { status: 404 });
    }

    const tiers = parsePricingTiers(course.pricingTiersJson, course.price);
    const chosenTier = tiers.find((t) => t.key === tierKey) || tiers[0];
    const baseAmount = chosenTier.price;

    let discountAmount = 0;
    let appliedVoucherId: string | null = null;
    let appliedVoucherCode: string | null = null;

    if (voucherCodeRaw) {
      const voucher = await prisma.voucher.findUnique({ where: { code: voucherCodeRaw } });
      if (
        !voucher ||
        !voucher.active ||
        (voucher.expiresAt && voucher.expiresAt < new Date()) ||
        voucher.usedCount >= voucher.maxUses ||
        (voucher.courseId && voucher.courseId !== course.id)
      ) {
        return NextResponse.json(
          { error: "Kode voucher tidak valid atau kuota sudah habis." },
          { status: 400 }
        );
      }
      discountAmount = Math.round((baseAmount * voucher.discountPercent) / 100);
      appliedVoucherId = voucher.id;
      appliedVoucherCode = voucher.code;
    }

    const finalAmount = Math.max(0, baseAmount - discountAmount);
    const isInstantPaid = finalAmount === 0 || paymentMethodRaw === "DEMO_INSTANT";
    const paymentMethod =
      finalAmount === 0
        ? "VOUCHER_100"
        : paymentMethodRaw === "DEMO_INSTANT"
          ? "DEMO_INSTANT"
          : "TRANSFER_MANUAL";

    const count = await prisma.order.count();
    const invoiceNo = `INV-${new Date().getFullYear()}-${String(count + 1001).padStart(4, "0")}`;

    const order = await prisma.order.create({
      data: {
        invoiceNo,
        userId: user.id,
        courseId: course.id,
        tierLabel: chosenTier.label,
        baseAmount,
        discountAmount,
        finalAmount,
        voucherCode: appliedVoucherCode,
        status: isInstantPaid ? "PAID" : "PENDING",
        paymentMethod,
        paymentNote,
        paidAt: isInstantPaid ? new Date() : null,
      },
    });

    if (appliedVoucherId && isInstantPaid) {
      await prisma.voucher.update({
        where: { id: appliedVoucherId },
        data: { usedCount: { increment: 1 } },
      });
    }

    if (isInstantPaid) {
      await prisma.enrollment.upsert({
        where: { userId_courseId: { userId: user.id, courseId: course.id } },
        update: {},
        create: {
          userId: user.id,
          courseId: course.id,
          progressPct: 0,
        },
      });
    }

    return NextResponse.json(
      {
        order,
        unlocked: isInstantPaid,
        courseSlug: course.slug,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create order error:", err);
    return NextResponse.json({ error: "Gagal memproses pesanan." }, { status: 500 });
  }
}
