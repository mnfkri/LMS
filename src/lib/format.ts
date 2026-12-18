export const AUDIENCE_LABELS: Record<string, string> = {
  UMUM: "Umum",
  MAHASISWA: "Mahasiswa",
  KORPORAT: "Korporat",
};

export const LEVEL_LABELS: Record<string, string> = {
  PEMULA: "Pemula",
  MENENGAH: "Menengah",
  LANJUTAN: "Lanjutan",
};

export const ROLE_LABELS: Record<string, string> = {
  STUDENT: "Peserta",
  INSTRUCTOR: "Instruktur",
  ADMIN: "Admin",
};

export type PricingTier = {
  key: string;
  label: string;
  price: number;
  note: string;
  /** Optional explicit requirement; otherwise derived from the key ("mahasiswa" / "dosen"). */
  requires?: "MAHASISWA" | "DOSEN";
};

export function parsePricingTiers(json?: string | null, fallbackPrice = 0): PricingTier[] {
  if (json) {
    try {
      const parsed = JSON.parse(json);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Sanitize: never trust shape/price from stored JSON (negative or non-numeric prices break checkout).
        const clean: PricingTier[] = parsed
          .filter((t) => t && typeof t === "object")
          .map((t) => ({
            key: String(t.key ?? "").trim(),
            label: String(t.label ?? "").trim() || "Reguler",
            price: Number.isFinite(Number(t.price)) ? Math.max(0, Math.round(Number(t.price))) : NaN,
            note: String(t.note ?? ""),
            ...(t.requires === "MAHASISWA" || t.requires === "DOSEN" ? { requires: t.requires as "MAHASISWA" | "DOSEN" } : {}),
          }))
          .filter((t) => t.key && Number.isFinite(t.price));
        if (clean.length > 0) return clean;
      }
    } catch {
      // ignore invalid json
    }
  }
  return [
    {
      key: "reguler",
      label: "Reguler / Umum",
      price: fallbackPrice,
      note: "Akses penuh seluruh video, slide PPT, kuis modul, ujian akhir & e-sertifikat.",
    },
  ];
}

export function formatRupiah(amount: number) {
  if (!amount || amount <= 0) return "Gratis";
  return `Rp ${new Intl.NumberFormat("id-ID").format(amount)}`;
}

export function formatDateID(date: Date | string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(date));
}

export function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}
