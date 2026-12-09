import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Silakan masuk terlebih dahulu untuk mendaftar kursus." },
      { status: 401 }
    );
  }

  const { slug } = await context.params;
  const course = await prisma.course.findUnique({ where: { slug } });
  if (!course) {
    return NextResponse.json({ error: "Kursus tidak ditemukan." }, { status: 404 });
  }

  // Security: prevent bypassing paid checkout for paid courses
  const isStaff = user.role === "ADMIN" || user.role === "INSTRUCTOR";
  if (course.price > 0 && !isStaff) {
    return NextResponse.json(
      { error: "Program ini berbayar. Silakan selesaikan pembelian atau gunakan kode voucher melalui halaman Checkout." },
      { status: 403 }
    );
  }

  const expiresAt = new Date(
    Date.now() + (course.accessDays || 365) * 24 * 60 * 60 * 1000
  );

  const enrollment = await prisma.enrollment.upsert({
    where: {
      userId_courseId: {
        userId: user.id,
        courseId: course.id,
      },
    },
    update: { expiresAt },
    create: {
      userId: user.id,
      courseId: course.id,
      progressPct: 0,
      expiresAt,
    },
  });

  return NextResponse.json({ enrollment });
}
