import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const code = String(body.code || "").trim().toUpperCase();
    const courseId = body.courseId ? String(body.courseId) : null;
    const baseAmount = Math.max(0, Number(body.baseAmount) || 0);

    if (!code) {
      return NextResponse.json({ error: "Masukkan kode voucher." }, { status: 400 });
    }

    const voucher = await prisma.voucher.findUnique({ where: { code } });
    if (!voucher || !voucher.active) {
      return NextResponse.json({ error: "Kode voucher tidak ditemukan atau tidak aktif." }, { status: 404 });
    }

    if (voucher.expiresAt && voucher.expiresAt < new Date()) {
      return NextResponse.json({ error: "Kode voucher sudah kedaluwarsa." }, { status: 400 });
    }

    if (voucher.usedCount >= voucher.maxUses) {
      return NextResponse.json({ error: "Kuota pemakaian voucher ini sudah habis." }, { status: 400 });
    }

    if (voucher.courseId && courseId && voucher.courseId !== courseId) {
      return NextResponse.json(
        { error: "Voucher ini hanya berlaku untuk program pelatihan tertentu." },
        { status: 400 }
      );
    }

    const discountAmount = Math.round((baseAmount * voucher.discountPercent) / 100);
    const finalAmount = Math.max(0, baseAmount - discountAmount);

    return NextResponse.json({
      valid: true,
      code: voucher.code,
      description: voucher.description,
      discountPercent: voucher.discountPercent,
      discountAmount,
      finalAmount,
      remainingQuota: voucher.maxUses - voucher.usedCount,
    });
  } catch (err) {
    console.error("Validate voucher error:", err);
    return NextResponse.json({ error: "Gagal memvalidasi voucher." }, { status: 500 });
  }
}
