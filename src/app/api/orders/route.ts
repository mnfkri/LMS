import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { parsePricingTiers } from "@/lib/format";
import { eligibleTiers, tierRequirement } from "@/lib/eligibility";
import { isDemoModeEnabled } from "@/lib/demo-mode";
import { grantDriveFolderViewer } from "@/lib/google-drive";
import { checkRateLimit } from "@/lib/rate-limit";
import crypto from "crypto";

class VoucherExhaustedError extends Error {}

const INVOICE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function generateInvoiceNo() {
  const bytes = crypto.randomBytes(6);
  let suffix = "";
  for (let i = 0; i < 6; i++) suffix += INVOICE_ALPHABET[bytes[i] % INVOICE_ALPHABET.length];
  return `INV-${new Date().getFullYear()}-${suffix}`;
}

// Telegram legacy Markdown: neutralise user-controlled text so it cannot break/inject formatting.
function tgEscape(text: string) {
  return text.replace(/[_*`\[\]]/g, "\\$&");
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }

    const body = await req.json();
    const courseId = String(body.courseId || "");
    const tierKey = String(body.tierKey || "reguler");
    const voucherCodeRaw = body.voucherCode ? String(body.voucherCode).trim().toUpperCase() : "";
    const paymentMethodRaw = String(body.paymentMethod || "TRANSFER_MANUAL");
    const paymentNote = body.paymentNote ? String(body.paymentNote).trim() : null;
    const rawProof = body.proofUrl ? String(body.proofUrl).trim() : null;
    const isSafeProof =
      rawProof &&
      rawProof.length <= 2_000_000 &&
      (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(rawProof) ||
        /^https:\/\/[^\s"'<>]+$/.test(rawProof));
    const proofUrl = isSafeProof ? rawProof : null;

    if (paymentMethodRaw === "DEMO_INSTANT" && !isDemoModeEnabled()) {
      return NextResponse.json(
        { error: "Mode pembayaran simulasi tidak aktif pada mode produksi. Gunakan Transfer Manual atau Kode Voucher." },
        { status: 403 }
      );
    }

    const rl = await checkRateLimit(`order:${user.id}`, 20, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak percobaan. Coba lagi beberapa menit lagi." },
        { status: 429 }
      );
    }

    const course = await prisma.course.findUnique({ where: { id: courseId } });
    const isStaffBuyer = user.role === "ADMIN" || user.role === "INSTRUCTOR";
    if (course && !course.published && !isStaffBuyer) {
      return NextResponse.json({ error: "Program pelatihan tidak ditemukan." }, { status: 404 });
    }
    if (!course) {
      return NextResponse.json({ error: "Program pelatihan tidak ditemukan." }, { status: 404 });
    }

    const [activeEnrollment, pendingOrder] = await Promise.all([
      prisma.enrollment.findUnique({
        where: { userId_courseId: { userId: user.id, courseId: course.id } },
      }),
      prisma.order.findFirst({
        where: { userId: user.id, courseId: course.id, status: "PENDING" },
        select: { invoiceNo: true },
      }),
    ]);
    if (activeEnrollment && (!activeEnrollment.expiresAt || activeEnrollment.expiresAt > new Date())) {
      return NextResponse.json({ error: "Anda sudah terdaftar pada program ini." }, { status: 409 });
    }
    if (pendingOrder) {
      return NextResponse.json(
        { error: `Anda masih memiliki pesanan ${pendingOrder.invoiceNo} yang menunggu konfirmasi pembayaran.` },
        { status: 409 }
      );
    }

    const tiers = parsePricingTiers(course.pricingTiersJson, course.price);
    // Price tier is decided by the server: promo tiers need an active Mahasiswa/Dosen verification.
    const requestedTier = tiers.find((t) => t.key === tierKey);
    if (!requestedTier) {
      return NextResponse.json({ error: "Paket harga tidak valid." }, { status: 400 });
    }
    const allowedTiers = eligibleTiers(tiers, user);
    const chosenTier = allowedTiers.find((t) => t.key === requestedTier.key);
    if (!chosenTier) {
      const need = tierRequirement(requestedTier);
      return NextResponse.json(
        {
          error:
            need === "DOSEN"
              ? "Paket ini khusus Dosen yang akunnya sudah diverifikasi Admin."
              : "Paket ini khusus Mahasiswa yang akunnya sudah diverifikasi Admin.",
        },
        { status: 403 }
      );
    }
    const baseAmount = chosenTier.price;

    let discountAmount = 0;
    let appliedVoucherId: string | null = null;
    let appliedVoucherCode: string | null = null;

    if (voucherCodeRaw) {
      const voucher = await prisma.voucher.findUnique({ where: { code: voucherCodeRaw } });
      if (
        !voucher ||
        !voucher.active ||
        (voucher.expiresAt && voucher.expiresAt < new Date()) ||
        voucher.usedCount >= voucher.maxUses ||
        (voucher.courseId && voucher.courseId !== course.id)
      ) {
        return NextResponse.json(
          { error: "Kode voucher tidak valid atau kuota sudah habis." },
          { status: 400 }
        );
      }
      const alreadyUsed = await prisma.order.findFirst({
        where: { userId: user.id, voucherCode: voucher.code, status: { in: ["PENDING", "PAID"] } },
        select: { id: true },
      });
      if (alreadyUsed) {
        return NextResponse.json(
          { error: "Anda sudah pernah menggunakan kode voucher ini." },
          { status: 400 }
        );
      }
      discountAmount = Math.round((baseAmount * voucher.discountPercent) / 100);
      appliedVoucherId = voucher.id;
      appliedVoucherCode = voucher.code;
    }

    const finalAmount = Math.max(0, baseAmount - discountAmount);
    const isInstantPaid =
      finalAmount === 0 || (paymentMethodRaw === "DEMO_INSTANT" && isDemoModeEnabled());
    const paymentMethod =
      finalAmount === 0
        ? "VOUCHER_100"
        : isInstantPaid
          ? "DEMO_INSTANT"
          : "TRANSFER_MANUAL";

    if (paymentMethod === "TRANSFER_MANUAL" && !proofUrl) {
      return NextResponse.json(
        { error: "Bukti transfer wajib dilampirkan untuk pembayaran Transfer Manual." },
        { status: 400 }
      );
    }

    let order;
    try {
      order = await prisma.$transaction(async (tx) => {
        // Reserve one voucher slot atomically (no over-redemption under concurrent requests).
        // Released again if the order is cancelled.
        if (appliedVoucherId) {
          const reserved = await tx.$executeRaw`
            UPDATE "Voucher" SET "usedCount" = "usedCount" + 1
            WHERE "id" = ${appliedVoucherId} AND "usedCount" < "maxUses" AND "active" = true`;
          if (reserved === 0) throw new VoucherExhaustedError();
        }
        return tx.order.create({
          data: {
            invoiceNo: generateInvoiceNo(),
            userId: user.id,
            courseId: course.id,
            tierLabel: chosenTier.label,
            baseAmount,
            discountAmount,
            finalAmount,
            voucherCode: appliedVoucherCode,
            voucherReserved: Boolean(appliedVoucherId),
            status: isInstantPaid ? "PAID" : "PENDING",
            paymentMethod,
            paymentNote,
            proofUrl,
            paidAt: isInstantPaid ? new Date() : null,
          },
        });
      });
    } catch (e) {
      if (e instanceof VoucherExhaustedError) {
        return NextResponse.json(
          { error: "Kode voucher tidak valid atau kuota sudah habis." },
          { status: 400 }
        );
      }
      throw e;
    }

    // Optional 100% free Telegram Admin notification with proof photo + submit timestamp
    if (paymentMethod === "TRANSFER_MANUAL" && proofUrl) {
      const botToken = process.env.TELEGRAM_BOT_TOKEN;
      const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID;
      if (botToken && chatId) {
        const submittedWib = new Intl.DateTimeFormat("id-ID", {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "Asia/Jakarta",
        }).format(order.createdAt);
        const caption = [
          `📥 *Pembayaran Baru Masuk*`,
          `Invoice: \`${order.invoiceNo}\``,
          `Peserta: ${tgEscape(user.name)} (${tgEscape(user.email)})`,
          `Program: ${tgEscape(course.title)}`,
          `Nominal: Rp ${finalAmount.toLocaleString("id-ID")}`,
          `Waktu Submit: ${submittedWib} WIB`,
        ].join("\n");

        if (proofUrl.startsWith("data:image/")) {
          const match = proofUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/);
          if (match) {
            const form = new FormData();
            form.append("chat_id", chatId);
            form.append("caption", caption);
            form.append("parse_mode", "Markdown");
            const buf = Buffer.from(match[2], "base64");
            form.append("photo", new Blob([buf], { type: `image/${match[1]}` }), `${order.invoiceNo}.${match[1]}`);
            await fetch(`https://api.telegram.org/bot${botToken}/sendPhoto`, {
              method: "POST",
              body: form,
              signal: AbortSignal.timeout(5000),
            }).catch((err) => console.warn("Telegram notify warning:", err));
          }
        } else {
          await fetch(`https://api.telegram.org/bot${botToken}/sendPhoto`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: AbortSignal.timeout(5000),
            body: JSON.stringify({
              chat_id: chatId,
              photo: proofUrl,
              caption,
              parse_mode: "Markdown",
            }),
          }).catch((err) => console.warn("Telegram notify warning:", err));
        }
      }
    }

    if (isInstantPaid) {
      const expiresAt = new Date(Date.now() + (course.accessDays || 365) * 24 * 60 * 60 * 1000);
      const driveRes = course.driveFolderId
        ? await grantDriveFolderViewer(course.driveFolderId, user.email)
        : null;

      await prisma.enrollment.upsert({
        where: { userId_courseId: { userId: user.id, courseId: course.id } },
        update: {
          expiresAt,
          ...(driveRes?.ok && driveRes.permissionId
            ? { drivePermissionId: driveRes.permissionId, driveAccessGrantedAt: new Date() }
            : {}),
        },
        create: {
          userId: user.id,
          courseId: course.id,
          progressPct: 0,
          expiresAt,
          drivePermissionId: driveRes?.ok ? driveRes.permissionId || null : null,
          driveAccessGrantedAt: driveRes?.ok ? new Date() : null,
        },
      });
    }

    return NextResponse.json(
      {
        order,
        unlocked: isInstantPaid,
        courseSlug: course.slug,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create order error:", err);
    return NextResponse.json({ error: "Gagal memproses pesanan." }, { status: 500 });
  }
}
