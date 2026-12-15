import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { isSuperAdminEmail } from "@/lib/super-admins";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin = process.env.APP_URL || url.origin;
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  const cookieStore = await cookies();
  const savedState = cookieStore.get("absolfin_oauth_state")?.value;
  cookieStore.delete("absolfin_oauth_state");

  if (!code || !state || !savedState || state !== savedState) {
    return NextResponse.redirect(new URL("/login?error=google_state_invalid", origin));
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(new URL("/login?error=google_not_configured", origin));
  }

  try {
    const redirectUri = `${origin.replace(/\/$/, "")}/api/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(new URL("/login?error=google_token_failed", origin));
    }

    const tokens = await tokenRes.json();
    const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });

    if (!profileRes.ok) {
      return NextResponse.redirect(new URL("/login?error=google_profile_failed", origin));
    }

    const profile = await profileRes.json();
    const email = String(profile.email || "").toLowerCase().trim();
    const googleId = String(profile.sub || "");
    const name = String(profile.name || email.split("@")[0] || "Peserta Absolfin");
    const avatarUrl = profile.picture ? String(profile.picture) : null;

    if (!email) {
      return NextResponse.redirect(new URL("/login?error=google_no_email", origin));
    }

    // Only trust emails that Google itself has verified (guards linking and admin promotion).
    const emailVerified = profile.email_verified === true || profile.email_verified === "true";
    if (!emailVerified) {
      return NextResponse.redirect(new URL("/login?error=google_email_unverified", origin));
    }

    const isSuperAdmin = isSuperAdminEmail(email);

    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          name,
          email,
          googleId,
          avatarUrl,
          role: isSuperAdmin ? "ADMIN" : "STUDENT",
          segment: isSuperAdmin ? "KORPORAT" : "UMUM",
        },
      });
    } else {
      const firstLink = !user.googleId;
      // Super Admins are Google-only: purge any lingering password (possible pre-registration) once.
      const purgePassword = firstLink || (isSuperAdmin && Boolean(user.passwordHash));
      if (user.googleId && user.googleId !== googleId) {
        return NextResponse.redirect(new URL("/login?error=google_failed", origin));
      }
      if (purgePassword || (avatarUrl && user.avatarUrl !== avatarUrl) || (isSuperAdmin && user.role !== "ADMIN")) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: {
            googleId: user.googleId || googleId,
            avatarUrl: avatarUrl || user.avatarUrl,
            ...(isSuperAdmin ? { role: "ADMIN" } : {}),
            // Pre-hijack defence: the password on an account that existed before its owner proved
            // ownership via Google may have been set by someone else (registration has no email
            // verification). Drop it and revoke all existing sessions on first link.
            ...(purgePassword ? { passwordHash: null } : {}),
          },
        });
        if (purgePassword) {
          await prisma.session.deleteMany({ where: { userId: user.id } });
        }
      }
    }

    await createSession(user.id);
    return NextResponse.redirect(new URL("/dashboard", origin));
  } catch (err) {
    console.error("Google OAuth callback error:", err);
    return NextResponse.redirect(new URL("/login?error=google_failed", origin));
  }
}
