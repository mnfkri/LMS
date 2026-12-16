"use client";

import { useState } from "react";
import { isDemoModeEnabled } from "@/lib/demo-mode";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Ticket, CheckCircle2, ShieldCheck, ArrowRight, Clock, Building2 } from "lucide-react";
import { formatRupiah, type PricingTier } from "@/lib/format";

export function CheckoutClient({
  courseId,
  courseSlug,
  courseTitle,
  courseThumbnail,
  tiers,
}: {
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  courseThumbnail: string;
  tiers: PricingTier[];
}) {
  const router = useRouter();
  const demoMode = isDemoModeEnabled();
  const [selectedTierKey, setSelectedTierKey] = useState(tiers[0]?.key || "reguler");
  const [voucherInput, setVoucherInput] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState<{
    code: string;
    description: string;
    discountPercent: number;
    discountAmount: number;
    finalAmount: number;
  } | null>(null);
  const [voucherMsg, setVoucherMsg] = useState("");
  const [voucherErr, setVoucherErr] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"DEMO_INSTANT" | "TRANSFER_MANUAL">(
    demoMode ? "DEMO_INSTANT" : "TRANSFER_MANUAL"
  );
  const [paymentNote, setPaymentNote] = useState("");
  const [proofUrl, setProofUrl] = useState<string | null>(null);
  const [proofName, setProofName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [pendingInvoice, setPendingInvoice] = useState<{
    invoiceNo: string;
    finalAmount: number;
    submittedAt: string;
  } | null>(null);

  function handleProofFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      setError("Ukuran gambar bukti transfer maksimal 1.5 MB.");
      return;
    }
    setError("");
    setProofName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setProofUrl(reader.result);
    };
    reader.readAsDataURL(file);
  }

  const activeTier = tiers.find((t) => t.key === selectedTierKey) || tiers[0];
  const baseAmount = activeTier?.price || 0;
  const discountAmount = appliedVoucher
    ? Math.round((baseAmount * appliedVoucher.discountPercent) / 100)
    : 0;
  const finalAmount = Math.max(0, baseAmount - discountAmount);

  async function handleApplyVoucher() {
    setVoucherErr("");
    setVoucherMsg("");
    if (!voucherInput.trim()) return;
    try {
      const res = await fetch("/api/vouchers/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: voucherInput.trim(),
          courseId,
          baseAmount,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAppliedVoucher(null);
        setVoucherErr(data.error || "Voucher tidak valid.");
      } else {
        setAppliedVoucher(data);
        setVoucherMsg(
          `Voucher ${data.code} diterapkan (Diskon ${data.discountPercent}% — ${data.description})`
        );
      }
    } catch {
      setVoucherErr("Gagal memeriksa kode voucher.");
    }
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (finalAmount > 0 && paymentMethod === "TRANSFER_MANUAL" && !proofUrl) {
      setError("Bukti transfer wajib dilampirkan sebelum mengirim pesanan.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId,
          tierKey: activeTier.key,
          voucherCode: appliedVoucher?.code || null,
          paymentMethod: finalAmount === 0 ? "VOUCHER_100" : paymentMethod,
          paymentNote: paymentNote.trim() || null,
          proofUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal memproses pesanan.");
        setLoading(false);
        return;
      }

      if (data.unlocked) {
        router.push(`/learn/${courseSlug}`);
        router.refresh();
      } else {
        const submittedAt = new Intl.DateTimeFormat("id-ID", {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "Asia/Jakarta",
        }).format(new Date(data.order.createdAt || Date.now()));
        setPendingInvoice({
          invoiceNo: data.order.invoiceNo,
          finalAmount: data.order.finalAmount,
          submittedAt,
        });
        setLoading(false);
      }
    } catch {
      setError("Koneksi terganggu. Silakan coba lagi.");
      setLoading(false);
    }
  }

  if (pendingInvoice) {
    return (
      <div className="surface-card" style={{ maxWidth: 640, margin: "0 auto", padding: 32 }}>
        <span className="badge badge-gold" style={{ marginBottom: 12 }}>
          <Clock size={13} /> Menunggu Konfirmasi Pembayaran
        </span>
        <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "1.7rem", marginBottom: 10 }}>
          Pesanan &amp; Bukti Bayar Terkirim
        </h1>
        <p style={{ color: "var(--ink-secondary)", marginBottom: 18 }}>
          Nomor Invoice:{" "}
          <strong style={{ fontFamily: "var(--font-mono)", color: "var(--ink-primary)" }}>
            {pendingInvoice.invoiceNo}
          </strong>
          <br />
          Total Transfer:{" "}
          <strong style={{ fontFamily: "var(--font-mono)", color: "var(--brand-navy)" }}>
            {formatRupiah(pendingInvoice.finalAmount)}
          </strong>
          <br />
          Waktu Submit:{" "}
          <strong style={{ color: "var(--ink-primary)" }}>
            {pendingInvoice.submittedAt} WIB
          </strong>
        </p>

        <div
          style={{
            padding: 16,
            borderRadius: "var(--radius-sm)",
            background: "var(--bg-canvas)",
            border: "1px solid var(--border-subtle)",
            fontSize: "0.88rem",
            marginBottom: 22,
          }}
        >
          <strong>Rekening Resmi PT Salasa Inovasi Investama (Absolfin):</strong>
          <br />
          Bank BCA · 123-456-7890 a.n. PT Salasa Inovasi Investama
          <br />
          <span style={{ color: "var(--ink-muted)" }}>
            Bukti transfer Anda sudah tersimpan di sistem. Admin akan memverifikasi dan pelatihan otomatis terbuka di akun Anda.
          </span>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <a
            href={`https://wa.me/6282210792261?text=${encodeURIComponent(
              `Halo Admin Absolfin, saya sudah melampirkan bukti bayar untuk:\n- Invoice: ${pendingInvoice.invoiceNo}\n- Program: ${courseTitle}\n- Nominal: ${formatRupiah(pendingInvoice.finalAmount)}\n- Waktu Submit: ${pendingInvoice.submittedAt} WIB\nMohon dibantu konfirmasinya. Terima kasih.`
            )}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-primary"
          >
            Kirim Notifikasi ke WhatsApp Admin
          </a>
          <Link href="/dashboard" className="btn btn-secondary">
            Lihat Status di Kelas Saya
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleCheckout} className="detail-layout">
      <div>
        <div className="surface-card" style={{ marginBottom: 20 }}>
          <h2 style={{ fontSize: "1.15rem", marginBottom: 14 }}>1. Pilih Paket Pelatihan</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {tiers.map((tier) => {
              const active = tier.key === selectedTierKey;
              return (
                <label
                  key={tier.key}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: 14,
                    padding: "14px 16px",
                    borderRadius: "var(--radius-sm)",
                    border: active ? "2px solid var(--brand-navy)" : "1px solid var(--border-subtle)",
                    background: active ? "hsl(218, 40%, 96%)" : "var(--bg-surface)",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ display: "flex", gap: 10 }}>
                    <input
                      type="radio"
                      name="tier"
                      checked={active}
                      onChange={() => setSelectedTierKey(tier.key)}
                      style={{ marginTop: 4 }}
                    />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "0.94rem" }}>{tier.label}</div>
                      <div style={{ fontSize: "0.82rem", color: "var(--ink-secondary)" }}>{tier.note}</div>
                    </div>
                  </div>
                  <div
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontWeight: 700,
                      color: "var(--brand-navy)",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {formatRupiah(tier.price)}
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        {/* Corporate & Campus Voucher Box */}
        <div className="surface-card" style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <Ticket size={18} color="var(--brand-gold)" />
            <h2 style={{ fontSize: "1.1rem" }}>2. Kode Voucher Kampus / Korporat (Opsional)</h2>
          </div>
          <p style={{ fontSize: "0.84rem", color: "var(--ink-secondary)", marginBottom: 12 }}>
            Punya kode dari KSPM/Kampus atau HRD Perusahaan? Coba kode demo:{" "}
            <code>KSPM-UI-100</code> (Gratis 100%), <code>KORPORAT-100</code> (Gratis 100%), atau{" "}
            <code>ABSOLFIN-20</code> (Diskon 20%).
          </p>
          <div style={{ display: "flex", gap: 10 }}>
            <input
              id="input-voucher-code"
              type="text"
              className="input"
              placeholder="Masukkan kode voucher, mis. KSPM-UI-100"
              value={voucherInput}
              onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
            />
            <button
              type="button"
              id="btn-apply-voucher"
              className="btn btn-secondary"
              onClick={handleApplyVoucher}
            >
              Terapkan
            </button>
          </div>
          {voucherErr && <div className="alert-error" role="alert" style={{ marginTop: 12, marginBottom: 0 }}>{voucherErr}</div>}
          {voucherMsg && <div className="alert-success" style={{ marginTop: 12, marginBottom: 0 }}>{voucherMsg}</div>}
        </div>

        {finalAmount > 0 && (
          <div className="surface-card">
            <h2 style={{ fontSize: "1.1rem", fontWeight: 600, marginBottom: 14 }}>3. Metode pembayaran</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {demoMode && (
                <label
                  style={{
                    display: "flex",
                    gap: 10,
                    padding: "13px 16px",
                    borderRadius: "var(--radius-sm)",
                    border: paymentMethod === "DEMO_INSTANT" ? "2px solid var(--brand-emerald)" : "1px solid var(--border-subtle)",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === "DEMO_INSTANT"}
                    onChange={() => setPaymentMethod("DEMO_INSTANT")}
                    style={{ marginTop: 4 }}
                  />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "0.92rem" }}>
                      Simulasi bayar instan (Mode preview)
                    </div>
                    <div style={{ fontSize: "0.82rem", color: "var(--ink-secondary)" }}>
                      Langsung berstatus lunas dan membuka akses pelatihan LMS sekarang juga untuk uji coba.
                    </div>
                  </div>
                </label>
              )}

              <label
                style={{
                  display: "flex",
                  gap: 10,
                  padding: "13px 16px",
                  borderRadius: "var(--radius-sm)",
                  border: paymentMethod === "TRANSFER_MANUAL" ? "2px solid var(--brand-navy)" : "1px solid var(--border-subtle)",
                  cursor: "pointer",
                }}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === "TRANSFER_MANUAL"}
                  onChange={() => setPaymentMethod("TRANSFER_MANUAL")}
                  style={{ marginTop: 4 }}
                />
                <div>
                  <div style={{ fontWeight: 600, fontSize: "0.92rem" }}>
                    Transfer bank manual (Verifikasi Admin)
                  </div>
                  <div style={{ fontSize: "0.82rem", color: "var(--ink-secondary)" }}>
                    Unggah bukti transfer agar Admin dapat mengonfirmasi dan membuka akses kelas Anda.
                  </div>
                </div>
              </label>
            </div>

            {paymentMethod === "TRANSFER_MANUAL" && (
              <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 12 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="payment-note" className="form-label">
                    Catatan / nama pengirim rekening
                  </label>
                  <input
                    id="payment-note"
                    type="text"
                    className="input"
                    placeholder="Contoh: Transfer BCA a.n. Nama Anda"
                    value={paymentNote}
                    onChange={(e) => setPaymentNote(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="payment-proof" className="form-label">
                    Unggah bukti transfer (JPG/PNG, maks. 1.5 MB — opsional)
                  </label>
                  <input
                    id="payment-proof"
                    type="file"
                    accept="image/*"
                    className="input"
                    style={{ height: "auto", padding: 8 }}
                    onChange={handleProofFile}
                  />
                  {proofName && (
                    <span style={{ fontSize: "0.78rem", color: "var(--brand-emerald)", marginTop: 4, display: "block" }}>
                      File siap dikirim: {proofName}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Order Summary */}
      <aside style={{ position: "sticky", top: 92 }}>
        <div className="surface-card" style={{ padding: 0, overflow: "hidden" }}>
          <img
            src={courseThumbnail}
            alt={courseTitle}
            style={{ width: "100%", aspectRatio: "16 / 9", objectFit: "cover" }}
          />
          <div style={{ padding: 22 }}>
            <h2 style={{ fontSize: "1.05rem", marginBottom: 14 }}>{courseTitle}</h2>

            <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: "0.88rem", marginBottom: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--ink-secondary)" }}>Paket Dipilih</span>
                <strong>{activeTier?.label}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--ink-secondary)" }}>Harga Normal</span>
                <span style={{ fontFamily: "var(--font-mono)" }}>{formatRupiah(baseAmount)}</span>
              </div>
              {discountAmount > 0 && (
                <div style={{ display: "flex", justifyContent: "space-between", color: "var(--brand-emerald)" }}>
                  <span>Diskon Voucher ({appliedVoucher?.code})</span>
                  <span style={{ fontFamily: "var(--font-mono)" }}>− {formatRupiah(discountAmount)}</span>
                </div>
              )}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  paddingTop: 12,
                  borderTop: "1px solid var(--border-subtle)",
                  fontSize: "1.05rem",
                  fontWeight: 700,
                }}
              >
                <span>Total Bayar</span>
                <span style={{ fontFamily: "var(--font-mono)", color: "var(--brand-navy)" }}>
                  {formatRupiah(finalAmount)}
                </span>
              </div>
            </div>

            {error && <div className="alert-error" role="alert">{error}</div>}

            <button
              type="submit"
              id="btn-confirm-checkout"
              className={`btn btn-lg ${finalAmount === 0 || paymentMethod === "DEMO_INSTANT" ? "btn-emerald" : "btn-primary"}`}
              style={{ width: "100%" }}
              disabled={loading}
            >
              <span>
                {loading
                  ? "Memproses..."
                  : finalAmount === 0
                    ? "Klaim Voucher & Buka Kelas"
                    : paymentMethod === "DEMO_INSTANT"
                      ? "Bayar Instan & Buka Kelas"
                      : "Buat Invoice Transfer Manual"}
              </span>
              <ArrowRight size={17} />
            </button>

            <div
              style={{
                marginTop: 14,
                fontSize: "0.78rem",
                color: "var(--ink-muted)",
                display: "flex",
                flexDirection: "column",
                gap: 6,
              }}
            >
              <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <ShieldCheck size={14} color="var(--brand-emerald)" /> Akses LMS aktif 12 bulan penuh
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <CheckCircle2 size={14} color="var(--brand-emerald)" /> Video + Slide PPT + Mini-Quiz + E-Sertifikat
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Building2 size={14} color="var(--brand-navy)" /> PT Salasa Inovasi Investama (Absolfin)
              </span>
            </div>
          </div>
        </div>
      </aside>
    </form>
  );
}
