import Link from "next/link";
import { Building2, Ticket, CheckCircle2, ArrowRight, BarChart3 } from "lucide-react";

const PROGRAMS = [
  { code: "CORP-MPP", title: "Perencanaan Keuangan & Persiapan Pensiun", desc: "Pembekalan finansial & strategi investasi aman bagi karyawan memasuki masa purna bakti." },
  { code: "CORP-ESG", title: "Pelatihan ESG & Keuangan Berkelanjutan", desc: "Penerapan prinsip Environmental, Social & Governance serta standar pelaporan berkelanjutan OJK." },
  { code: "CORP-AML", title: "APU PPT Pasar Modal & Jasa Keuangan", desc: "Kepatuhan Anti Pencucian Uang dan Pencegahan Pendanaan Terorisme bagi industri jasa keuangan." },
  { code: "CORP-ERM", title: "Enterprise Risk Management Pasar Modal", desc: "Manajemen risiko investasi untuk Dana Pensiun, Asuransi, Bank, dan Treasury Korporat." },
];

const CLIENTS = [
  "Bank BRI", "BNI Life", "Heksa Life", "Bank Sumut",
  "Dapen Mandiri", "Dapen Pusri", "YKP BNI", "YKP Permata",
];

export default function CorporatePage() {
  return (
    <div className="section">
      <div className="container">
        <div className="surface-card" style={{ padding: "36px 32px", marginBottom: 28 }}>
          <p className="hero-eyebrow" style={{ marginBottom: 8 }}>Solusi Korporasi B2B &amp; Kampus</p>
          <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "clamp(1.8rem, 3vw, 2.5rem)", marginBottom: 12 }}>
            In-House Training &amp; Sistem Voucher Massal LMS Absolfin
          </h1>
          <p style={{ color: "var(--ink-secondary)", maxWidth: 720, marginBottom: 24 }}>
            Perusahaan, Dana Pensiun, Perbankan, maupun Galeri Investasi Kampus (KSPM) dapat memesan pelatihan massal dengan 1 invoice, lalu membagikan <strong>Kode Voucher Khusus</strong> kepada seluruh peserta untuk membuka akses LMS secara instan dengan laporan progres terpusat.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            <a
              href="https://wa.me/6282210792261?text=Halo%20Absolfin%2C%20kami%20tertarik%20program%20Corporate%20B2B%20%2F%20Voucher%20LMS"
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary"
            >
              <span>Konsultasi Proposal via WhatsApp</span>
              <ArrowRight size={16} />
            </a>
            <Link href="/lms" className="btn btn-secondary">
              Lihat Katalog LMS
            </Link>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 18, marginBottom: 32 }}>
          <div className="surface-card">
            <Ticket size={22} color="var(--brand-gold)" style={{ marginBottom: 10 }} />
            <h2 style={{ fontSize: "1.05rem", marginBottom: 6 }}>1 Invoice, Banyak Peserta (Voucher)</h2>
            <p style={{ fontSize: "0.88rem", color: "var(--ink-secondary)" }}>
              HRD atau pengelola KSPM menerima kode voucher khusus (mis. <code>KORPORAT-100</code> atau <code>KSPM-UI-100</code>) sesuai kuota kursi yang dibeli.
            </p>
          </div>
          <div className="surface-card">
            <BarChart3 size={22} color="var(--brand-emerald)" style={{ marginBottom: 10 }} />
            <h2 style={{ fontSize: "1.05rem", marginBottom: 6 }}>Monitoring Progres &amp; Ekspor CSV</h2>
            <p style={{ fontSize: "0.88rem", color: "var(--ink-secondary)" }}>
              Pantau persentase penyelesaian video/PPT, skor mini-quiz, kelulusan ujian akhir, dan rekap e-sertifikat seluruh karyawan dalam 1 klik.
            </p>
          </div>
          <div className="surface-card">
            <Building2 size={22} color="var(--brand-navy)" style={{ marginBottom: 10 }} />
            <h2 style={{ fontSize: "1.05rem", marginBottom: 6 }}>Kurikulum Kustom &amp; Praktisi</h2>
            <p style={{ fontSize: "0.88rem", color: "var(--ink-secondary)" }}>
              Materi disusun oleh pemegang lisensi WMI, WPPE, CFA, dan Asesor LSP IKEPAMI berpengalaman 10+ tahun di industri.
            </p>
          </div>
        </div>

        <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "1.5rem", marginBottom: 16 }}>
          Program Unggulan Korporasi
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 18, marginBottom: 32 }}>
          {PROGRAMS.map((p) => (
            <div key={p.code} className="surface-card">
              <span className="badge badge-gold" style={{ marginBottom: 10 }}>{p.code}</span>
              <h3 style={{ fontSize: "1.02rem", marginBottom: 6 }}>{p.title}</h3>
              <p style={{ fontSize: "0.87rem", color: "var(--ink-secondary)" }}>{p.desc}</p>
            </div>
          ))}
        </div>

        <div className="surface-card">
          <h2 style={{ fontSize: "1.1rem", marginBottom: 12 }}>Klien Institusi &amp; Korporasi Absolfin</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            {CLIENTS.map((c) => (
              <span key={c} className="badge badge-neutral" style={{ padding: "6px 14px" }}>
                <CheckCircle2 size={13} color="var(--brand-emerald)" /> {c}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
