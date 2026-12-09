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
};

export function parsePricingTiers(json?: string | null, fallbackPrice = 0): PricingTier[] {
  if (json) {
    try {
      const parsed = JSON.parse(json);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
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
