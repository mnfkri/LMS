import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { deletePrivateFile, isGoogleDriveConfigured } from "@/lib/google-drive";

// Daily job: delete verification documents 30 days after the decision (status/dates/notes are kept).
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "CRON_SECRET belum diatur." }, { status: 503 });
  const given = req.headers.get("authorization") || "";
  const expected = `Bearer ${secret}`;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isGoogleDriveConfigured()) {
    return NextResponse.json({ error: "Google Drive belum dikonfigurasi." }, { status: 503 });
  }

  const due = await prisma.accountVerification.findMany({
    where: { filesDeleteAt: { lte: new Date() }, filesDeletedAt: null },
    include: { files: true },
    take: 50,
  });
  let deleted = 0;
  let failed = 0;
  for (const v of due) {
    let ok = true;
    for (const f of v.files) {
      if (!f.driveFileId) continue;
      try {
        if (await deletePrivateFile(f.driveFileId)) {
          await prisma.verificationFile.update({ where: { id: f.id }, data: { driveFileId: null } });
        } else ok = false;
      } catch {
        ok = false;
      }
    }
    if (ok) {
      await prisma.accountVerification.update({ where: { id: v.id }, data: { filesDeletedAt: new Date() } });
      await prisma.verificationAudit.create({
        data: { verificationId: v.id, actorName: "SYSTEM", action: "FILES_DELETED" },
      });
      deleted += 1;
    } else failed += 1;
  }
  return NextResponse.json({ checked: due.length, deleted, failed });
}
