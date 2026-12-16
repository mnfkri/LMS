import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }
    // Throttle code guessing (best-effort: in-memory per instance).
    const rl = await checkRateLimit(`voucher:${user.id}`, 15, 10 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak percobaan kode voucher. Coba lagi beberapa menit lagi." },
        { status: 429 }
      );
    }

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
