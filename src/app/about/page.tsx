import Link from "next/link";
import { ShieldCheck, Mail, Phone, Award } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="section">
      <div className="container" style={{ maxWidth: 920 }}>
        <div className="surface-card" style={{ padding: "36px 32px", marginBottom: 24 }}>
          <p className="hero-eyebrow" style={{ marginBottom: 8 }}>Tentang Absolfin</p>
          <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "2.1rem", marginBottom: 14 }}>
            Lembaga Pelatihan &amp; Sertifikasi Pasar Modal Indonesia
          </h1>
          <p style={{ color: "var(--ink-secondary)", lineHeight: 1.8, marginBottom: 18 }}>
            <strong>Absolfin (Absolute Finance)</strong> berada di bawah naungan badan hukum resmi{" "}
            <strong>PT Salasa Inovasi Investama</strong> yang didirikan berdasarkan{" "}
            <strong>Sertifikat Pendaftaran Pendirian Kemenkumham RI Nomor: AHU-003671.AH.01.30.tahun 2022</strong>.
          </p>
          <p style={{ color: "var(--ink-secondary)", lineHeight: 1.8 }}>
            Kami berfokus pada pengembangan kompetensi pasar modal Indonesia—mulai dari persiapan ujian sertifikasi profesi berstandar SKKNI / LSP IKEPAMI / BNSP (WMI, WPPE, WPPE-P, WAPERD, WPEE), masterclass analisis saham &amp; obligasi, hingga pelatihan korporasi B2B untuk perbankan, asuransi, dan dana pensiun.
          </p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 18, marginBottom: 24 }}>
          <div className="surface-card">
            <ShieldCheck size={20} color="var(--brand-emerald)" style={{ marginBottom: 8 }} />
            <h2 style={{ fontSize: "1.05rem", marginBottom: 6 }}>Legalitas &amp; Standar</h2>
            <p style={{ fontSize: "0.88rem", color: "var(--ink-secondary)" }}>
              PT Salasa Inovasi Investama · SK Kemenkumham RI No. AHU-003671.AH.01.30.tahun 2022 · Kurikulum selaras SKKNI No. 20 Tahun 2024.
            </p>
          </div>
          <div className="surface-card">
            <Award size={20} color="var(--brand-gold)" style={{ marginBottom: 8 }} />
            <h2 style={{ fontSize: "1.05rem", marginBottom: 6 }}>Kontak Resmi Absolfin</h2>
            <div style={{ fontSize: "0.88rem", color: "var(--ink-secondary)", display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <Mail size={14} /> marketingabsolfin@gmail.com
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <Phone size={14} /> +62 822-1079-2261 (WhatsApp)
              </span>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <Link href="/lms" className="btn btn-primary">Jelajahi Katalog LMS</Link>
          <Link href="/corporate" className="btn btn-secondary">Program Korporat B2B</Link>
        </div>
      </div>
    </div>
  );
}
