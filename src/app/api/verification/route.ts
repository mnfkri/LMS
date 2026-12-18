import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { activeVerification } from "@/lib/eligibility";
import { isVerificationStorageConfigured, uploadPrivateFile, deletePrivateFile } from "@/lib/google-drive";
import { DOC_LABELS, MAX_TOTAL_BYTES, MAX_REJECTIONS, REQUIRED_DOCS, sniffFileType, type DocKind } from "@/lib/verification";

export const maxDuration = 60;

// Submit documents to be verified as Mahasiswa / Dosen (account-level, valid 12 months once approved).
export async function POST(req: Request) {
  const uploaded: string[] = [];
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });

    const rl = await checkRateLimit(`verif:${user.id}`, 6, 60 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil(rl.retryAfterSec / 60)} menit.` },
        { status: 429 }
      );
    }
    if (!isVerificationStorageConfigured()) {
      return NextResponse.json(
        { error: "Penyimpanan dokumen belum aktif. Hubungi Admin." },
        { status: 503 }
      );
    }

    const form = await req.formData();
    const type = String(form.get("type") || "");
    if (type !== "MAHASISWA" && type !== "DOSEN") {
      return NextResponse.json({ error: "Jenis verifikasi tidak valid." }, { status: 400 });
    }
    if (form.get("consent") !== "true") {
      return NextResponse.json(
        { error: "Anda harus menyetujui pemrosesan dokumen untuk verifikasi." },
        { status: 400 }
      );
    }
    const nidn = String(form.get("nidn") || "").trim();
    if (type === "DOSEN" && !/^\d{8,12}$/.test(nidn)) {
      return NextResponse.json({ error: "NIDN/NIDK wajib diisi (8–12 digit angka)." }, { status: 400 });
    }

    // Eligibility to submit
    const pending = await prisma.accountVerification.findFirst({ where: { userId: user.id, status: "PENDING" } });
    if (pending) {
      return NextResponse.json({ error: "Pengajuan Anda sedang ditinjau Admin." }, { status: 409 });
    }
    const current = await prisma.user.findUnique({
      where: { id: user.id },
      select: { verifiedType: true, verifiedUntil: true },
    });
    if (
      activeVerification(current) &&
      current?.verifiedUntil &&
      current.verifiedUntil.getTime() > Date.now() + 30 * 86400000
    ) {
      return NextResponse.json(
        { error: "Verifikasi Anda masih aktif. Perpanjangan dibuka 30 hari sebelum masa berlaku habis." },
        { status: 409 }
      );
    }
    const lastApproval = await prisma.accountVerification.findFirst({
      where: { userId: user.id, status: "APPROVED" },
      orderBy: { decidedAt: "desc" },
      select: { decidedAt: true },
    });
    const rejections = await prisma.accountVerification.count({
      where: {
        userId: user.id,
        status: "REJECTED",
        ...(lastApproval?.decidedAt ? { submittedAt: { gt: lastApproval.decidedAt } } : {}),
      },
    });
    if (rejections >= MAX_REJECTIONS) {
      return NextResponse.json(
        { error: `Pengajuan ditolak ${MAX_REJECTIONS} kali. Silakan hubungi Admin untuk bantuan.` },
        { status: 403 }
      );
    }

    // Validate every file before uploading anything
    const kinds = REQUIRED_DOCS[type] as readonly DocKind[];
    let totalBytes = 0;
    const prepared: { kind: DocKind; data: Buffer; mime: string; ext: string }[] = [];
    for (const kind of kinds) {
      const f = form.get(kind);
      if (!(f instanceof File) || f.size === 0) {
        return NextResponse.json({ error: `Dokumen wajib: ${DOC_LABELS[kind]}.` }, { status: 400 });
      }
      totalBytes += f.size;
      if (totalBytes > MAX_TOTAL_BYTES) {
        return NextResponse.json({ error: "Total ukuran dokumen maksimal 4 MB. Kompres atau kecilkan berkas." }, { status: 413 });
      }
      const data = Buffer.from(await f.arrayBuffer());
      const sniffed = sniffFileType(data);
      if (!sniffed) {
        return NextResponse.json({ error: `${DOC_LABELS[kind]} harus berformat PDF, JPG, atau PNG.` }, { status: 400 });
      }
      prepared.push({ kind, data, mime: sniffed.mime, ext: sniffed.ext });
    }

    const record = await prisma.accountVerification.create({
      data: {
        userId: user.id,
        type,
        nidn: type === "DOSEN" ? nidn : null,
        consentAt: new Date(),
        audits: { create: { actorId: user.id, actorName: user.name, action: "SUBMITTED" } },
      },
    });

    try {
      for (const p of prepared) {
        // Neutral file name: no personal data in Drive file names.
        const name = `${record.id}-${p.kind}.${p.ext}`;
        const driveId = await uploadPrivateFile({ name, mime: p.mime, data: p.data });
        uploaded.push(driveId);
        await prisma.verificationFile.create({
          data: { verificationId: record.id, kind: p.kind, driveFileId: driveId, name, mime: p.mime, size: p.data.length },
        });
      }
    } catch (err) {
      await Promise.allSettled(uploaded.map((id) => deletePrivateFile(id)));
      await prisma.accountVerification.delete({ where: { id: record.id } }).catch(() => {});
      console.error("Verification upload error:", err);
      return NextResponse.json({ error: "Gagal menyimpan dokumen. Silakan coba lagi." }, { status: 502 });
    }

    return NextResponse.json({ ok: true, id: record.id });
  } catch (err) {
    await Promise.allSettled(uploaded.map((id) => deletePrivateFile(id)));
    console.error("Verification submit error:", err);
    return NextResponse.json({ error: "Gagal mengajukan verifikasi." }, { status: 500 });
  }
}
