const DEFAULT_SUPER_ADMINS = ["marketingabsolfin@gmail.com", "absolfin88@gmail.com"];

/** Emails that are promoted to ADMIN on Google sign-in. Override with SUPER_ADMIN_EMAILS="a@x.com,b@y.com". */
export function getSuperAdminEmails(): string[] {
  const raw = process.env.SUPER_ADMIN_EMAILS;
  if (!raw) return DEFAULT_SUPER_ADMINS;
  return raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isSuperAdminEmail(email: string): boolean {
  return getSuperAdminEmails().includes(email.trim().toLowerCase());
}
