import type { PricingTier } from "./format";

export type PromoType = "MAHASISWA" | "DOSEN";

type VerifiableUser = {
  verifiedType?: string | null;
  verifiedUntil?: Date | string | null;
};

/** Which verification a price tier needs, or null when it is open to everyone. */
export function tierRequirement(tier: Pick<PricingTier, "key" | "requires">): PromoType | null {
  if (tier.requires === "MAHASISWA" || tier.requires === "DOSEN") return tier.requires;
  const key = tier.key.trim().toLowerCase();
  if (key === "mahasiswa") return "MAHASISWA";
  if (key === "dosen") return "DOSEN";
  return null;
}

/** The account's promo verification, only while it has not expired. */
export function activeVerification(user: VerifiableUser | null | undefined, now = new Date()): PromoType | null {
  if (!user) return null;
  const type = user.verifiedType;
  if (type !== "MAHASISWA" && type !== "DOSEN") return null;
  if (!user.verifiedUntil) return null; // no expiry recorded = not a valid approval
  return new Date(user.verifiedUntil).getTime() > now.getTime() ? type : null;
}

/** Tiers this visitor may see and buy: public tiers + the promo tier matching their verification. */
export function eligibleTiers<T extends Pick<PricingTier, "key" | "requires">>(
  tiers: T[],
  user: VerifiableUser | null | undefined,
  now = new Date()
): T[] {
  const verified = activeVerification(user, now);
  return tiers.filter((t) => {
    const need = tierRequirement(t);
    return need === null || need === verified;
  });
}

/** Renewal opens 30 days before an active verification expires. */
export function canRenewVerification(verifiedUntil: Date | null | undefined, now = new Date()): boolean {
  return Boolean(verifiedUntil && verifiedUntil.getTime() <= now.getTime() + 30 * 86400000);
}
