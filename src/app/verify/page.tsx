"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Search } from "lucide-react";

export default function VerifySearchPage() {
  const router = useRouter();
  const [certNo, setCertNo] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = certNo.trim().toUpperCase();
    if (!cleaned) return;
    router.push(`/verify/${encodeURIComponent(cleaned)}`);
  }

  return (
    <div className="section">
      <div className="container" style={{ maxWidth: 560 }}>
        <div className="surface-card" style={{ padding: 32 }}>
          <p className="hero-eyebrow" style={{ marginBottom: 8 }}>
            Registri Kredensial Publik
          </p>
          <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "1.85rem", fontWeight: 500, marginBottom: 8 }}>
            Verifikasi e-sertifikat Absolfin
          </h1>
          <p style={{ fontSize: "0.9rem", color: "var(--ink-secondary)", marginBottom: 24 }}>
            Masukkan nomor sertifikat yang tertera pada dokumen peserta untuk memeriksa keasliannya secara langsung di database PT Salasa Inovasi Investama.
          </p>

          <form onSubmit={handleSubmit} style={{ display: "flex", gap: 8 }}>
            <div className="search-input-wrap" style={{ flex: 1, minWidth: 0 }}>
              <Search size={16} strokeWidth={1.5} />
              <input
                id="input-verify-cert"
                type="text"
                className="input"
                required
                placeholder="Contoh: ABS-2026-0201"
                value={certNo}
                onChange={(e) => setCertNo(e.target.value.toUpperCase())}
              />
            </div>
            <button type="submit" id="btn-verify-cert" className="btn btn-primary">
              <ShieldCheck size={16} strokeWidth={1.5} />
              <span>Periksa</span>
            </button>
          </form>

          <p style={{ fontSize: "0.8rem", color: "var(--ink-muted)", marginTop: 16 }}>
            Contoh nomor sertifikat aktif untuk uji coba:{" "}
            <button
              type="button"
              onClick={() => router.push("/verify/ABS-2026-0201")}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                fontFamily: "var(--font-mono)",
                color: "var(--brand-navy)",
                textDecoration: "underline",
              }}
            >
              ABS-2026-0201
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
