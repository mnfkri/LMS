"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, XCircle } from "lucide-react";

export function AdminOrderConfirmButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState<"confirm" | "cancel" | null>(null);

  async function handleConfirm() {
    setLoading("confirm");
    try {
      const res = await fetch(`/api/orders/${orderId}/confirm`, {
        method: "PATCH",
      });
      if (res.ok) router.refresh();
    } finally {
      setLoading(null);
    }
  }

  async function handleCancel() {
    setLoading("cancel");
    try {
      const res = await fetch(`/api/orders/${orderId}/cancel`, {
        method: "PATCH",
      });
      if (res.ok) router.refresh();
    } finally {
      setLoading(null);
    }
  }

  return (
    <div style={{ display: "inline-flex", gap: 6, flexWrap: "wrap" }}>
      <button
        type="button"
        id={`btn-confirm-order-${orderId}`}
        className="btn btn-primary btn-sm"
        disabled={loading !== null}
        onClick={handleConfirm}
      >
        <CheckCircle2 size={14} strokeWidth={1.5} />
        <span>{loading === "confirm" ? "Memproses..." : "Konfirmasi lunas"}</span>
      </button>
      <button
        type="button"
        id={`btn-cancel-order-${orderId}`}
        className="btn btn-secondary btn-sm"
        disabled={loading !== null}
        onClick={handleCancel}
      >
        <XCircle size={14} strokeWidth={1.5} />
        <span>{loading === "cancel" ? "..." : "Tolak"}</span>
      </button>
    </div>
  );
}
