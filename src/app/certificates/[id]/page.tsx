import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatDateID, AUDIENCE_LABELS } from "@/lib/format";
import { PrintCertificateButton } from "@/components/PrintCertificateButton";

export default async function CertificateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [cert, currentUser] = await Promise.all([
    prisma.certificate.findUnique({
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
    }),
    getCurrentUser(),
  ]);

  if (!cert) notFound();

  const baseUrl = (process.env.APP_URL || "https://absolfinlms.vercel.app").replace(/\/$/, "");
  const verifyUrl = `${baseUrl}/verify/${encodeURIComponent(cert.certificateNo)}`;
  const qrSvg = await QRCode.toString(verifyUrl, {
    type: "svg",
    margin: 1,
    width: 84,
    color: { dark: "#10233F", light: "#FFFFFF" },
  });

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
            <ArrowLeft size={16} strokeWidth={1.5} />
            <span>Semua sertifikat</span>
          </Link>
          <div style={{ display: "flex", gap: 8 }}>
            {currentUser?.role === "ADMIN" && (
              <Link href={`/verify/${cert.certificateNo}`} className="btn btn-secondary btn-sm">
                Verifikasi sertifikat
              </Link>
            )}
            <PrintCertificateButton />
          </div>
        </div>

        <div className="certificate-paper">
          <div className="certificate-inner">
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                fontSize: "0.82rem",
                fontWeight: 500,
                color: "var(--brand-gold)",
                marginBottom: 12,
              }}
            >
              <ShieldCheck size={16} strokeWidth={1.5} />
              <span>PT Salasa Inovasi Investama · Absolfin</span>
            </div>

            <h1
              style={{
                fontFamily: "var(--font-serif)",
                fontSize: "1.9rem",
                fontWeight: 500,
                color: "var(--ink-primary)",
                marginBottom: 12,
              }}
            >
              Sertifikat Kelulusan
            </h1>

            <p style={{ color: "var(--ink-muted)", fontSize: "0.92rem" }}>
              Dengan ini menyatakan bahwa
            </p>

            <div className="certificate-recipient">{cert.recipientName || cert.user.name}</div>

            <p style={{ color: "var(--ink-secondary)", fontSize: "0.88rem", marginBottom: 20 }}>
              Kategori {AUDIENCE_LABELS[cert.user.segment] || cert.user.segment}
              {(cert.recipientOrg ?? cert.user.organization)
                ? ` · ${cert.recipientOrg ?? cert.user.organization}`
                : ""}
            </p>

            <p style={{ color: "var(--ink-muted)", fontSize: "0.9rem", marginBottom: 8 }}>
              telah menyelesaikan seluruh kurikulum berurutan dan lulus ujian kompetensi program
            </p>

            <h2
              style={{
                fontFamily: "var(--font-serif)",
                fontSize: "1.5rem",
                fontWeight: 500,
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
                marginBottom: 32,
              }}
            >
              <div>
                <span style={{ color: "var(--ink-muted)" }}>Nilai ujian: </span>
                <strong className="tabular" style={{ fontFamily: "var(--font-mono)", color: "var(--brand-emerald)", fontWeight: 500 }}>
                  {cert.score}%
                </strong>
              </div>
              <div>
                <span style={{ color: "var(--ink-muted)" }}>Durasi: </span>
                <strong style={{ fontWeight: 500 }}>{cert.course.durationHours} jam pelajaran</strong>
              </div>
              <div>
                <span style={{ color: "var(--ink-muted)" }}>Tanggal terbit: </span>
                <strong style={{ fontWeight: 500 }}>{formatDateID(cert.issuedAt)}</strong>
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
                    fontWeight: 500,
                    color: "var(--brand-navy)",
                  }}
                >
                  {cert.course.instructor.name}
                </div>
                <div style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>
                  Lead Instructor · Absolfin Capital Market Academy
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{ textAlign: "right" }}>
                  <div
                    className="tabular"
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.86rem",
                      fontWeight: 500,
                      color: "var(--ink-primary)",
                    }}
                  >
                    No. {cert.certificateNo}
                  </div>
                  <div style={{ fontSize: "0.75rem", color: "var(--ink-muted)" }}>
                    Pindai QR untuk verifikasi keaslian
                  </div>
                </div>
                <div
                  style={{
                    width: 84,
                    height: 84,
                    padding: 4,
                    border: "1px solid var(--border-subtle)",
                    borderRadius: 6,
                    background: "#ffffff",
                  }}
                  dangerouslySetInnerHTML={{ __html: qrSvg }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
