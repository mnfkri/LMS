"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LogIn } from "lucide-react";

const DEMO_ACCOUNTS = [
  { label: "Peserta (Mahasiswa — WPPE Terbuka)", email: "peserta@absolfin.id" },
  { label: "Peserta (Umum — Order Pending)", email: "umum@absolfin.id" },
  { label: "Instruktur", email: "instruktur@absolfin.id" },
  { label: "Admin (Konfirmasi Pembayaran & Voucher)", email: "admin@absolfin.id" },
];

const ERROR_MAP: Record<string, string> = {
  google_not_configured:
    "Login Google belum dikonfigurasi di server ini. Tambahkan GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET di Environment Variables Vercel, atau gunakan login Email di bawah.",
  google_state_invalid: "Sesi login Google kedaluwarsa. Silakan coba lagi.",
  google_failed: "Gagal terhubung ke Google. Silakan coba kembali.",
};

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const oauthErr = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(oauthErr ? ERROR_MAP[oauthErr] || "Gagal login Google." : "");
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
          Akses Akun Absolfin &amp; LMS
        </p>
        <h1
          style={{
            fontFamily: "var(--font-serif)",
            fontSize: "1.75rem",
            marginBottom: 8,
          }}
        >
          Masuk ke Absolfin
        </h1>
        <p style={{ fontSize: "0.9rem", color: "var(--ink-secondary)", marginBottom: 20 }}>
          Satu akun untuk membeli pelatihan, mengakses video &amp; slide PPT, ujian, dan sertifikat.
        </p>

        {error && <div className="alert-error">{error}</div>}

        <a
          href="/api/auth/google"
          id="btn-login-google"
          className="btn btn-secondary"
          style={{ width: "100%", marginBottom: 18, padding: "11px 16px" }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"/>
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"/>
            <path fill="#FBBC05" d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.29V6.61H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1z"/>
            <path fill="#EA4335" d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1C6.23 6.87 8.88 4.76 12 4.76z"/>
          </svg>
          <span>Lanjutkan dengan Google</span>
        </a>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            marginBottom: 18,
            color: "var(--ink-muted)",
            fontSize: "0.78rem",
          }}
        >
          <span style={{ flex: 1, height: 1, background: "var(--border-subtle)" }} />
          <span>atau masuk dengan Email</span>
          <span style={{ flex: 1, height: 1, background: "var(--border-subtle)" }} />
        </div>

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
            <span>{loading ? "Memproses..." : "Masuk dengan Email"}</span>
          </button>
        </form>

        {process.env.NEXT_PUBLIC_DEMO_MODE !== "false" && (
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
                fontWeight: 500,
                color: "var(--ink-muted)",
                marginBottom: 10,
              }}
            >
              Masuk cepat mode preview (sandi: absolfin123)
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ justifyContent: "space-between", width: "100%", fontSize: "0.8rem" }}
                  disabled={loading}
                  onClick={() => submitLogin(acc.email, "absolfin123")}
                >
                  <span>{acc.label}</span>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.73rem", color: "var(--ink-muted)" }}>
                    {acc.email}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <p style={{ textAlign: "center", fontSize: "0.88rem", color: "var(--ink-secondary)", marginTop: 22 }}>
          Belum memiliki akun?{" "}
          <Link href="/register" style={{ color: "var(--brand-navy)", fontWeight: 700 }}>
            Daftar Sekarang
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="auth-shell"><div className="surface-card">Memuat...</div></div>}>
      <LoginFormInner />
    </Suspense>
  );
}
