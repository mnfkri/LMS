"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import type { SessionUser } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/format";

export function Navbar({ user }: { user: SessionUser | null }) {
  const pathname = usePathname();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/";
  }

  const initials = user
    ? user.name
        .split(" ")
        .slice(0, 2)
        .map((n) => n[0])
        .join("")
        .toUpperCase()
    : "";

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link href="/" className="brand-mark" id="nav-brand-home">
          <img
            src="/images/logo-mark.png"
            alt="Logo Absolfin"
            style={{
              width: 32,
              height: 32,
              objectFit: "contain",
              borderRadius: 6,
            }}
          />
          <span className="brand-text-group">
            <span className="brand-name">Absolfin</span>
            <span className="brand-sub">Pelatihan &amp; LMS Pasar Modal</span>
          </span>
        </Link>

        <nav className="nav-links" aria-label="Navigasi utama">
          <Link
            href="/"
            id="nav-home"
            className={`nav-link ${pathname === "/" ? "active" : ""}`}
          >
            Beranda
          </Link>
          <Link
            href="/lms"
            id="nav-lms"
            className={`nav-link ${pathname.startsWith("/lms") || pathname.startsWith("/courses") ? "active" : ""}`}
          >
            Katalog LMS
          </Link>
          <Link
            href="/corporate"
            id="nav-corporate"
            className={`nav-link ${pathname === "/corporate" ? "active" : ""}`}
          >
            Corporate B2B
          </Link>
          <Link
            href="/about"
            id="nav-about"
            className={`nav-link ${pathname === "/about" ? "active" : ""}`}
          >
            Tentang
          </Link>
          {user && (
            <Link
              href="/dashboard"
              id="nav-dashboard"
              className={`nav-link ${pathname === "/dashboard" ? "active" : ""}`}
            >
              {user.role === "STUDENT" ? "Kelas Saya" : "Panel Admin"}
            </Link>
          )}
          {user && (
            <Link
              href="/certificates"
              id="nav-certificates"
              className={`nav-link ${pathname.startsWith("/certificates") ? "active" : ""}`}
            >
              Sertifikat
            </Link>
          )}
        </nav>

        <div className="header-actions">
          {user ? (
            <>
              <Link href="/dashboard" className="user-pill" id="nav-user-profile">
                <span className="user-avatar">{initials}</span>
                <span style={{ fontWeight: 500 }}>{user.name.split(" ")[0]}</span>
                <span className="user-role-tag">{ROLE_LABELS[user.role] || user.role}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="btn btn-ghost btn-sm"
                id="btn-logout"
                title="Keluar"
              >
                <LogOut size={16} strokeWidth={1.5} />
                <span>Keluar</span>
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="nav-text-link" id="nav-login">
                Masuk
              </Link>
              <Link href="/register" className="btn btn-primary btn-sm" id="nav-register">
                Daftar akun
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
