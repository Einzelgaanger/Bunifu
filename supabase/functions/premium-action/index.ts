import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { handleOptions, jsonResponse } from "../_shared/cors.ts";
import { authenticateRequest, createServiceClient, spendCredits } from "../_shared/auth.ts";
import { checkRateLimit } from "../_shared/rateLimit.ts";
import { pickFields, sanitizeText } from "../_shared/validate.ts";

const ALLOWED_ACTIONS = new Set(["post_wall", "post_job", "post_event", "post_employer_ad"]);

serve(async (req) => {
  const options = handleOptions(req);
  if (options) return options;

  try {
    const auth = await authenticateRequest(req);
    if (auth instanceof Response) return auth;

    const rate = checkRateLimit(`premium:${auth.user.id}`, 30, 60 * 1000);
    if (!rate.allowed) return jsonResponse({ error: "Rate limit exceeded" }, 429);

    const { action, payload } = await req.json();
    if (!action || !ALLOWED_ACTIONS.has(action)) {
      return jsonResponse({ error: "Invalid action" }, 400);
    }
    if (!payload || typeof payload !== "object") {
      return jsonResponse({ error: "Missing payload" }, 400);
    }

    const service = createServiceClient();
    const spendResult = await spendCredits(service, auth.user.id, action, undefined, { action });

    if (!spendResult.success) {
      return jsonResponse({ ...spendResult, error: spendResult.error ?? "insufficient_credits" }, 402);
    }

    let result;

    switch (action) {
      case "post_wall": {
        const title = sanitizeText(payload.title, 200);
        const description = sanitizeText(payload.description, 5000);
        if (!title) return jsonResponse({ error: "Title required" }, 400);

        const { data: achievement, error } = await service
          .from("achievements")
          .insert({ user_id: auth.user.id, title, description: description || null })
          .select()
          .single();

        if (error) throw error;

        const media = Array.isArray(payload.media) ? payload.media : [];
        if (media.length > 0) {
          const mediaRows = media.slice(0, 4).map((m: Record<string, unknown>, i: number) => ({
            achievement_id: achievement.id,
            media_url: sanitizeText(m.media_url, 2048),
            media_type: m.media_type === "video" ? "video" : "image",
            thumbnail_url: m.thumbnail_url ? sanitizeText(m.thumbnail_url, 2048) : null,
            order_index: i,
          }));
          await service.from("achievement_media").insert(mediaRows);
        }
        result = achievement;
        break;
      }

      case "post_job": {
        const job = pickFields(payload, [
          "title", "company", "description", "job_type", "location",
          "salary_range", "application_deadline", "application_url",
          "contact_email", "requirements", "benefits", "visibility", "target_countries",
        ]);
        job.title = sanitizeText(job.title, 200);
        job.description = sanitizeText(job.description, 5000);
        if (!job.title || !job.company || !job.description) {
          return jsonResponse({ error: "Missing required job fields" }, 400);
        }

        const { data, error } = await service
          .from("job_postings")
          .insert({ ...job, created_by: auth.user.id })
          .select()
          .single();
        if (error) throw error;
        result = data;
        break;
      }

      case "post_event": {
        const event = pickFields(payload, [
          "title", "description", "event_date", "location", "image_url", "visibility", "target_countries",
        ]);
        event.title = sanitizeText(event.title, 200);
        event.description = sanitizeText(event.description, 5000);
        if (!event.title || !event.description) {
          return jsonResponse({ error: "Missing required event fields" }, 400);
        }

        const { data, error } = await service
          .from("public_events")
          .insert({ ...event, created_by: auth.user.id })
          .select()
          .single();
        if (error) throw error;
        result = data;
        break;
      }

      case "post_employer_ad": {
        const { data: profile } = await service
          .from("profiles")
          .select("full_name, email, role")
          .eq("user_id", auth.user.id)
          .single();

        if (!profile || !["employer", "admin", "super_admin"].includes(profile.role ?? "")) {
          return jsonResponse({ error: "Employer account required" }, 403);
        }

        const ad = pickFields(payload, [
          "company_name", "ad_title", "ad_description", "ad_type",
          "location", "salary_range", "application_url", "contact_email", "target_skills",
        ]);
        ad.ad_title = sanitizeText(ad.ad_title, 200);
        ad.ad_description = sanitizeText(ad.ad_description, 5000);
        if (!ad.ad_title || !ad.ad_description || !ad.company_name) {
          return jsonResponse({ error: "Missing required ad fields" }, 400);
        }

        const { data, error } = await service
          .from("employer_ads")
          .insert({
            ...ad,
            employer_name: profile.full_name ?? "Employer",
            employer_email: profile.email ?? auth.user.email,
            status: "active",
            is_paid: true,
            payment_id: spendResult.transaction_id,
          })
          .select()
          .single();
        if (error) throw error;
        result = data;
        break;
      }

      default:
        return jsonResponse({ error: "Unsupported action" }, 400);
    }

    return jsonResponse({
      success: true,
      data: result,
      credits_spent: spendResult.cost,
      balance: spendResult.balance,
      transaction_id: spendResult.transaction_id,
    });
  } catch (err) {
    console.error("premium-action error:", err);
    return jsonResponse({ error: "Failed to complete premium action" }, 500);
  }
});
