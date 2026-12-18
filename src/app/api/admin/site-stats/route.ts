import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { invalidateCatalog } from "@/lib/catalog";
import { sanitizeSiteStats } from "@/lib/site-stats";

export async function PUT(req: Request) {
  try {
    const admin = await getCurrentUser();
    if (!admin || admin.role !== "ADMIN") {
      return NextResponse.json({ error: "Hanya Admin yang dapat mengubah statistik." }, { status: 403 });
    }
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
    }
    const b = body as Record<string, unknown>;
    // Reject (instead of silently defaulting) values an admin typed wrongly.
    const pr = Number(b.passRate);
    if (!Number.isFinite(pr) || pr < 0 || pr > 100) {
      return NextResponse.json({ error: "Tingkat kelulusan harus 0–100." }, { status: 400 });
    }
    const baseline = Number(b.alumniBaseline);
    if (!Number.isInteger(baseline) || baseline < 0) {
      return NextResponse.json({ error: "Alumni awal harus bilangan bulat ≥ 0." }, { status: 400 });
    }
    if (typeof b.alumniSince !== "string" || Number.isNaN(Date.parse(b.alumniSince))) {
      return NextResponse.json({ error: "Tanggal acuan alumni tidak valid." }, { status: 400 });
    }
    if (Array.isArray(b.programRates)) {
      for (const r of b.programRates as Record<string, unknown>[]) {
        const n = Number(r?.rate);
        if (!Number.isFinite(n) || n < 0 || n > 100) {
          return NextResponse.json({ error: "Persentase tiap program harus 0–100." }, { status: 400 });
        }
      }
    }
    const clean = sanitizeSiteStats(b);
    await prisma.siteSetting.upsert({
      where: { key: "stats" },
      update: { valueJson: JSON.stringify(clean), updatedByName: admin.name },
      create: { key: "stats", valueJson: JSON.stringify(clean), updatedByName: admin.name },
    });
    invalidateCatalog();
    return NextResponse.json({ stats: clean });
  } catch (err) {
    console.error("Site stats error:", err);
    return NextResponse.json({ error: "Gagal menyimpan statistik." }, { status: 500 });
  }
}
