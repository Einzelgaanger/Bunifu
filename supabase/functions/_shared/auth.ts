import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

export function createServiceClient(): SupabaseClient {
  const url = Deno.env.get("SUPABASE_URL")!;
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  return createClient(url, key);
}

export async function authenticateRequest(
  req: Request
): Promise<{ user: { id: string; email?: string }; supabase: SupabaseClient } | Response> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return new Response(JSON.stringify({ error: "Missing authorization" }), { status: 401 });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const supabase = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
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
