"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";

export function ProfileForm({
  initialName,
  email,
  initialSegment,
  initialOrganization,
  hasGoogle,
}: {
  initialName: string;
  email: string;
  initialSegment: string;
  initialOrganization: string;
  hasGoogle: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [segment, setSegment] = useState(initialSegment);
  const [organization, setOrganization] = useState(initialOrganization);
  const [newPassword, setNewPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSuccess("");
    setError("");
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          segment,
          organization,
          newPassword: newPassword || undefined,
          currentPassword: currentPassword || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan profil.");
      } else {
        setSuccess("Profil berhasil diperbarui.");
        setNewPassword("");
        setCurrentPassword("");
        router.refresh();
      }
    } catch {
      setError("Koneksi terganggu. Silakan coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="surface-card">
      <h2 style={{ fontSize: "1.1rem", fontWeight: 600, marginBottom: 4 }}>
        Informasi akun &amp; e-sertifikat
      </h2>
      <p style={{ fontSize: "0.84rem", color: "var(--ink-secondary)", marginBottom: 20 }}>
        Nama lengkap dan instansi di bawah ini akan dicetak pada e-sertifikat kelulusan Anda.
      </p>

      {error && <div className="alert-error" role="alert">{error}</div>}
      {success && <div className="alert-success">{success}</div>}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16 }}>
        <div className="form-group">
          <label htmlFor="prof-name" className="form-label">Nama lengkap</label>
          <input
            id="prof-name"
            className="input"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="prof-email" className="form-label">Email akun</label>
          <input
            id="prof-email"
            className="input"
            value={email}
            disabled
            style={{ background: "var(--bg-canvas)", color: "var(--ink-muted)" }}
          />
        </div>

        <div className="form-group">
          <label htmlFor="prof-segment" className="form-label">Kategori peserta</label>
          <select
            id="prof-segment"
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
          <label htmlFor="prof-org" className="form-label">Kampus / perusahaan</label>
          <input
            id="prof-org"
            className="input"
            placeholder="Contoh: Universitas Indonesia / Bank BRI"
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
          />
        </div>
      </div>

      <div className="form-group" style={{ maxWidth: 360 }}>
        <label htmlFor="prof-pass-current" className="form-label">
          Kata sandi saat ini (wajib jika mengganti; kosongkan untuk akun Google tanpa sandi)
        </label>
        <input
          id="prof-pass-current"
          type="password"
          autoComplete="current-password"
          className="input"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
        />
      </div>

      <div className="form-group" style={{ maxWidth: 360 }}>
        <label htmlFor="prof-pass" className="form-label">
          Kata sandi baru (opsional — kosongkan jika tidak diubah)
        </label>
        <input
          id="prof-pass"
          type="password"
          minLength={6}
          className="input"
          placeholder="Minimal 6 karakter"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        />
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <button type="submit" id="btn-save-profile" className="btn btn-primary" disabled={saving}>
          <Save size={16} strokeWidth={1.5} />
          <span>{saving ? "Menyimpan..." : "Simpan profil"}</span>
        </button>

        <span style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>
          Status login Google: {hasGoogle ? "Terhubung" : "Belum terhubung"}
        </span>
      </div>
    </form>
  );
}
