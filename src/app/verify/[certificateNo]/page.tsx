import Link from "next/link";
import { ShieldCheck, XCircle, ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatDateID, AUDIENCE_LABELS } from "@/lib/format";

export default async function VerifyCertificateResultPage({
  params,
}: {
  params: Promise<{ certificateNo: string }>;
}) {
  const { certificateNo } = await params;
  const normalized = decodeURIComponent(certificateNo).trim().toUpperCase();

  const cert = await prisma.certificate.findUnique({
    where: { certificateNo: normalized },
    include: {
      user: { select: { name: true, segment: true, organization: true } },
      course: {
        select: {
          title: true,
          code: true,
          durationHours: true,
          instructor: { select: { name: true } },
        },
      },
    },
  });

  return (
    <div className="section">
      <div className="container" style={{ maxWidth: 680 }}>
        <Link href="/verify" className="btn btn-ghost btn-sm" style={{ paddingLeft: 0, marginBottom: 16 }}>
          <ArrowLeft size={16} strokeWidth={1.5} />
          <span>Periksa nomor lain</span>
        </Link>

        {cert ? (
          <div className="surface-card" style={{ padding: 32 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
              <span className="badge badge-emerald" style={{ padding: "4px 10px" }}>
                <ShieldCheck size={15} strokeWidth={1.5} /> Sertifikat terverifikasi resmi
              </span>
              <span className="course-code-mono" style={{ fontSize: "0.84rem" }}>
                {cert.certificateNo}
              </span>
            </div>

            <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "1.9rem", fontWeight: 500, marginBottom: 6 }}>
              {cert.recipientName || cert.user.name}
            </h1>
            <p style={{ fontSize: "0.9rem", color: "var(--ink-secondary)", marginBottom: 24 }}>
              Kategori {AUDIENCE_LABELS[cert.user.segment] || cert.user.segment}
              {(cert.recipientOrg ?? cert.user.organization)
                ? ` · ${cert.recipientOrg ?? cert.user.organization}`
                : ""}
            </p>

            <div className="table-wrap" style={{ marginBottom: 24 }}>
              <table className="data-table">
                <tbody>
                  <tr>
                    <th style={{ width: 180 }}>Program pelatihan</th>
                    <td style={{ fontWeight: 500 }}>{cert.course.title}</td>
                  </tr>
                  <tr>
                    <th>Nilai kelulusan</th>
                    <td className="tabular" style={{ fontFamily: "var(--font-mono)", color: "var(--brand-emerald)", fontWeight: 500 }}>
                      {cert.score}%
                    </td>
                  </tr>
                  <tr>
                    <th>Durasi kurikulum</th>
                    <td>{cert.course.durationHours} jam pelajaran</td>
                  </tr>
                  <tr>
                    <th>Tanggal terbit</th>
                    <td>{formatDateID(cert.issuedAt)}</td>
                  </tr>
                  <tr>
                    <th>Instruktur penilai</th>
                    <td>{cert.course.instructor.name}</td>
                  </tr>
                  <tr>
                    <th>Lembaga penerbit</th>
                    <td>PT Salasa Inovasi Investama (Absolfin) · SK Kemenkumham RI AHU-003671.AH.01.30.tahun 2022</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <Link href={`/certificates/${cert.id}`} className="btn btn-secondary btn-sm">
              Lihat lembar e-sertifikat
            </Link>
          </div>
        ) : (
          <div className="surface-card" style={{ padding: 32 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--danger)", marginBottom: 12 }}>
              <XCircle size={20} strokeWidth={1.5} />
              <h1 style={{ fontSize: "1.25rem", fontWeight: 500 }}>Sertifikat tidak ditemukan</h1>
            </div>
            <p style={{ fontSize: "0.9rem", color: "var(--ink-secondary)", marginBottom: 20 }}>
              Nomor <code style={{ fontFamily: "var(--font-mono)" }}>{normalized}</code> tidak tercatat dalam registri resmi Absolfin. Periksa kembali penulisan nomor sertifikat Anda.
            </p>
            <Link href="/verify" className="btn btn-primary btn-sm">
              Coba nomor lain
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
