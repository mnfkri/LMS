/**
 * Demo mode (instant fake payment) is OPT-IN and never active in production.
 * Enable locally with NEXT_PUBLIC_DEMO_MODE=true. Anything else (unset, "false", typos) = disabled.
 * Safe to import from client components: both variables are inlined at build time.
 */
export function isDemoModeEnabled(): boolean {
  return process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_DEMO_MODE === "true";
}
