import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { CurriculumEditor } from "@/components/CurriculumEditor";

export default async function AdminCourseEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "INSTRUCTOR")) {
    redirect("/dashboard");
  }

  const { id } = await params;
  const course = await prisma.course.findUnique({
    where: { id },
    include: {
      modules: {
        orderBy: { order: "asc" },
        include: {
          lessons: { orderBy: { order: "asc" } },
          moduleQuiz: {
            include: { questions: { orderBy: { order: "asc" }, select: { id: true, order: true, prompt: true } } },
          },
        },
      },
      quiz: {
        include: { questions: { orderBy: { order: "asc" }, select: { id: true, order: true, prompt: true } } },
      },
    },
  });

  if (!course) notFound();
  if (user.role === "INSTRUCTOR" && course.instructorId !== user.id) {
    redirect("/dashboard");
  }

  return (
    <div className="section">
      <div className="container" style={{ maxWidth: 960 }}>
        <Link href="/dashboard" className="btn btn-ghost btn-sm" style={{ paddingLeft: 0, marginBottom: 16 }}>
          <ArrowLeft size={16} strokeWidth={1.5} />
          <span>{user.role === "INSTRUCTOR" ? "Kembali ke Panel Pengajar" : "Kembali ke Panel Admin"}</span>
        </Link>

        <div style={{ marginBottom: 24 }}>
          <p className="hero-eyebrow" style={{ marginBottom: 8 }}>Kelola Materi Video, PPT &amp; Add-On Excel</p>
          <h1 className="section-title">{course.title}</h1>
        </div>

        <CurriculumEditor course={course} />
      </div>
    </div>
  );
}
