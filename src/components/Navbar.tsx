"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LogOut,
  Menu,
  X,
  ChevronDown,
  User as UserIcon,
  LayoutDashboard,
  Award,
  ShieldCheck,
} from "lucide-react";
import type { SessionUser } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/format";

export function Navbar({ user }: { user: SessionUser | null }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const drawerBtnRef = useRef<HTMLButtonElement>(null);

  // Escape closes the open menu/drawer and gives focus back to its toggle button.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (menuOpen) {
        setMenuOpen(false);
        menuBtnRef.current?.focus();
      } else if (mobileOpen) {
        setMobileOpen(false);
        drawerBtnRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen, mobileOpen]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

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

  // Quiet, airy 4-link primary navigation
  const primaryLinks = [
    { href: "/", label: "Beranda", active: pathname === "/" },
    {
      href: "/lms",
      label: "Katalog LMS",
      active: pathname.startsWith("/lms") || pathname.startsWith("/courses"),
    },
    { href: "/corporate", label: "Corporate B2B", active: pathname === "/corporate" },
    { href: "/about", label: "Tentang", active: pathname === "/about" },
  ];

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link
          href="/"
          className="brand-mark"
          id="nav-brand-home"
          onClick={() => {
            setMobileOpen(false);
            setMenuOpen(false);
          }}
        >
          <img
            src="/images/logo-mark.png"
            alt=""
            style={{
              width: 34,
              height: 34,
              objectFit: "contain",
              borderRadius: 6,
            }}
          />
          <span className="brand-text-group">
            <span className="brand-name">Absolfin</span>
            <span className="brand-sub">Capital Market LMS</span>
          </span>
        </Link>

        <nav className="nav-links" aria-label="Navigasi utama">
          {primaryLinks.map((item) => (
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
              <div className="profile-menu-wrap" ref={menuRef}>
                <button
                  type="button"
                  id="nav-user-menu-btn"
                  ref={menuBtnRef}
                  className="user-pill"
                  aria-expanded={menuOpen}
                  aria-controls="nav-profile-dropdown"
                  onClick={() => setMenuOpen((v) => !v)}
                  style={{ cursor: "pointer" }}
                >
                  <span className="user-avatar">{initials}</span>
                  <span style={{ fontWeight: 500 }}>{user.name.split(" ")[0]}</span>
                  <ChevronDown size={14} strokeWidth={1.5} color="var(--ink-muted)" />
                </button>

                {menuOpen && (
                  <div className="profile-dropdown" id="nav-profile-dropdown">
                    <div className="profile-dropdown-head">
                      <div style={{ fontWeight: 600, fontSize: "0.88rem", color: "var(--ink-primary)" }}>
                        {user.name}
                      </div>
                      <div style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}>
                        {ROLE_LABELS[user.role] || user.role} · {user.email}
                      </div>
                    </div>

                    <div className="profile-dropdown-list">
                      <Link
                        href="/profile"
                        className="profile-dropdown-item"
                        onClick={() => setMenuOpen(false)}
                      >
                        <UserIcon size={16} strokeWidth={1.5} />
                        <span>Profil saya</span>
                      </Link>
                      <Link
                        href="/dashboard"
                        className="profile-dropdown-item"
                        onClick={() => setMenuOpen(false)}
                      >
                        <LayoutDashboard size={16} strokeWidth={1.5} />
                        <span>
                          {user.role === "STUDENT"
                            ? "Kelas saya"
                            : user.role === "INSTRUCTOR"
                            ? "Panel Pengajar"
                            : "Panel Admin"}
                        </span>
                      </Link>
                      <Link
                        href="/certificates"
                        className="profile-dropdown-item"
                        onClick={() => setMenuOpen(false)}
                      >
                        <Award size={16} strokeWidth={1.5} />
                        <span>Sertifikat</span>
                      </Link>
                      {user.role === "ADMIN" && (
                        <Link
                          href="/verify"
                          className="profile-dropdown-item"
                          onClick={() => setMenuOpen(false)}
                        >
                          <ShieldCheck size={16} strokeWidth={1.5} />
                          <span>Verifikasi sertifikat</span>
                        </Link>
                      )}
                    </div>

                    <div className="profile-dropdown-foot">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="profile-dropdown-item"
                        id="btn-logout"
                        style={{ width: "100%", color: "var(--danger)" }}
                      >
                        <LogOut size={16} strokeWidth={1.5} />
                        <span>Keluar</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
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
            ref={drawerBtnRef}
            aria-controls="mobile-nav-drawer"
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
        <nav className="mobile-drawer" id="mobile-nav-drawer" aria-label="Menu navigasi mobile">
          <div className="container" style={{ paddingTop: 12, paddingBottom: 16 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 4, marginBottom: 12 }}>
              {primaryLinks.map((item) => (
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
              {user && (
                <>
                  <Link href="/profile" className="nav-link" style={{ width: "100%" }} onClick={() => setMobileOpen(false)}>
                    Profil saya
                  </Link>
                  <Link href="/dashboard" className="nav-link" style={{ width: "100%" }} onClick={() => setMobileOpen(false)}>
                    {user.role === "STUDENT"
                      ? "Kelas saya"
                      : user.role === "INSTRUCTOR"
                      ? "Panel Pengajar"
                      : "Panel Admin"}
                  </Link>
                  <Link href="/certificates" className="nav-link" style={{ width: "100%" }} onClick={() => setMobileOpen(false)}>
                    Sertifikat
                  </Link>
                </>
              )}
              {user?.role === "ADMIN" && (
                <Link href="/verify" className="nav-link" style={{ width: "100%" }} onClick={() => setMobileOpen(false)}>
                  Verifikasi sertifikat
                </Link>
              )}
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
                  <Link
                    href="/profile"
                    onClick={() => setMobileOpen(false)}
                    style={{ fontSize: "0.84rem" }}
                  >
                    <strong style={{ fontWeight: 500 }}>{user.name}</strong>
                    <div style={{ fontSize: "0.75rem", color: "var(--ink-muted)" }}>
                      {ROLE_LABELS[user.role] || user.role}
                    </div>
                  </Link>
                  <button type="button" onClick={handleLogout} className="btn btn-secondary btn-sm">
                    <LogOut size={16} strokeWidth={1.5} />
                    <span>Keluar</span>
                  </button>
                </>
              ) : (
                <>
                  <Link href="/login" className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => setMobileOpen(false)}>
                    Masuk
                  </Link>
                  <Link href="/register" className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => setMobileOpen(false)}>
                    Daftar akun
                  </Link>
                </>
              )}
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
