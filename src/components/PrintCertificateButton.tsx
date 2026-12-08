"use client";

import { Printer } from "lucide-react";

export function PrintCertificateButton() {
  return (
    <button
      type="button"
      id="btn-print-certificate"
      className="btn btn-primary"
      onClick={() => window.print()}
    >
      <Printer size={16} />
      <span>Cetak / Simpan PDF</span>
    </button>
  );
}
