"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Award, BookOpen, BarChart3 } from "lucide-react";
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
          <span className="brand-emblem" aria-hidden="true">
            A
          </span>
          <span className="brand-text-group">
            <span className="brand-name">Absolfin Academy</span>
            <span className="brand-sub">Capital Market LMS</span>
          </span>
        </Link>

        <nav className="nav-links" aria-label="Navigasi utama">
          <Link
            href="/"
            id="nav-katalog"
            className={`nav-link ${pathname === "/" ? "active" : ""}`}
          >
            Katalog Kursus
          </Link>
          {user && (
            <Link
              href="/dashboard"
              id="nav-dashboard"
              className={`nav-link ${pathname === "/dashboard" ? "active" : ""}`}
            >
              {user.role === "STUDENT" ? "Belajar Saya" : "Panel & Analitik"}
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
                <span style={{ fontWeight: 600 }}>{user.name.split(" ")[0]}</span>
                <span className="user-role-tag">{ROLE_LABELS[user.role] || user.role}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="btn btn-ghost btn-sm"
                id="btn-logout"
                title="Keluar"
              >
                <LogOut size={16} />
                <span>Keluar</span>
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="btn btn-ghost btn-sm" id="nav-login">
                Masuk
              </Link>
              <Link href="/register" className="btn btn-primary btn-sm" id="nav-register">
                Daftar Gratis
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Compact mobile nav bar for authenticated quick links */}
      {user && (
        <div
          className="container"
          style={{
            display: "none",
          }}
        >
          <BookOpen size={14} />
          <BarChart3 size={14} />
          <Award size={14} />
        </div>
      )}
    </header>
  );
}
