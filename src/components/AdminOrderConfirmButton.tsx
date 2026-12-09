"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";

export function AdminOrderConfirmButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleConfirm() {
    setLoading(true);
    try {
      const res = await fetch(`/api/orders/${orderId}/confirm`, {
        method: "PATCH",
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      id={`btn-confirm-order-${orderId}`}
      className="btn btn-emerald btn-sm"
      disabled={loading}
      onClick={handleConfirm}
    >
      <CheckCircle2 size={14} />
      <span>{loading ? "Memproses..." : "Konfirmasi Lunas"}</span>
    </button>
  );
}
