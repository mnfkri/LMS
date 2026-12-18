import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "INSTRUCTOR")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // Instructors only see participants of their own courses (same isolation as the editor).
  const courseScope = user.role === "INSTRUCTOR" ? { course: { instructorId: user.id } } : {};

  const enrollments = await prisma.enrollment.findMany({
    where: courseScope,
    include: {
      user: { select: { name: true, email: true, segment: true, organization: true } },
      course: { select: { title: true, level: true, audience: true } },
    },
    orderBy: { enrolledAt: "desc" },
  });

  const certificates = await prisma.certificate.findMany({
    where: user.role === "INSTRUCTOR" ? { course: { instructorId: user.id } } : {},
  });
  const certMap = new Map(
    certificates.map((c) => [`${c.userId}_${c.courseId}`, c])
  );

  const header = [
    "Nama Peserta",
    "Email",
    "Segmen",
    "Instansi",
    "Kursus",
    "Level",
    "Progres (%)",
    "Status",
    "Skor Sertifikat",
    "No Sertifikat",
  ];

  const rows = enrollments.map((e) => {
    const cert = certMap.get(`${e.userId}_${e.courseId}`);
    return [
      e.user.name,
      e.user.email,
      e.user.segment,
      e.user.organization || "-",
      e.course.title,
      e.course.level,
      String(e.progressPct),
      cert ? "Lulus & Bersertifikat" : e.progressPct === 100 ? "Materi Selesai" : "Sedang Belajar",
      cert ? String(cert.score) : "-",
      cert ? cert.certificateNo : "-",
    ]
      .map((val) => {
        const str = String(val);
        const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
        return `"${safe.replace(/"/g, '""')}"`;
      })
      .join(",");
  });

  const csv = [header.join(","), ...rows].join("\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="laporan-progres-absolfin-lms.csv"`,
    },
  });
}
