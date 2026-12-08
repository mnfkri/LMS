"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn } from "lucide-react";

const DEMO_ACCOUNTS = [
  { label: "Peserta (Mahasiswa)", email: "peserta@absolfin.id" },
  { label: "Instruktur", email: "instruktur@absolfin.id" },
  { label: "Admin", email: "admin@absolfin.id" },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submitLogin(targetEmail: string, targetPassword: string) {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, password: targetPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal masuk.");
        setLoading(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Koneksi terganggu. Silakan coba lagi.");
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitLogin(email, password);
  }

  return (
    <div className="auth-shell">
      <div className="surface-card" style={{ padding: 32 }}>
        <p className="hero-eyebrow" style={{ marginBottom: 8 }}>
          Akses Portal LMS
        </p>
        <h1
          style={{
            fontFamily: "var(--font-serif)",
            fontSize: "1.75rem",
            marginBottom: 8,
          }}
        >
          Masuk ke Absolfin Academy
        </h1>
        <p style={{ fontSize: "0.9rem", color: "var(--ink-secondary)", marginBottom: 24 }}>
          Lanjutkan progres kursus, ujian sertifikasi, atau kelola kelas Anda.
        </p>

        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="login-email" className="form-label">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              className="input"
              required
              placeholder="nama@instansi.id"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="login-password" className="form-label">
              Kata Sandi
            </label>
            <input
              id="login-password"
              type="password"
              className="input"
              required
              placeholder="Masukkan kata sandi"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            id="btn-submit-login"
            className="btn btn-primary"
            style={{ width: "100%", marginTop: 6 }}
            disabled={loading}
          >
            <LogIn size={16} />
            <span>{loading ? "Memproses..." : "Masuk"}</span>
          </button>
        </form>

        <div
          style={{
            marginTop: 24,
            paddingTop: 20,
            borderTop: "1px solid var(--border-subtle)",
          }}
        >
          <p
            style={{
              fontSize: "0.78rem",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: "var(--ink-muted)",
              marginBottom: 10,
            }}
          >
            Masuk Cepat (Akun Demo — Sandi: absolfin123)
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ justifyContent: "space-between", width: "100%" }}
                disabled={loading}
                onClick={() => submitLogin(acc.email, "absolfin123")}
              >
                <span>{acc.label}</span>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.76rem", color: "var(--ink-muted)" }}>
                  {acc.email}
                </span>
              </button>
            ))}
          </div>
        </div>

        <p style={{ textAlign: "center", fontSize: "0.88rem", color: "var(--ink-secondary)", marginTop: 22 }}>
          Belum memiliki akun?{" "}
          <Link href="/register" style={{ color: "var(--brand-navy)", fontWeight: 700 }}>
            Daftar Gratis
          </Link>
        </p>
      </div>
    </div>
  );
}
