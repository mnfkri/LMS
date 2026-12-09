"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Menu, X } from "lucide-react";
import type { SessionUser } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/format";

export function Navbar({ user }: { user: SessionUser | null }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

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

  const links = [
    { href: "/", label: "Beranda", active: pathname === "/" },
    {
      href: "/lms",
      label: "Katalog LMS",
      active: pathname.startsWith("/lms") || pathname.startsWith("/courses"),
    },
    { href: "/corporate", label: "Corporate B2B", active: pathname === "/corporate" },
    { href: "/verify", label: "Verifikasi", active: pathname.startsWith("/verify") },
    { href: "/about", label: "Tentang", active: pathname === "/about" },
    ...(user
      ? [
          {
            href: "/dashboard",
            label: user.role === "STUDENT" ? "Kelas Saya" : "Panel Admin",
            active: pathname.startsWith("/dashboard"),
          },
          {
            href: "/certificates",
            label: "Sertifikat",
            active: pathname.startsWith("/certificates"),
          },
        ]
      : []),
  ];

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link href="/" className="brand-mark" id="nav-brand-home" onClick={() => setMobileOpen(false)}>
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
          {links.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-link ${item.active ? "active" : ""}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="header-actions">
          <div className="desktop-auth-actions">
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

          <button
            type="button"
            id="btn-mobile-menu"
            className="btn btn-secondary btn-sm mobile-menu-toggle"
            aria-label={mobileOpen ? "Tutup menu" : "Buka menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X size={16} strokeWidth={1.5} /> : <Menu size={16} strokeWidth={1.5} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="mobile-drawer" role="dialog" aria-label="Menu navigasi mobile">
          <div className="container" style={{ paddingTop: 12, paddingBottom: 16 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 4, marginBottom: 12 }}>
              {links.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`nav-link ${item.active ? "active" : ""}`}
                  style={{ width: "100%" }}
                  onClick={() => setMobileOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
            </div>

            <div
              style={{
                paddingTop: 12,
                borderTop: "1px solid var(--border-subtle)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              {user ? (
                <>
                  <div style={{ fontSize: "0.84rem" }}>
                    <strong style={{ fontWeight: 500 }}>{user.name}</strong>
                    <div style={{ fontSize: "0.75rem", color: "var(--ink-muted)" }}>
                      {ROLE_LABELS[user.role] || user.role}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="btn btn-secondary btn-sm"
                  >
                    <LogOut size={16} strokeWidth={1.5} />
                    <span>Keluar</span>
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="btn btn-secondary btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => setMobileOpen(false)}
                  >
                    Masuk
                  </Link>
                  <Link
                    href="/register"
                    className="btn btn-primary btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => setMobileOpen(false)}
                  >
                    Daftar akun
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
