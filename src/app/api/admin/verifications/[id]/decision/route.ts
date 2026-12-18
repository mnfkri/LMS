import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { FILE_RETENTION_DAYS, VERIFICATION_MONTHS, addDays, addMonths } from "@/lib/verification";

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const admin = await getCurrentUser();
    if (!admin || admin.role !== "ADMIN") {
      return NextResponse.json({ error: "Hanya Admin yang dapat memutuskan verifikasi." }, { status: 403 });
    }
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const decision = String(body.decision || "");
    const reason = String(body.reason || "").trim();
    if (decision !== "APPROVE" && decision !== "REJECT") {
      return NextResponse.json({ error: "Keputusan tidak valid." }, { status: 400 });
    }
    if (decision === "REJECT" && reason.length < 5) {
      return NextResponse.json({ error: "Alasan penolakan wajib diisi (min. 5 karakter)." }, { status: 400 });
    }

    const now = new Date();
    const result = await prisma.$transaction(async (tx) => {
      // Claim atomically so two admins cannot decide the same request.
      const claimed = await tx.accountVerification.updateMany({
        where: { id, status: "PENDING" },
        data: {
          status: decision === "APPROVE" ? "APPROVED" : "REJECTED",
          decidedAt: now,
          decidedById: admin.id,
          decidedByName: admin.name,
          rejectReason: decision === "REJECT" ? reason.slice(0, 500) : null,
          filesDeleteAt: addDays(now, FILE_RETENTION_DAYS),
        },
      });
      if (claimed.count === 0) return null;
      const rec = await tx.accountVerification.findUniqueOrThrow({ where: { id } });
      if (decision === "APPROVE") {
        await tx.user.update({
          where: { id: rec.userId },
          data: { verifiedType: rec.type, verifiedUntil: addMonths(now, VERIFICATION_MONTHS) },
        });
      }
      await tx.verificationAudit.create({
        data: {
          verificationId: id,
          actorId: admin.id,
          actorName: admin.name,
          action: decision === "APPROVE" ? "APPROVED" : "REJECTED",
        },
      });
      return rec;
    });

    if (!result) {
      return NextResponse.json({ error: "Pengajuan tidak ditemukan atau sudah diputuskan." }, { status: 409 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Verification decision error:", err);
    return NextResponse.json({ error: "Gagal menyimpan keputusan." }, { status: 500 });
  }
}
