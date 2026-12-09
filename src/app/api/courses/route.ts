import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { slugify } from "@/lib/format";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const audience = searchParams.get("audience");
  const level = searchParams.get("level");
  const q = searchParams.get("q")?.trim();

  const where: Record<string, unknown> = { published: true };
  if (audience && audience !== "ALL") where.audience = audience;
  if (level && level !== "ALL") where.level = level;

  const courses = await prisma.course.findMany({
    where,
    include: {
      instructor: { select: { name: true, organization: true } },
      modules: { include: { _count: { select: { lessons: true } } } },
      _count: { select: { enrollments: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  const filtered = q
    ? courses.filter(
        (c) =>
          c.title.toLowerCase().includes(q.toLowerCase()) ||
          c.subtitle.toLowerCase().includes(q.toLowerCase()) ||
          c.category.toLowerCase().includes(q.toLowerCase())
      )
    : courses;

  return NextResponse.json({ courses: filtered });
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "INSTRUCTOR")) {
      return NextResponse.json(
        { error: "Akses ditolak. Hanya Instruktur atau Admin yang dapat membuat kursus." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const title = String(body.title || "").trim();
    const code = body.code ? String(body.code).trim().toUpperCase() : null;
    const subtitle = String(body.subtitle || "").trim();
    const description = String(body.description || "").trim();
    const level = ["PEMULA", "MENENGAH", "LANJUTAN"].includes(body.level)
      ? body.level
      : "PEMULA";
    const audience = ["UMUM", "MAHASISWA", "KORPORAT"].includes(body.audience)
      ? body.audience
      : "UMUM";
    const category = String(body.category || "Sertifikasi Profesi OJK").trim();
    const durationHours = Math.max(1, Number(body.durationHours) || 6);
    const price = Math.max(0, Number(body.price) || 0);
    const thumbnail =
      body.thumbnail && String(body.thumbnail).startsWith("/images/")
        ? String(body.thumbnail)
        : "/images/course-pasar-modal.jpg";

    if (!title || !subtitle || !description) {
      return NextResponse.json(
        { error: "Judul, ringkasan, dan deskripsi kursus wajib diisi." },
        { status: 400 }
      );
    }

    const baseSlug = slugify(title) || "kursus-absolfin";
    const existingCount = await prisma.course.count({
      where: { slug: { startsWith: baseSlug } },
    });
    const slug = existingCount > 0 ? `${baseSlug}-${existingCount + 1}` : baseSlug;

    const moduleTitle = String(body.moduleTitle || "Modul 1: Pengantar & Konsep Inti").trim();
    const lessonTitle = String(body.lessonTitle || "Materi Pembuka & Kerangka Belajar").trim();
    const lessonContent = String(
      body.lessonContent ||
        "### Ringkasan Materi\nMateri ini memperkenalkan konsep utama pasar modal yang menjadi fondasi modul berikutnya."
    ).trim();
    const videoUrl = body.videoUrl ? String(body.videoUrl).trim() : null;
    const pptUrl = body.pptUrl ? String(body.pptUrl).trim() : null;
    const minWatchSec = Math.max(0, Number(body.minWatchSec) || 10);

    const assignedInstructorId =
      user.role === "ADMIN" && body.instructorId
        ? String(body.instructorId).trim()
        : user.id;

    const course = await prisma.course.create({
      data: {
        slug,
        code,
        title,
        subtitle,
        description,
        level,
        audience,
        category,
        durationHours,
        price,
        accessDays: 365,
        thumbnail,
        published: body.published !== false,
        instructorId: assignedInstructorId,
        modules: {
          create: [
            {
              order: 1,
              title: moduleTitle,
              description: "Modul pembelajaran inti pada program ini.",
              lessons: {
                create: [
                  {
                    order: 1,
                    title: lessonTitle,
                    type: videoUrl ? "VIDEO" : pptUrl ? "PPT" : "ARTICLE",
                    durationMin: 15,
                    minWatchSec,
                    content: lessonContent,
                    videoUrl,
                    pptUrl,
                  },
                ],
              },
              moduleQuiz: {
                create: {
                  title: `Mini-Quiz Modul 1: ${moduleTitle}`,
                  passingScore: 70,
                  questions: {
                    create: [
                      {
                        order: 1,
                        prompt: `Manakah prinsip utama dalam program "${title}"?`,
                        optionsJson: JSON.stringify([
                          "Mengutamakan analisis objektif, regulasi OJK, dan manajemen risiko",
                          "Mengabaikan prinsip kepatuhan pasar modal",
                          "Bertransaksi tanpa riset fundamental",
                          "Menjanjikan imbal hasil pasti tanpa risiko",
                        ]),
                        correctIndex: 0,
                        explanation: "Setiap profesional dan investor pasar modal wajib mengedepankan analisis objektif serta kepatuhan regulasi.",
                      },
                    ],
                  },
                },
              },
            },
          ],
        },
        quiz: {
          create: {
            title: `Ujian Akhir: ${title}`,
            passingScore: 75,
            timeLimitMin: 15,
            questions: {
              create: [
                {
                  order: 1,
                  prompt: `Apa tujuan utama mempelajari materi dalam kursus "${title}"?`,
                  optionsJson: JSON.stringify([
                    "Meningkatkan kompetensi & pengambilan keputusan berbasis analisis di pasar modal",
                    "Mengabaikan manajemen risiko investasi",
                    "Bertransaksi tanpa memahami regulasi OJK",
                    "Mengikuti rumor pasar tanpa riset",
                  ]),
                  correctIndex: 0,
                  explanation:
                    "Keputusan di pasar modal harus selalu berlandaskan analisis objektif, literasi regulasi, dan manajemen risiko.",
                },
              ],
            },
          },
        },
      },
    });

    return NextResponse.json({ course }, { status: 201 });
  } catch (err) {
    console.error("Create course error:", err);
    return NextResponse.json(
      { error: "Gagal membuat kursus baru." },
      { status: 500 }
    );
  }
}
