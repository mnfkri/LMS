/**
 * Returns true unless NEXT_PUBLIC_DEMO_MODE is explicitly set to "false".
 * Set NEXT_PUBLIC_DEMO_MODE=false in production to disable quick demo logins and instant demo checkout.
 */
export function isDemoModeEnabled(): boolean {
  return process.env.NEXT_PUBLIC_DEMO_MODE !== "false";
}
