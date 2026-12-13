import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const PROTECTED_SUPER_ADMINS = new Set([
  "absolfin88@gmail.com",
  "marketingabsolfin@gmail.com",
]);

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getCurrentUser();
    if (!admin || admin.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Hanya Super Admin yang dapat menghapus pengguna." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    if (id === admin.id) {
      return NextResponse.json(
        { error: "Anda tidak dapat menghapus akun Anda sendiri." },
        { status: 400 }
      );
    }

    const target = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        _count: { select: { coursesTaught: true } },
      },
    });

    if (!target) {
      return NextResponse.json({ error: "Pengguna tidak ditemukan." }, { status: 404 });
    }

    if (PROTECTED_SUPER_ADMINS.has(target.email.toLowerCase())) {
      return NextResponse.json(
        { error: "Akun Super Admin utama tidak dapat dihapus." },
        { status: 403 }
      );
    }

    if (target._count.coursesTaught > 0) {
      return NextResponse.json(
        {
          error: `Pengguna "${target.name}" masih memiliki ${target._count.coursesTaught} pelatihan. Hapus atau pindahkan pelatihan tersebut terlebih dahulu.`,
        },
        { status: 400 }
      );
    }

    await prisma.user.delete({ where: { id } });
    return NextResponse.json({ ok: true, deletedEmail: target.email });
  } catch (err) {
    console.error("Delete user error:", err);
    return NextResponse.json({ error: "Gagal menghapus pengguna." }, { status: 500 });
  }
}
