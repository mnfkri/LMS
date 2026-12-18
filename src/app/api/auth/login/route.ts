import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);

    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    // Two independent limits: per account (stops guessing from rotating IPs) and per IP (stops spraying many accounts).
    const [byEmail, byIp] = await Promise.all([
      checkRateLimit(`login:email:${email}`, 10, 15 * 60 * 1000),
      checkRateLimit(`login:ip:${ip}`, 30, 15 * 60 * 1000),
    ]);
    const rl = !byEmail.allowed ? byEmail : byIp;
    if (!rl.allowed) {
      return NextResponse.json(
        {
          error: `Terlalu banyak percobaan masuk. Coba lagi dalam ${Math.ceil(rl.retryAfterSec / 60)} menit.`,
        },
        { status: 429 }
      );
    }

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email dan kata sandi wajib diisi." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json(
        { error: "Email atau kata sandi tidak valid." },
        { status: 401 }
      );
    }

    if (!user.passwordHash) {
      return NextResponse.json(
        { error: "Akun ini terdaftar menggunakan Google. Silakan klik 'Lanjutkan dengan Google'." },
        { status: 401 }
      );
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Email atau kata sandi tidak valid." },
        { status: 401 }
      );
    }

    await createSession(user.id);

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        segment: user.segment,
        organization: user.organization,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat masuk." },
      { status: 500 }
    );
  }
}
