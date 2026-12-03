import { Capacitor } from '@capacitor/core';

/** Deep-link scheme registered in Capacitor (iOS/Android). */
export const NATIVE_AUTH_SCHEME = 'world.bunifu.app';

/** Production web origin used for OAuth redirects on native shells. */
export const WEB_ORIGIN = 'https://bunifu.world';

/**
 * Origin used for OAuth redirect URLs.
 * Native apps use the custom scheme; web uses the current origin.
 */
export function getAppOrigin(): string {
  if (Capacitor.isNativePlatform()) {
    return `${NATIVE_AUTH_SCHEME}://`;
  }
  return window.location.origin;
}

/** Full OAuth callback URL for Supabase signInWithOAuth. */
export function getAuthCallbackUrl(): string {
  if (Capacitor.isNativePlatform()) {
    return `${NATIVE_AUTH_SCHEME}://auth/callback`;
  }
  return `${window.location.origin}/auth/callback`;
}
