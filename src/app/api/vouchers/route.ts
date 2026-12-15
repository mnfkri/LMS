import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "INSTRUCTOR")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const vouchers = await prisma.voucher.findMany({
    // Instructors only see vouchers tied to their own courses; global codes stay Admin-only.
    where: user.role === "INSTRUCTOR" ? { course: { instructorId: user.id } } : {},
    include: { course: { select: { title: true, code: true } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ vouchers });
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Hanya Admin yang dapat membuat kode voucher." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const code = String(body.code || "")
      .trim()
      .toUpperCase()
      .replace(/\s+/g, "-");
    const description = String(body.description || "Voucher Pelatihan Absolfin").trim();
    const discountPercent = Math.min(100, Math.max(1, Number(body.discountPercent) || 100));
    const maxUses = Math.max(1, Number(body.maxUses) || 50);
    const courseId = body.courseId ? String(body.courseId) : null;

    if (!code || code.length < 4) {
      return NextResponse.json(
        { error: "Kode voucher minimal 4 karakter (contoh: KSPM-UGM-100)." },
        { status: 400 }
      );
    }

    const existing = await prisma.voucher.findUnique({ where: { code } });
    if (existing) {
      return NextResponse.json({ error: "Kode voucher sudah digunakan." }, { status: 409 });
    }

    const voucher = await prisma.voucher.create({
      data: {
        code,
        description,
        discountPercent,
        maxUses,
        courseId: courseId || null,
        active: true,
      },
    });

    return NextResponse.json({ voucher }, { status: 201 });
  } catch (err) {
    console.error("Create voucher error:", err);
    return NextResponse.json({ error: "Gagal membuat voucher." }, { status: 500 });
  }
}
