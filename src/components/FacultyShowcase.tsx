"use client";

import { useState } from "react";
import { useDialog } from "@/lib/a11y";
import { X, ExternalLink, Award, Briefcase } from "lucide-react";

export type PublicTrainer = {
  id: string;
  name: string;
  title: string;
  licenses: string | null;
  bio: string | null;
  expertise: string | null;
  photoUrl: string | null;
  linkedinUrl: string | null;
};

export function FacultyShowcase({ trainers }: { trainers: PublicTrainer[] }) {
  const [selected, setSelected] = useState<PublicTrainer | null>(null);
  const dialogRef = useDialog(Boolean(selected), () => setSelected(null));

  if (trainers.length === 0) return null;

  return (
    <>
      <div className="section-header" style={{ marginBottom: 20 }}>
        <div>
          <h2 className="section-title">Pengajar praktisi &amp; asesor pasar modal</h2>
          <p className="section-subtitle">
            Klik profil trainer untuk melihat lisensi, keahlian, dan rekam jejak pengalaman
          </p>
        </div>
      </div>

      <div className="faculty-grid" style={{ marginBottom: 28 }}>
        {trainers.map((tr) => {
          const initials = tr.name
            .split(" ")
            .map((n) => n[0])
            .slice(0, 2)
            .join("")
            .toUpperCase();
          const licenseList = (tr.licenses || "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);

          return (
            <button
              key={tr.id}
              type="button"
              className="surface-card faculty-card"
              onClick={() => setSelected(tr)}
              style={{
                textAlign: "left",
                cursor: "pointer",
                width: "100%",
                alignItems: "flex-start",
              }}
            >
              {tr.photoUrl ? (
                <img
                  src={tr.photoUrl}
                  alt={tr.name}
                  style={{ width: 52, height: 52, borderRadius: 10, objectFit: "cover", flexShrink: 0 }}
                />
              ) : (
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 10,
                    background: "var(--accent-soft)",
                    color: "var(--accent-primary)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 600,
                    fontSize: "0.95rem",
                    flexShrink: 0,
                  }}
                >
                  {initials}
                </div>
              )}
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: "0.92rem", lineHeight: 1.35, color: "var(--ink-primary)" }}>
                  {tr.name}
                </div>
                <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)", marginTop: 2 }}>
                  {tr.title}
                </div>
                {licenseList.length > 0 && (
                  <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 8 }}>
                    {licenseList.map((lic) => (
                      <span key={lic} className="badge badge-neutral" style={{ fontSize: "0.7rem" }}>
                        {lic}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {selected && (
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={`Detail trainer ${selected.name}`}
          onClick={() => setSelected(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 80,
            background: "rgba(15, 23, 42, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <div
            className="surface-card"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: 540,
              width: "100%",
              padding: 28,
              position: "relative",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            <button
              type="button"
              aria-label="Tutup detail trainer"
              onClick={() => setSelected(null)}
              className="btn btn-secondary btn-sm"
              style={{ position: "absolute", top: 18, right: 18 }}
            >
              <X size={16} strokeWidth={1.5} />
            </button>

            <div style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 18, paddingRight: 40 }}>
              {selected.photoUrl ? (
                <img
                  src={selected.photoUrl}
                  alt={selected.name}
                  style={{ width: 68, height: 68, borderRadius: 12, objectFit: "cover", flexShrink: 0 }}
                />
              ) : (
                <div
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: 12,
                    background: "var(--accent-soft)",
                    color: "var(--accent-primary)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 600,
                    fontSize: "1.2rem",
                    flexShrink: 0,
                  }}
                >
                  {selected.name
                    .split(" ")
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase()}
                </div>
              )}
              <div>
                <h3 style={{ fontFamily: "var(--font-serif)", fontSize: "1.35rem", fontWeight: 500, lineHeight: 1.25 }}>
                  {selected.name}
                </h3>
                <p style={{ fontSize: "0.86rem", color: "var(--ink-secondary)", marginTop: 4 }}>
                  {selected.title}
                </p>
              </div>
            </div>

            {selected.licenses && (
              <div style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.78rem", color: "var(--ink-muted)", marginBottom: 6 }}>
                  <Award size={14} strokeWidth={1.5} />
                  <span>Lisensi &amp; Sertifikasi</span>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {selected.licenses
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean)
                    .map((lic) => (
                      <span key={lic} className="badge badge-emerald">
                        {lic}
                      </span>
                    ))}
                </div>
              </div>
            )}

            {selected.expertise && (
              <div style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.78rem", color: "var(--ink-muted)", marginBottom: 4 }}>
                  <Briefcase size={14} strokeWidth={1.5} />
                  <span>Bidang Keahlian</span>
                </div>
                <p style={{ fontSize: "0.88rem", color: "var(--ink-primary)" }}>{selected.expertise}</p>
              </div>
            )}

            {selected.bio && (
              <div style={{ marginBottom: 18 }}>
                <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)", marginBottom: 4 }}>
                  Profil &amp; Pengalaman
                </div>
                <p style={{ fontSize: "0.88rem", color: "var(--ink-secondary)", lineHeight: 1.65, whiteSpace: "pre-line" }}>
                  {selected.bio}
                </p>
              </div>
            )}

            {selected.linkedinUrl && (
              <a
                href={selected.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary btn-sm"
              >
                <span>Profil LinkedIn</span>
                <ExternalLink size={14} strokeWidth={1.5} />
              </a>
            )}
          </div>
        </div>
      )}
    </>
  );
}
