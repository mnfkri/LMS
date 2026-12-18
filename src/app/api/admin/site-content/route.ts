import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { invalidateCatalog } from "@/lib/catalog";
import { sanitizeSiteContent } from "@/lib/site-content";

export async function PUT(req: Request) {
  try {
    const admin = await getCurrentUser();
    if (!admin || admin.role !== "ADMIN") {
      return NextResponse.json({ error: "Hanya Admin yang dapat mengubah konten." }, { status: 403 });
    }
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
    }
    const clean = sanitizeSiteContent(body);
    await prisma.siteSetting.upsert({
      where: { key: "content" },
      update: { valueJson: JSON.stringify(clean), updatedByName: admin.name },
      create: { key: "content", valueJson: JSON.stringify(clean), updatedByName: admin.name },
    });
    invalidateCatalog();
    return NextResponse.json({ content: clean });
  } catch (err) {
    console.error("Site content error:", err);
    return NextResponse.json({ error: "Gagal menyimpan konten." }, { status: 500 });
  }
}
