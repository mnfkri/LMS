"use client";

import { useState } from "react";
import { X, Eye } from "lucide-react";
import { useDialog } from "@/lib/a11y";

export function ProofPreviewModal({
  proofUrl,
  invoiceNo,
}: {
  proofUrl: string;
  invoiceNo: string;
}) {
  const [open, setOpen] = useState(false);
  const dialogRef = useDialog(open, () => setOpen(false));

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        style={{
          background: "none",
          border: "none",
          padding: 0,
          marginTop: 4,
          display: "inline-flex",
          alignItems: "center",
          gap: 4,
          fontSize: "0.76rem",
          color: "var(--brand-navy)",
          textDecoration: "underline",
          cursor: "pointer",
        }}
      >
        <Eye size={13} strokeWidth={1.5} />
        <span>Lihat bukti transfer</span>
      </button>

      {open && (
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={`Bukti transfer ${invoiceNo}`}
          onClick={() => setOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 100,
            background: "rgba(20, 27, 36, 0.65)",
            display: "grid",
            placeItems: "center",
            padding: 24,
          }}
        >
          <div
            className="surface-card"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: 600,
              width: "100%",
              padding: 20,
              boxShadow: "var(--shadow-lg)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 12,
              }}
            >
              <strong style={{ fontSize: "0.95rem", fontWeight: 600 }}>
                Bukti transfer · {invoiceNo}
              </strong>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setOpen(false)}
                aria-label="Tutup"
              >
                <X size={16} strokeWidth={1.5} />
              </button>
            </div>

            <div
              style={{
                background: "var(--bg-canvas)",
                border: "1px solid var(--border-subtle)",
                borderRadius: "var(--radius-sm)",
                overflow: "hidden",
                maxHeight: "70vh",
                display: "grid",
                placeItems: "center",
              }}
            >
              <img
                src={proofUrl}
                alt={`Bukti transfer ${invoiceNo}`}
                style={{
                  maxWidth: "100%",
                  maxHeight: "68vh",
                  objectFit: "contain",
                }}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
