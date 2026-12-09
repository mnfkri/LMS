import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const VALID_ROLES = ["STUDENT", "INSTRUCTOR", "ADMIN"];

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getCurrentUser();
    if (!admin || admin.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Hanya Admin yang dapat mengubah peran pengguna." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const body = await req.json();
    const role = String(body.role || "");

    if (!VALID_ROLES.includes(role)) {
      return NextResponse.json({ error: "Peran tidak valid." }, { status: 400 });
    }

    if (id === admin.id && role !== "ADMIN") {
      return NextResponse.json(
        { error: "Anda tidak dapat menurunkan peran akun Admin Anda sendiri." },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { role },
      select: { id: true, name: true, email: true, role: true },
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("Update user role error:", err);
    return NextResponse.json({ error: "Gagal mengubah peran pengguna." }, { status: 500 });
  }
}
