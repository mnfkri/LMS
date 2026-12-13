import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { parsePricingTiers } from "@/lib/format";
import { isDemoModeEnabled } from "@/lib/demo-mode";
import { grantDriveFolderViewer } from "@/lib/google-drive";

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

    const course = await prisma.course.findUnique({ where: { id: courseId } });
    if (!course) {
      return NextResponse.json({ error: "Program pelatihan tidak ditemukan." }, { status: 404 });
    }

    const tiers = parsePricingTiers(course.pricingTiersJson, course.price);
    const chosenTier = tiers.find((t) => t.key === tierKey) || tiers[0];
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

    const count = await prisma.order.count();
    const invoiceNo = `INV-${new Date().getFullYear()}-${String(count + 1001).padStart(4, "0")}`;

    const order = await prisma.order.create({
      data: {
        invoiceNo,
        userId: user.id,
        courseId: course.id,
        tierLabel: chosenTier.label,
        baseAmount,
        discountAmount,
        finalAmount,
        voucherCode: appliedVoucherCode,
        status: isInstantPaid ? "PAID" : "PENDING",
        paymentMethod,
        paymentNote,
        proofUrl: proofUrl && proofUrl.length <= 2_000_000 ? proofUrl : null,
        paidAt: isInstantPaid ? new Date() : null,
      },
    });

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
          `Peserta: ${user.name} (${user.email})`,
          `Program: ${course.title}`,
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
            }).catch((err) => console.warn("Telegram notify warning:", err));
          }
        } else {
          await fetch(`https://api.telegram.org/bot${botToken}/sendPhoto`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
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

    if (appliedVoucherId && isInstantPaid) {
      await prisma.voucher.update({
        where: { id: appliedVoucherId },
        data: { usedCount: { increment: 1 } },
      });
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
