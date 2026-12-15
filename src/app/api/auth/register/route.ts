import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { isSuperAdminEmail } from "@/lib/super-admins";

const VALID_SEGMENTS = ["UMUM", "MAHASISWA", "KORPORAT"];

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const segment = VALID_SEGMENTS.includes(body.segment) ? body.segment : "UMUM";
    const organization = body.organization ? String(body.organization).trim() : null;

    if (!name || !email || password.length < 6) {
      return NextResponse.json(
        { error: "Nama, email valid, dan kata sandi minimal 6 karakter wajib diisi." },
        { status: 400 }
      );
    }

    // Email is not verified at registration, so reserved admin addresses can only be claimed via Google.
    if (isSuperAdminEmail(email)) {
      return NextResponse.json(
        { error: "Email ini hanya dapat masuk menggunakan 'Lanjutkan dengan Google'." },
        { status: 403 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Email sudah terdaftar. Silakan masuk." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: "STUDENT",
        segment,
        organization,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        segment: true,
        organization: true,
      },
    });

    await createSession(user.id);

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Gagal mendaftarkan akun." },
      { status: 500 }
    );
  }
}
