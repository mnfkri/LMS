import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatDateID, AUDIENCE_LABELS } from "@/lib/format";
import { PrintCertificateButton } from "@/components/PrintCertificateButton";

export default async function CertificateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const cert = await prisma.certificate.findUnique({
    where: { id },
    include: {
      user: { select: { name: true, segment: true, organization: true } },
      course: {
        select: {
          title: true,
          durationHours: true,
          instructor: { select: { name: true, organization: true } },
        },
      },
    },
  });

  if (!cert) notFound();

  return (
    <div className="section">
      <div className="container">
        <div
          className="no-print"
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            maxWidth: 900,
            margin: "0 auto 24px",
          }}
        >
          <Link href="/certificates" className="btn btn-ghost btn-sm" style={{ paddingLeft: 0 }}>
            <ArrowLeft size={16} />
            <span>Semua Sertifikat</span>
          </Link>
          <PrintCertificateButton />
        </div>

        <div className="certificate-paper">
          <div className="certificate-inner">
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                fontSize: "0.78rem",
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.14em",
                color: "var(--brand-gold)",
                marginBottom: 14,
              }}
            >
              <ShieldCheck size={16} />
              <span>Absolfin Capital Market Academy</span>
            </div>

            <h1
              style={{
                fontFamily: "var(--font-serif)",
                fontSize: "1.9rem",
                letterSpacing: "0.04em",
                textTransform: "uppercase",
                color: "var(--ink-primary)",
                marginBottom: 14,
              }}
            >
              Sertifikat Kelulusan
            </h1>

            <p style={{ color: "var(--ink-muted)", fontSize: "0.95rem" }}>
              Dengan ini menyatakan bahwa
            </p>

            <div className="certificate-recipient">{cert.user.name}</div>

            <p style={{ color: "var(--ink-secondary)", fontSize: "0.9rem", marginBottom: 22 }}>
              Kategori {AUDIENCE_LABELS[cert.user.segment] || cert.user.segment}
              {cert.user.organization ? ` · ${cert.user.organization}` : ""}
            </p>

            <p style={{ color: "var(--ink-muted)", fontSize: "0.92rem", marginBottom: 8 }}>
              telah menyelesaikan seluruh kurikulum dan lulus ujian kompetensi program
            </p>

            <h2
              style={{
                fontFamily: "var(--font-serif)",
                fontSize: "1.55rem",
                color: "var(--brand-navy)",
                maxWidth: 680,
                margin: "0 auto 24px",
              }}
            >
              {cert.course.title}
            </h2>

            <div
              style={{
                display: "inline-flex",
                flexWrap: "wrap",
                gap: 24,
                padding: "12px 24px",
                background: "var(--bg-canvas)",
                border: "1px solid var(--border-subtle)",
                borderRadius: "var(--radius-sm)",
                fontSize: "0.86rem",
                marginBottom: 38,
              }}
            >
              <div>
                <span style={{ color: "var(--ink-muted)" }}>Nilai Ujian: </span>
                <strong style={{ fontFamily: "var(--font-mono)", color: "var(--brand-emerald)" }}>
                  {cert.score}%
                </strong>
              </div>
              <div>
                <span style={{ color: "var(--ink-muted)" }}>Durasi Program: </span>
                <strong>{cert.course.durationHours} Jam Pelajaran</strong>
              </div>
              <div>
                <span style={{ color: "var(--ink-muted)" }}>Tanggal Terbit: </span>
                <strong>{formatDateID(cert.issuedAt)}</strong>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "flex-end",
                gap: 24,
                paddingTop: 24,
                borderTop: "1px solid var(--border-subtle)",
                textAlign: "left",
              }}
            >
              <div>
                <div
                  style={{
                    fontFamily: "var(--font-serif)",
                    fontSize: "1.1rem",
                    fontWeight: 700,
                    color: "var(--brand-navy)",
                  }}
                >
                  {cert.course.instructor.name}
                </div>
                <div style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>
                  Lead Instructor · Absolfin Academy
                </div>
              </div>

              <div style={{ textAlign: "right" }}>
                <div
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.86rem",
                    fontWeight: 700,
                    color: "var(--ink-primary)",
                  }}
                >
                  No. {cert.certificateNo}
                </div>
                <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                  Terverifikasi oleh Sistem LMS Absolfin
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
