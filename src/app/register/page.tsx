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
          Pendaftaran Peserta Baru
        </p>
        <h1
          style={{
            fontFamily: "var(--font-serif)",
            fontSize: "1.75rem",
            marginBottom: 8,
          }}
        >
          Buat Akun Absolfin Academy
        </h1>
        <p style={{ fontSize: "0.9rem", color: "var(--ink-secondary)", marginBottom: 24 }}>
          Akses materi pasar modal, pantau progres belajar, dan raih sertifikat kelulusan.
        </p>

        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="reg-name" className="form-label">
              Nama Lengkap
            </label>
            <input
              id="reg-name"
              type="text"
              className="input"
              required
              placeholder="Sesuai nama untuk sertifikat"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="reg-email" className="form-label">
              Email
            </label>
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
            <label htmlFor="reg-segment" className="form-label">
              Kategori Peserta
            </label>
            <select
              id="reg-segment"
              className="select"
              value={segment}
              onChange={(e) => setSegment(e.target.value)}
            >
              <option value="UMUM">Umum / Investor Ritel</option>
              <option value="MAHASISWA">Mahasiswa / Akademisi</option>
              <option value="KORPORAT">Korporat / Institusi</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="reg-org" className="form-label">
              Kampus / Perusahaan (Opsional)
            </label>
            <input
              id="reg-org"
              type="text"
              className="input"
              placeholder="Contoh: Universitas Indonesia / PT ..."
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="reg-password" className="form-label">
              Kata Sandi (Minimal 6 karakter)
            </label>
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
            <span>{loading ? "Mendaftarkan..." : "Daftar & Mulai Belajar"}</span>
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
