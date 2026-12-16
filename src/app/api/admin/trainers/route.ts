import { NextResponse } from "next/server";
import { invalidateCatalog } from "@/lib/catalog";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

function sanitizePhotoUrl(raw: unknown): string | null {
  if (!raw) return null;
  const val = String(raw).trim();
  if (!val) return null;
  if (val.startsWith("https://") || val.startsWith("/images/")) {
    return val;
  }
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(val) && val.length <= 500_000) {
    return val;
  }
  return null;
}

function sanitizeHttpsUrl(raw: unknown): string | null {
  if (!raw) return null;
  const val = String(raw).trim();
  if (!val) return null;
  try {
    const parsed = new URL(val);
    if (parsed.protocol === "https:") return val;
  } catch {
    return null;
  }
  return null;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const trainers = await prisma.trainerProfile.findMany({
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
  });

  return NextResponse.json({ trainers });
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const name = String(body.name || "").trim();
    const title = String(body.title || "").trim();

    if (!name || !title) {
      return NextResponse.json(
        { error: "Nama trainer dan jabatan/instansi wajib diisi." },
        { status: 400 }
      );
    }

    const photoUrl = sanitizePhotoUrl(body.photoUrl);
    if (body.photoUrl && String(body.photoUrl).trim() && !photoUrl) {
      return NextResponse.json(
        { error: "Foto harus berupa URL https:// atau upload gambar JPG/PNG/WebP maksimal 350KB." },
        { status: 400 }
      );
    }

    const linkedinUrl = sanitizeHttpsUrl(body.linkedinUrl);

    const trainer = await prisma.trainerProfile.create({
      data: {
        name,
        title,
        licenses: body.licenses ? String(body.licenses).trim() : null,
        bio: body.bio ? String(body.bio).trim() : null,
        expertise: body.expertise ? String(body.expertise).trim() : null,
        photoUrl,
        linkedinUrl,
        order: Number.isFinite(Number(body.order)) ? Number(body.order) : 0,
        isActive: body.isActive !== false,
      },
    });

    invalidateCatalog();
    return NextResponse.json({ trainer }, { status: 201 });
  } catch (err) {
    console.error("Create trainer error:", err);
    return NextResponse.json({ error: "Gagal menambahkan trainer." }, { status: 500 });
  }
}
