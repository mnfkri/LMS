import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseUserRole } from "@/lib/enums";
import { getCurrentUser } from "@/lib/auth";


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

    const newRole = parseUserRole(role);
    if (!newRole) {
      return NextResponse.json({ error: "Peran tidak valid." }, { status: 400 });
    }

    if (id === admin.id && newRole !== "ADMIN") {
      return NextResponse.json(
        { error: "Anda tidak dapat menurunkan peran akun Admin Anda sendiri." },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { role: newRole },
      select: { id: true, name: true, email: true, role: true },
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("Update user role error:", err);
    return NextResponse.json({ error: "Gagal mengubah peran pengguna." }, { status: 500 });
  }
}
