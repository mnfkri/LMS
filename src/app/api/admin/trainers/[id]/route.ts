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

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await req.json();

    let photoUrl: string | null | undefined = undefined;
    if (body.photoUrl !== undefined) {
      const raw = String(body.photoUrl || "").trim();
      if (!raw) {
        photoUrl = null;
      } else {
        const sanitized = sanitizePhotoUrl(raw);
        if (!sanitized) {
          return NextResponse.json(
            { error: "Foto harus berupa URL https:// atau upload gambar JPG/PNG/WebP maksimal 350KB." },
            { status: 400 }
          );
        }
        photoUrl = sanitized;
      }
    }

    const trainer = await prisma.trainerProfile.update({
      where: { id },
      data: {
        name: body.name !== undefined ? String(body.name).trim() : undefined,
        title: body.title !== undefined ? String(body.title).trim() : undefined,
        licenses: body.licenses !== undefined ? String(body.licenses || "").trim() || null : undefined,
        bio: body.bio !== undefined ? String(body.bio || "").trim() || null : undefined,
        expertise: body.expertise !== undefined ? String(body.expertise || "").trim() || null : undefined,
        photoUrl,
        linkedinUrl:
          body.linkedinUrl !== undefined ? sanitizeHttpsUrl(body.linkedinUrl) : undefined,
        order: body.order !== undefined ? Number(body.order) || 0 : undefined,
        isActive: typeof body.isActive === "boolean" ? body.isActive : undefined,
      },
    });

    invalidateCatalog();
    return NextResponse.json({ trainer });
  } catch (err) {
    console.error("Update trainer error:", err);
    return NextResponse.json({ error: "Gagal memperbarui data trainer." }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    await prisma.trainerProfile.delete({ where: { id } });
    invalidateCatalog();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Delete trainer error:", err);
    return NextResponse.json({ error: "Gagal menghapus trainer." }, { status: 500 });
  }
}
