/**
 * Demo walkthroughs are for local/staging only unless explicitly enabled.
 * Never grant admin via client-only demo session.
 */
export function isDemoModeAllowed(): boolean {
  if (import.meta.env.VITE_ENABLE_DEMO === "true") return true;
  if (import.meta.env.VITE_APP_ENV === "production") return false;
  return Boolean(import.meta.env.DEV);
}

/** Admin demo role is never available via local synthetic session. */
export function isDemoAdminAllowed(): boolean {
  return isDemoModeAllowed() && import.meta.env.VITE_ENABLE_DEMO_ADMIN === "true";
}
