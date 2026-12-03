import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { handleOptions, jsonResponse } from "../_shared/cors.ts";
import { authenticateRequest, createServiceClient, spendCredits } from "../_shared/auth.ts";
import { checkRateLimit } from "../_shared/rateLimit.ts";

const ALLOWED_ACTIONS = new Set([
  "post_wall",
  "post_job",
  "post_event",
  "post_employer_ad",
  "ai_insights",
  "ai_talent_search",
  "ai_collab_match",
]);

serve(async (req) => {
  const options = handleOptions(req);
  if (options) return options;

  try {
    const auth = await authenticateRequest(req);
    if (auth instanceof Response) return auth;

    const rate = checkRateLimit(`spend:${auth.user.id}`, 60, 60 * 1000);
    if (!rate.allowed) return jsonResponse({ error: "Rate limit exceeded" }, 429);

    const { action_key, reference_id, metadata } = await req.json();
    if (!action_key || !ALLOWED_ACTIONS.has(action_key)) {
      return jsonResponse({ error: "Invalid action_key" }, 400);
    }

    const service = createServiceClient();
    const result = await spendCredits(service, auth.user.id, action_key, reference_id, metadata);

    if (!result.success) {
      return jsonResponse(result, 402);
    }

    return jsonResponse(result);
  } catch (err) {
    console.error("spend-credits error:", err);
    return jsonResponse({ error: "Internal server error" }, 500);
  }
});
