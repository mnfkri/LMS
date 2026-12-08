import Link from "next/link";
import { redirect } from "next/navigation";
import { Award, ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatDateID, AUDIENCE_LABELS } from "@/lib/format";

export default async function CertificatesListPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const isStaff = user.role === "ADMIN" || user.role === "INSTRUCTOR";

  const certificates = await prisma.certificate.findMany({
    where: isStaff ? {} : { userId: user.id },
    include: {
      user: { select: { name: true, segment: true, organization: true } },
      course: { select: { title: true, slug: true, level: true } },
    },
    orderBy: { issuedAt: "desc" },
  });

  return (
    <div className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <p className="hero-eyebrow" style={{ marginBottom: 6 }}>
              Kredensial Digital Absolfin
            </p>
            <h1 className="section-title">
              {isStaff ? "Registri Sertifikat Peserta" : "Sertifikat Kelulusan Saya"}
            </h1>
            <p className="section-subtitle">
              Setiap sertifikat dilengkapi nomor verifikasi unik dan dapat dicetak atau disimpan sebagai PDF.
            </p>
          </div>
          <Link href="/dashboard" className="btn btn-secondary btn-sm">
            Kembali ke Portal
          </Link>
        </div>

        {certificates.length === 0 ? (
          <div className="surface-card" style={{ textAlign: "center", padding: "52px 24px" }}>
            <Award size={36} color="var(--brand-gold)" style={{ margin: "0 auto 12px" }} />
            <h2 style={{ fontSize: "1.15rem", marginBottom: 6 }}>Belum Ada Sertifikat</h2>
            <p style={{ color: "var(--ink-secondary)", fontSize: "0.92rem", marginBottom: 20 }}>
              Selesaikan kursus dan lulus ujian akhir untuk memperoleh sertifikat resmi Absolfin Academy.
            </p>
            <Link href="/" className="btn btn-primary">
              Jelajahi Kursus
            </Link>
          </div>
        ) : (
          <div className="courses-grid">
            {certificates.map((cert) => (
              <div key={cert.id} className="surface-card" style={{ display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                  <span className="badge badge-gold">
                    <Award size={12} /> {cert.certificateNo}
                  </span>
                  <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700, color: "var(--brand-emerald)", fontSize: "0.9rem" }}>
                    Skor {cert.score}%
                  </span>
                </div>
                <h2 style={{ fontSize: "1.05rem", marginBottom: 6 }}>{cert.course.title}</h2>
                <p style={{ fontSize: "0.86rem", color: "var(--ink-secondary)", marginBottom: 14, flex: 1 }}>
                  Penerima: <strong>{cert.user.name}</strong> ({AUDIENCE_LABELS[cert.user.segment] || cert.user.segment})
                  <br />
                  Diterbitkan: {formatDateID(cert.issuedAt)}
                </p>
                <Link
                  href={`/certificates/${cert.id}`}
                  id={`open-cert-${cert.certificateNo}`}
                  className="btn btn-primary btn-sm"
                  style={{ width: "100%" }}
                >
                  <span>Buka &amp; Cetak Sertifikat</span>
                  <ArrowRight size={15} />
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
