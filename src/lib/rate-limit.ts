import { prisma } from "./prisma";

export type RateLimitResult = { allowed: boolean; retryAfterSec: number };

/** Best client IP. Prefer headers set by the platform edge (not spoofable) over raw X-Forwarded-For. */
export function getClientIp(req: Request): string {
  return (
    req.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

// ---- In-memory fallback (per instance). Only used if the database is unreachable. ----
type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

function checkMemory(key: string, maxRequests: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (existing.count >= maxRequests) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)) };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

/**
 * Fixed-window rate limiter shared by all server instances via Postgres.
 * One atomic upsert per check: starts a new window when the old one expired, otherwise increments.
 */
export async function checkRateLimit(
  key: string,
  maxRequests = 10,
  windowMs = 15 * 60 * 1000
): Promise<RateLimitResult> {
  const now = new Date();
  const resetAt = new Date(now.getTime() + windowMs);
  try {
    const rows = await prisma.$queryRaw<Array<{ count: number; resetAt: Date }>>`
      INSERT INTO "RateLimit" ("key", "count", "resetAt")
      VALUES (${key}, 1, ${resetAt})
      ON CONFLICT ("key") DO UPDATE SET
        "count"   = CASE WHEN "RateLimit"."resetAt" <= ${now} THEN 1 ELSE "RateLimit"."count" + 1 END,
        "resetAt" = CASE WHEN "RateLimit"."resetAt" <= ${now} THEN ${resetAt} ELSE "RateLimit"."resetAt" END
      RETURNING "count", "resetAt"`;

    // Opportunistic cleanup of long-expired windows (~1% of calls) so the table stays small.
    if (Math.random() < 0.01) {
      void prisma.rateLimit
        .deleteMany({ where: { resetAt: { lt: new Date(now.getTime() - 60 * 60 * 1000) } } })
        .catch(() => {});
    }

    const row = rows[0];
    if (!row) return checkMemory(key, maxRequests, windowMs);
    if (row.count > maxRequests) {
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((new Date(row.resetAt).getTime() - now.getTime()) / 1000)),
      };
    }
    return { allowed: true, retryAfterSec: 0 };
  } catch (err) {
    console.warn("Rate limit DB error, using in-memory fallback:", err);
    return checkMemory(key, maxRequests, windowMs);
  }
}
