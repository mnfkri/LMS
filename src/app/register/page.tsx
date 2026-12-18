"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [segment, setSegment] = useState("UMUM");
  const [organization, setOrganization] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, segment, organization }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mendaftar.");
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

  return (
    <div className="auth-shell">
      <div className="surface-card" style={{ padding: 32 }}>
        <p className="hero-eyebrow" style={{ marginBottom: 8 }}>
          Pendaftaran Akun Absolfin
        </p>
        <h1
          style={{
            fontFamily: "var(--font-serif)",
            fontSize: "1.75rem",
            marginBottom: 8,
          }}
        >
          Buat Akun Peserta
        </h1>
        <p style={{ fontSize: "0.9rem", color: "var(--ink-secondary)", marginBottom: 20 }}>
          Daftar dengan Google atau Email untuk membeli pelatihan &amp; mengakses LMS Absolfin.
        </p>

        {error && <div className="alert-error" role="alert">{error}</div>}

        <a
          href="/api/auth/google"
          id="btn-register-google"
          className="btn btn-secondary"
          style={{ width: "100%", marginBottom: 18, padding: "11px 16px" }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"/>
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"/>
            <path fill="#FBBC05" d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.29V6.61H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1z"/>
            <path fill="#EA4335" d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1C6.23 6.87 8.88 4.76 12 4.76z"/>
          </svg>
          <span>Daftar dengan Google</span>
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
          <span>atau daftar dengan Email</span>
          <span style={{ flex: 1, height: 1, background: "var(--border-subtle)" }} />
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="reg-name" className="form-label">Nama Lengkap</label>
            <input
              id="reg-name"
              type="text"
              className="input"
              required
              placeholder="Sesuai nama untuk E-Sertifikat"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="reg-email" className="form-label">Email</label>
            <input
              id="reg-email"
              type="email"
              className="input"
              required
              placeholder="nama@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="reg-segment" className="form-label">Kategori Peserta</label>
            <select
              id="reg-segment"
              className="select"
              value={segment}
              onChange={(e) => setSegment(e.target.value)}
            >
              <option value="UMUM">Umum / Investor Ritel</option>
              <option value="MAHASISWA">Mahasiswa / KSPM / Dosen</option>
              <option value="KORPORAT">Korporat / Bank / Dapen / Sekuritas</option>
            </select>
          <p className="form-hint" style={{ fontSize: "0.78rem", color: "var(--ink-muted)", marginTop: 6 }}>
            Harga Mahasiswa/Dosen hanya berlaku setelah dokumen akun diverifikasi Admin. Sebelum itu, harga Umum berlaku.
          </p>
          </div>

          <div className="form-group">
            <label htmlFor="reg-org" className="form-label">Kampus / Perusahaan (Opsional)</label>
            <input
              id="reg-org"
              type="text"
              className="input"
              placeholder="Contoh: Universitas Indonesia / Bank BRI"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="reg-password" className="form-label">Kata Sandi (Minimal 6 karakter)</label>
            <input
              id="reg-password"
              type="password"
              className="input"
              required
              minLength={6}
              placeholder="Buat kata sandi"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            id="btn-submit-register"
            className="btn btn-primary"
            style={{ width: "100%", marginTop: 6 }}
            disabled={loading}
          >
            <UserPlus size={16} />
            <span>{loading ? "Mendaftarkan..." : "Daftar & Mulai"}</span>
          </button>
        </form>

        <p style={{ textAlign: "center", fontSize: "0.88rem", color: "var(--ink-secondary)", marginTop: 22 }}>
          Sudah punya akun?{" "}
          <Link href="/login" style={{ color: "var(--brand-navy)", fontWeight: 700 }}>
            Masuk
          </Link>
        </p>
      </div>
    </div>
  );
}
