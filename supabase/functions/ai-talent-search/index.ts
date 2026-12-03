import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { handleOptions, jsonResponse } from "../_shared/cors.ts";
import { authenticateRequest, createServiceClient, spendCredits } from "../_shared/auth.ts";
import { checkRateLimit } from "../_shared/rateLimit.ts";
import { sanitizeText } from "../_shared/validate.ts";

serve(async (req) => {
  const options = handleOptions(req);
  if (options) return options;

  try {
    const auth = await authenticateRequest(req);
    if (auth instanceof Response) return auth;

    const rate = checkRateLimit(`talent:${auth.user.id}`, 10, 60 * 60 * 1000);
    if (!rate.allowed) return jsonResponse({ error: "Rate limit exceeded" }, 429);

    const body = await req.json();
    const query = sanitizeText(body.query, 500);
    if (!query) return jsonResponse({ error: "Query is required" }, 400);

    const service = createServiceClient();

    const { data: profile } = await service
      .from("profiles")
      .select("role")
      .eq("user_id", auth.user.id)
      .single();

    if (!profile || !["employer", "admin", "super_admin"].includes(profile.role ?? "")) {
      return jsonResponse({ error: "Employer account required" }, 403);
    }

    const spend = await spendCredits(service, auth.user.id, "ai_talent_search");
    if (!spend.success) {
      return jsonResponse({ ...spend, error: "insufficient_credits" }, 402);
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const { data: profiles, error: profilesError } = await service
      .from("profiles")
      .select(`
        user_id, full_name, email, bio, skills, soft_skills, languages,
        career_interests, industry_preferences, availability,
        profile_picture_url, portfolio_url, linkedin_url, github_url,
        graduation_year, work_experience, certifications,
        university_id, course_id, year, semester,
        universities!fk_profiles_university(name),
        courses!fk_profiles_course(name)
      `)
      .in("role", ["student", "lecturer"])
      .not("full_name", "is", null)
      .limit(200);

    if (profilesError) throw profilesError;

    const { data: achievements } = await service
      .from("achievements")
      .select("user_id, title, description, created_at")
      .order("created_at", { ascending: false })
      .limit(500);

    const achievementsByUser: Record<string, string[]> = {};
    (achievements || []).forEach((a: { user_id: string; title: string; description?: string }) => {
      if (!achievementsByUser[a.user_id]) achievementsByUser[a.user_id] = [];
      if (achievementsByUser[a.user_id].length < 3) {
        achievementsByUser[a.user_id].push(`${a.title}${a.description ? ": " + a.description.slice(0, 80) : ""}`);
      }
    });

    const candidateSummaries = (profiles || []).map((p: Record<string, unknown>, i: number) => {
      const uni = p.universities as { name?: string } | null;
      const course = p.courses as { name?: string } | null;
      const skills = (p.skills as string[]) || [];
      const sifa = achievementsByUser[p.user_id as string] || [];
      return `[${i}] ${p.full_name} | ${uni?.name || "N/A"} | ${course?.name || "N/A"} | Skills: ${skills.join(", ") || "None"} | Sifa: ${sifa.join("; ") || "None"}`;
    }).join("\n");

    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `Talent matching AI for Bunifu. Return JSON with "matches" array (index, score, reason). Max 10 matches.`,
          },
          { role: "user", content: `Search: "${query}"\n\nCandidates:\n${candidateSummaries}` },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!aiResponse.ok) {
      if (aiResponse.status === 429) return jsonResponse({ error: "Rate limited" }, 429);
      if (aiResponse.status === 402) return jsonResponse({ error: "AI credits exhausted" }, 402);
      throw new Error(`AI error: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    let matchResults: Array<{ index: number; score: number; reason: string }> = [];
    const content = aiData.choices?.[0]?.message?.content;
    if (content) {
      try { matchResults = JSON.parse(content).matches || []; } catch { /* ignore */ }
    }

    const matches = matchResults
      .filter((m) => m.index >= 0 && m.index < (profiles || []).length)
      .sort((a, b) => b.score - a.score)
      .map((m) => {
        const p = (profiles as Record<string, unknown>[])[m.index];
        const uni = p.universities as { name?: string } | null;
        const course = p.courses as { name?: string } | null;
        return {
          user_id: p.user_id,
          full_name: p.full_name,
          email: p.email,
          profile_picture_url: p.profile_picture_url,
          skills: p.skills || [],
          bio: p.bio,
          university_name: uni?.name,
          course_name: course?.name,
          match_score: m.score,
          match_reason: m.reason,
        };
      });

    return jsonResponse({ matches, credits_spent: spend.cost, balance: spend.balance });
  } catch (error) {
    console.error("Talent search error:", error);
    return jsonResponse({ error: error instanceof Error ? error.message : "Search failed" }, 500);
  }
});
