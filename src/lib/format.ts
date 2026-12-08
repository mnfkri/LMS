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
