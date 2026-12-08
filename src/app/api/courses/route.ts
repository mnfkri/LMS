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
    const subtitle = String(body.subtitle || "").trim();
    const description = String(body.description || "").trim();
    const level = ["PEMULA", "MENENGAH", "LANJUTAN"].includes(body.level)
      ? body.level
      : "PEMULA";
    const audience = ["UMUM", "MAHASISWA", "KORPORAT"].includes(body.audience)
      ? body.audience
      : "UMUM";
    const category = String(body.category || "Pasar Modal").trim();
    const durationHours = Math.max(1, Number(body.durationHours) || 3);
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

    const course = await prisma.course.create({
      data: {
        slug,
        title,
        subtitle,
        description,
        level,
        audience,
        category,
        durationHours,
        thumbnail,
        published: true,
        instructorId: user.id,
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
                    type: "ARTICLE",
                    durationMin: 15,
                    content: lessonContent,
                  },
                ],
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
                  prompt:
                    body.quizPrompt ||
                    `Apa tujuan utama mempelajari materi dalam kursus "${title}"?`,
                  optionsJson: JSON.stringify(
                    Array.isArray(body.quizOptions) && body.quizOptions.length >= 2
                      ? body.quizOptions
                      : [
                          "Meningkatkan literasi & pengambilan keputusan berbasis analisis di pasar modal",
                          "Mengabaikan manajemen risiko investasi",
                          "Bertransaksi tanpa memahami regulasi OJK",
                          "Mengikuti rumor pasar tanpa riset",
                        ]
                  ),
                  correctIndex: Number(body.quizCorrectIndex) || 0,
                  explanation:
                    body.quizExplanation ||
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
