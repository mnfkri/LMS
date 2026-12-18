import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import type { Segment } from "@prisma/client";
import { parseSegment } from "@/lib/enums";
import { cookies } from "next/headers";
import { getCurrentUser, SESSION_COOKIE_NAME } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";


export async function PATCH(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const name = String(body.name || "").trim();
    const segment = parseSegment(body.segment) ?? (parseSegment(user.segment) as Segment);
    const organization = body.organization !== undefined ? String(body.organization).trim() || null : user.organization;
    const newPassword = body.newPassword ? String(body.newPassword) : "";

    if (!name || name.length < 2) {
      return NextResponse.json({ error: "Nama lengkap minimal 2 karakter." }, { status: 400 });
    }

    const updateData: {
      name: string;
      segment: Segment;
      organization: string | null;
      passwordHash?: string;
    } = { name, segment, organization };

    let revokeOtherSessions = false;
    if (newPassword) {
      const rl = await checkRateLimit(`pwchange:${user.id}`, 10, 15 * 60 * 1000);
      if (!rl.allowed) {
        return NextResponse.json(
          { error: `Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil(rl.retryAfterSec / 60)} menit.` },
          { status: 429 }
        );
      }
      // Changing a password requires proving knowledge of the current one (accounts that already have one).
      const existing = await prisma.user.findUnique({
        where: { id: user.id },
        select: { passwordHash: true },
      });
      if (existing?.passwordHash) {
        const currentPassword = body.currentPassword ? String(body.currentPassword) : "";
        const ok = currentPassword ? await bcrypt.compare(currentPassword, existing.passwordHash) : false;
        if (!ok) {
          return NextResponse.json(
            { error: "Kata sandi saat ini salah atau belum diisi." },
            { status: 403 }
          );
        }
      }
      revokeOtherSessions = true;
      if (newPassword.length < 6) {
        return NextResponse.json(
          { error: "Kata sandi baru minimal 6 karakter." },
          { status: 400 }
        );
      }
      updateData.passwordHash = await bcrypt.hash(newPassword, 10);
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        segment: true,
        organization: true,
      },
    });

    if (revokeOtherSessions) {
      const currentToken = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
      await prisma.session.deleteMany({
        where: { userId: user.id, ...(currentToken ? { token: { not: currentToken } } : {}) },
      });
    }

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("Update profile error:", err);
    return NextResponse.json({ error: "Gagal menyimpan profil." }, { status: 500 });
  }
}
