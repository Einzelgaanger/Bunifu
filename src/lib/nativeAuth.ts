import { Capacitor } from '@capacitor/core';
import { supabase } from '@/integrations/supabase/client';
import { getAuthCallbackUrl } from '@/lib/appOrigin';

/**
 * Google OAuth that works on web and in Capacitor native shells.
 * On native, opens the provider in an in-app browser and handles the deep-link callback.
 */
export async function signInWithGoogle(): Promise<{ error: Error | null }> {
  const redirectTo = getAuthCallbackUrl();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: Capacitor.isNativePlatform(),
      queryParams: { prompt: 'select_account' },
      scopes: 'openid email profile',
    },
  });

  if (error) return { error };

  if (Capacitor.isNativePlatform() && data?.url) {
    try {
      const { Browser } = await import('@capacitor/browser');
      await Browser.open({ url: data.url, presentationStyle: 'popover' });
    } catch (err) {
      return { error: err instanceof Error ? err : new Error('Failed to open auth browser') };
    }
  }

  return { error: null };
}
