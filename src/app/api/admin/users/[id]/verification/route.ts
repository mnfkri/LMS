import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const VALID_MONTHS = 12;

// Interim manual verification (Fase 1): an Admin marks an account as a verified Mahasiswa/Dosen
// after checking documents out-of-band. Fase 2 replaces this with the document upload queue.
export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getCurrentUser();
    if (!admin || admin.role !== "ADMIN") {
      return NextResponse.json({ error: "Hanya Admin yang dapat mengubah verifikasi." }, { status: 403 });
    }
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const type = String(body.type || "");

    if (type === "NONE") {
      const user = await prisma.user.update({
        where: { id },
        data: { verifiedType: null, verifiedUntil: null },
        select: { id: true, name: true, verifiedType: true, verifiedUntil: true },
      });
      return NextResponse.json({ user });
    }
    if (type !== "MAHASISWA" && type !== "DOSEN") {
      return NextResponse.json({ error: "Jenis verifikasi tidak valid." }, { status: 400 });
    }
    const until = new Date();
    until.setMonth(until.getMonth() + VALID_MONTHS);
    const user = await prisma.user.update({
      where: { id },
      data: { verifiedType: type, verifiedUntil: until },
      select: { id: true, name: true, verifiedType: true, verifiedUntil: true },
    });
    return NextResponse.json({ user });
  } catch (err) {
    console.error("Update verification error:", err);
    return NextResponse.json({ error: "Gagal mengubah verifikasi." }, { status: 500 });
  }
}
