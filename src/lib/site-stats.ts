// Pure helpers (no DB) so they can be unit tested.

export type ProgramRate = { code: string; name: string; rate: number };

export type SiteStats = {
  legalName: string;
  passRate: number; // percent, e.g. 98.4
  passRateNote: string; // e.g. "+2,1% di atas rata-rata industri"
  passRateLabel: string; // e.g. "lulus pada percobaan pertama"
  programRates: ProgramRate[];
  alumniBaseline: number; // alumni before the LMS launched
  alumniSince: string; // ISO date: LMS certificates issued from this date are added to the baseline
  yearsExperience: string; // free text, e.g. "10+"
  partnerCount: string; // free text, e.g. "25+"
};

export const DEFAULT_SITE_STATS: SiteStats = {
  legalName: "PT Salasa Inovasi Investama",
  passRate: 98.4,
  passRateNote: "+2,1% di atas rata-rata industri",
  passRateLabel: "Peserta lulus uji kompetensi pada percobaan pertama",
  programRates: [
    { code: "WMI", name: "WMI", rate: 97.8 },
    { code: "WPPE", name: "WPPE", rate: 98.5 },
    { code: "WAPERD", name: "WAPERD", rate: 99.5 },
  ],
  alumniBaseline: 15200,
  alumniSince: "2026-01-01",
  yearsExperience: "10+",
  partnerCount: "25+",
};

function text(v: unknown, fallback: string, max: number): string {
  const s = typeof v === "string" ? v.trim() : "";
  return s ? s.slice(0, max) : fallback;
}

function percent(v: unknown, fallback: number): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n) || n < 0 || n > 100) return fallback;
  return Math.round(n * 10) / 10;
}

/** Sanitises anything coming from the database or an admin form into a valid SiteStats. */
export function sanitizeSiteStats(input: unknown): SiteStats {
  const d = DEFAULT_SITE_STATS;
  const o = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const rates = Array.isArray(o.programRates)
    ? (o.programRates as unknown[])
        .map((r) => {
          const x = (r && typeof r === "object" ? r : {}) as Record<string, unknown>;
          const code = text(x.code, "", 12);
          if (!code) return null;
          return { code, name: text(x.name, code, 40), rate: percent(x.rate, 0) };
        })
        .filter((r): r is ProgramRate => r !== null)
        .slice(0, 8)
    : d.programRates;
  const baseline = Number(o.alumniBaseline);
  const since = typeof o.alumniSince === "string" && !Number.isNaN(Date.parse(o.alumniSince)) ? o.alumniSince.slice(0, 10) : d.alumniSince;
  return {
    legalName: text(o.legalName, d.legalName, 120),
    passRate: percent(o.passRate, d.passRate),
    passRateNote: text(o.passRateNote, d.passRateNote, 120),
    passRateLabel: text(o.passRateLabel, d.passRateLabel, 160),
    programRates: rates.length > 0 ? rates : d.programRates,
    alumniBaseline: Number.isInteger(baseline) && baseline >= 0 && baseline <= 10_000_000 ? baseline : d.alumniBaseline,
    alumniSince: since,
    yearsExperience: text(o.yearsExperience, d.yearsExperience, 12),
    partnerCount: text(o.partnerCount, d.partnerCount, 12),
  };
}

/** Alumni = baseline + certificates issued by this LMS since the reference date. */
export function computeAlumni(baseline: number, certificatesSince: number): number {
  return baseline + Math.max(0, certificatesSince);
}

export function formatIdNumber(n: number): string {
  return n.toLocaleString("id-ID");
}

export function formatPercent(n: number): string {
  return `${n.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
}
