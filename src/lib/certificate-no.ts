import crypto from "crypto";

// Unambiguous alphabet (no 0/O/1/I) so numbers can be read out loud / typed from a printout.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Non-sequential certificate number, e.g. ABS-2026-K7M4QX2P. Not enumerable, unlike count()-based numbers. */
export function generateCertificateNo(): string {
  const bytes = crypto.randomBytes(8);
  let suffix = "";
  for (let i = 0; i < 8; i++) suffix += ALPHABET[bytes[i] % ALPHABET.length];
  return `ABS-${new Date().getFullYear()}-${suffix}`;
}
