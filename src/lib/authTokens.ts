import { supabase } from "@/integrations/supabase/client";
import type { Session } from "@supabase/supabase-js";

/**
 * Resolves a usable JWT for Edge Functions. Prefer the in-memory session from
 * AuthProvider; fall back to getSession / refresh when the client is slightly
 * behind auth state (avoids 401 on functions.invoke).
 */
export async function resolveAccessToken(sessionHint?: Session | null): Promise<string | null> {
  if (sessionHint?.access_token) return sessionHint.access_token;

  const { data: { session } } = await supabase.auth.getSession();
  if (session?.access_token) return session.access_token;

  const { data, error } = await supabase.auth.refreshSession();
  if (error || !data.session?.access_token) return null;
  return data.session.access_token;
}
