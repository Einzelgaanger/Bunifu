import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

export function createServiceClient(): SupabaseClient {
  const url = Deno.env.get("SUPABASE_URL")!;
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function authenticateRequest(
  req: Request
): Promise<{ user: { id: string; email?: string }; supabase: SupabaseClient } | Response> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return new Response(JSON.stringify({ error: "Missing authorization" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const jwt = authHeader.slice("Bearer ".length).trim();
  if (!jwt) {
    return new Response(JSON.stringify({ error: "Missing authorization" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey =
    Deno.env.get("SUPABASE_ANON_KEY") ??
    Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ??
    "";

  // SEC-009: never fall back to service_role for user-scoped clients
  if (!anonKey) {
    return new Response(JSON.stringify({ error: "Server misconfigured" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  const supabase = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Pass JWT explicitly — more reliable than relying only on global headers.
  const { data: { user }, error } = await supabase.auth.getUser(jwt);
  if (error || !user) {
    return new Response(JSON.stringify({ error: "Unauthorized", detail: error?.message }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  return { user, supabase };
}

export async function spendCredits(
  serviceClient: SupabaseClient,
  userId: string,
  actionKey: string,
  referenceId?: string,
  metadata?: Record<string, unknown>
) {
  const { data, error } = await serviceClient.rpc("spend_wallet_credits", {
    p_user_id: userId,
    p_action_key: actionKey,
    p_reference_id: referenceId ?? null,
    p_metadata: metadata ?? {},
  });

  if (error) throw error;
  return data as {
    success: boolean;
    error?: string;
    required?: number;
    balance?: number;
    cost?: number;
    transaction_id?: string;
  };
}
