export const MAX_REJECTIONS = 3;
export const VERIFICATION_MONTHS = 12;
export const FILE_RETENTION_DAYS = 30;
// Vercel rejects request bodies over 4.5 MB, so ALL files of one submission share a 4 MB budget.
export const MAX_TOTAL_BYTES = 4 * 1024 * 1024;

export type DocKind = "TRANSKRIP_KTM" | "KRS" | "SURAT_MENGAJAR";

export const DOC_LABELS: Record<DocKind, string> = {
  TRANSKRIP_KTM: "Transkrip nilai atau KTM aktif",
  KRS: "KRS semester berjalan",
  SURAT_MENGAJAR: "Surat keterangan mengajar",
};

export const REQUIRED_DOCS = {
  MAHASISWA: ["TRANSKRIP_KTM", "KRS"],
  DOSEN: ["SURAT_MENGAJAR"],
} as const satisfies Record<"MAHASISWA" | "DOSEN", readonly DocKind[]>;

/** Detects the real file type from its first bytes (the browser-supplied type is not trusted). */
export function sniffFileType(buf: Uint8Array): { mime: string; ext: string } | null {
  const b = buf;
  if (b.length > 4 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) {
    return { mime: "application/pdf", ext: "pdf" };
  }
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) {
    return { mime: "image/png", ext: "png" };
  }
  return null;
}

export function addMonths(date: Date, months: number): Date {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 86400000);
}
