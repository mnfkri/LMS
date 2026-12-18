import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { downloadPrivateFile } from "@/lib/google-drive";

// Authenticated proxy: documents are never publicly shared on Drive.
export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string; fileId: string }> }
) {
  try {
    const admin = await getCurrentUser();
    if (!admin || admin.role !== "ADMIN") {
      return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });
    }
    const { id, fileId } = await context.params;
    const file = await prisma.verificationFile.findFirst({ where: { id: fileId, verificationId: id } });
    if (!file || !file.driveFileId) {
      return NextResponse.json({ error: "Dokumen tidak tersedia (mungkin sudah dihapus sesuai kebijakan retensi)." }, { status: 404 });
    }
    const { data } = await downloadPrivateFile(file.driveFileId);
    await prisma.verificationAudit.create({
      data: { verificationId: id, actorId: admin.id, actorName: admin.name, action: `VIEWED:${file.kind}` },
    });
    return new Response(data, {
      headers: {
        "Content-Type": file.mime,
        "Content-Disposition": `inline; filename="${file.name}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox",
      },
    });
  } catch (err) {
    console.error("Verification file error:", err);
    return NextResponse.json({ error: "Gagal membuka dokumen." }, { status: 500 });
  }
}
