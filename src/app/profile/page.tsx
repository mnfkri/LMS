import Link from "next/link";
import { redirect } from "next/navigation";
import { Award, BookOpen, ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { AUDIENCE_LABELS, ROLE_LABELS, formatDateID } from "@/lib/format";
import { ProfileForm } from "@/components/ProfileForm";
import { VerificationPanel, type VerificationView } from "@/components/VerificationPanel";
import { activeVerification, canRenewVerification } from "@/lib/eligibility";
import { isVerificationStorageConfigured } from "@/lib/google-drive";
import { MAX_REJECTIONS } from "@/lib/verification";

export default async function ProfilePage() {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) redirect("/login");

  const [user, enrollmentCount, certificateCount] = await Promise.all([
    prisma.user.findUnique({
      where: { id: sessionUser.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        segment: true,
        organization: true,
        googleId: true,
        verifiedType: true,
        verifiedUntil: true,
        createdAt: true,
      },
    }),
    prisma.enrollment.count({ where: { userId: sessionUser.id } }),
    prisma.certificate.count({ where: { userId: sessionUser.id } }),
  ]);

  if (!user) redirect("/login");

  const [latest, lastApproval] = await Promise.all([
    prisma.accountVerification.findFirst({ where: { userId: user.id }, orderBy: { submittedAt: "desc" } }),
    prisma.accountVerification.findFirst({
      where: { userId: user.id, status: "APPROVED" },
      orderBy: { decidedAt: "desc" },
      select: { decidedAt: true },
    }),
  ]);
  const rejections = await prisma.accountVerification.count({
    where: {
      userId: user.id,
      status: "REJECTED",
      ...(lastApproval?.decidedAt ? { submittedAt: { gt: lastApproval.decidedAt } } : {}),
    },
  });
  const activeType = activeVerification(user);
  const verificationView: VerificationView = {
    activeType,
    activeUntil: activeType && user.verifiedUntil ? user.verifiedUntil.toISOString() : null,
    canRenewNow: Boolean(activeType) && canRenewVerification(user.verifiedUntil),
    latest: latest
      ? { status: latest.status, type: latest.type, rejectReason: latest.rejectReason, submittedAt: latest.submittedAt.toISOString() }
      : null,
    rejectionsLeft: Math.max(0, MAX_REJECTIONS - rejections),
    storageReady: isVerificationStorageConfigured(),
  };

  const initials = user.name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();

  return (
    <div className="section">
      <div className="container" style={{ maxWidth: 880 }}>
        <div className="surface-card" style={{ marginBottom: 24, display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 12,
                background: "var(--brand-navy)",
                color: "#ffffff",
                display: "grid",
                placeItems: "center",
                fontSize: "1.15rem",
                fontWeight: 600,
              }}
            >
              {initials}
            </div>
            <div>
              <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "1.65rem", fontWeight: 500, lineHeight: 1.2 }}>
                {user.name}
              </h1>
              <p style={{ fontSize: "0.86rem", color: "var(--ink-secondary)", marginTop: 2 }}>
                {ROLE_LABELS[user.role] || user.role} · {AUDIENCE_LABELS[user.segment] || user.segment}
                {user.organization ? ` · ${user.organization}` : ""}
              </p>
              <p style={{ fontSize: "0.78rem", color: "var(--ink-muted)", marginTop: 2 }}>
                Bergabung sejak {formatDateID(user.createdAt)}
              </p>
            </div>
          </div>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Link href="/dashboard" className="btn btn-secondary btn-sm">
              <BookOpen size={16} strokeWidth={1.5} />
              <span>{enrollmentCount} kelas aktif</span>
            </Link>
            <Link href="/certificates" className="btn btn-secondary btn-sm">
              <Award size={16} strokeWidth={1.5} />
              <span>{certificateCount} sertifikat</span>
              <ArrowRight size={14} strokeWidth={1.5} />
            </Link>
          </div>
        </div>

        <VerificationPanel view={verificationView} />

        <ProfileForm
          initialName={user.name}
          email={user.email}
          initialSegment={user.segment}
          initialOrganization={user.organization || ""}
          hasGoogle={Boolean(user.googleId)}
        />
      </div>
    </div>
  );
}
