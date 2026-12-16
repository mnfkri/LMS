"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ticket, PlusCircle } from "lucide-react";

export type VoucherItem = {
  id: string;
  code: string;
  description: string;
  discountPercent: number;
  maxUses: number;
  usedCount: number;
  active: boolean;
};

export function VoucherManager({ initialVouchers }: { initialVouchers: VoucherItem[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountPercent, setDiscountPercent] = useState(100);
  const [maxUses, setMaxUses] = useState(50);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const res = await fetch("/api/vouchers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          description,
          discountPercent: Number(discountPercent),
          maxUses: Number(maxUses),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal membuat voucher.");
      } else {
        setSuccess(`Kode voucher ${data.voucher.code} berhasil dibuat.`);
        setCode("");
        setDescription("");
        router.refresh();
      }
    } catch {
      setError("Koneksi terganggu.");
    } finally {
      setLoading(false);
    }
  }

  async function handleToggleActive(voucherId: string, nextActive: boolean) {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/vouchers/${voucherId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: nextActive }),
      });
      if (res.ok) router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="surface-card" style={{ marginBottom: 28 }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          marginBottom: 16,
        }}
      >
        <div>
          <h2 style={{ fontSize: "1.1rem", fontWeight: 600, display: "flex", alignItems: "center", gap: 8 }}>
            <Ticket size={16} strokeWidth={1.5} color="var(--ink-muted)" />
            <span>Kode voucher korporat &amp; kampus ({initialVouchers.length})</span>
          </h2>
          <p style={{ fontSize: "0.85rem", color: "var(--ink-secondary)" }}>
            Bagikan kode voucher ke peserta KSPM/Kampus atau HRD Perusahaan untuk diskon atau akses 100% gratis
          </p>
        </div>
        <button
          type="button"
          id="btn-toggle-create-voucher"
          className="btn btn-secondary btn-sm"
          onClick={() => setOpen((v) => !v)}
        >
          <PlusCircle size={15} strokeWidth={1.5} />
          <span>{open ? "Tutup form" : "Buat voucher baru"}</span>
        </button>
      </div>

      {open && (
        <form
          onSubmit={handleCreate}
          style={{
            padding: 18,
            marginBottom: 18,
            borderRadius: "var(--radius-md)",
            background: "var(--bg-canvas)",
            border: "1px solid var(--border-subtle)",
          }}
        >
          {error && <div className="alert-error" role="alert">{error}</div>}
          {success && <div className="alert-success">{success}</div>}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="v-code" className="form-label">Kode voucher</label>
              <input
                id="v-code"
                className="input"
                required
                placeholder="Mis. KSPM-UGM-100"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="v-disc" className="form-label">Diskon (%)</label>
              <input
                id="v-disc"
                type="number"
                min={1}
                max={100}
                className="input"
                value={discountPercent}
                onChange={(e) => setDiscountPercent(Number(e.target.value))}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="v-max" className="form-label">Kuota kursi</label>
              <input
                id="v-max"
                type="number"
                min={1}
                className="input"
                value={maxUses}
                onChange={(e) => setMaxUses(Number(e.target.value))}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="v-desc" className="form-label">Keterangan</label>
              <input
                id="v-desc"
                className="input"
                required
                placeholder="Mis. In-House Bank BRI Batch 2"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>
          <button
            type="submit"
            id="btn-submit-voucher"
            className="btn btn-primary btn-sm"
            style={{ marginTop: 12 }}
            disabled={loading}
          >
            {loading ? "Menyimpan..." : "Simpan kode voucher"}
          </button>
        </form>
      )}

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Kode</th>
              <th>Keterangan</th>
              <th>Diskon</th>
              <th>Terpakai / kuota</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {initialVouchers.map((v) => (
              <tr key={v.id}>
                <td style={{ fontFamily: "var(--font-mono)", fontWeight: 500, color: "var(--brand-navy)" }}>
                  {v.code}
                </td>
                <td>{v.description}</td>
                <td style={{ fontFamily: "var(--font-mono)", fontWeight: 500, color: "var(--brand-emerald)" }}>
                  {v.discountPercent}%
                </td>
                <td style={{ fontFamily: "var(--font-mono)" }}>
                  {v.usedCount} / {v.maxUses}
                </td>
                <td>
                  <span className={`badge ${v.active && v.usedCount < v.maxUses ? "badge-emerald" : "badge-neutral"}`}>
                    {v.active && v.usedCount < v.maxUses ? "Aktif" : "Nonaktif / habis"}
                  </span>
                </td>
                <td>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={loading}
                    onClick={() => handleToggleActive(v.id, !v.active)}
                  >
                    {v.active ? "Nonaktifkan" : "Aktifkan"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
