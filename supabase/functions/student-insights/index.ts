import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { handleOptions, jsonResponse } from "../_shared/cors.ts";
import { authenticateRequest, createServiceClient, spendCredits } from "../_shared/auth.ts";
import { checkRateLimit } from "../_shared/rateLimit.ts";

serve(async (req) => {
  const options = handleOptions(req);
  if (options) return options;

  try {
    const auth = await authenticateRequest(req);
    if (auth instanceof Response) return auth;

    const rate = checkRateLimit(`insights:${auth.user.id}`, 10, 60 * 60 * 1000);
    if (!rate.allowed) return jsonResponse({ error: "Rate limit exceeded. Try again later." }, 429);

    const service = createServiceClient();
    const spend = await spendCredits(service, auth.user.id, "ai_insights");
    if (!spend.success) {
      return jsonResponse({ ...spend, error: "insufficient_credits" }, 402);
    }

    const { data: profile } = await service
      .from("profiles")
      .select("full_name, email, skills, soft_skills, career_interests, industry_preferences, languages, availability, about_me, course_id, university_id, year, semester, graduation_year, work_experience, certifications, portfolio_url, linkedin_url, github_url, points, rank")
      .eq("user_id", auth.user.id)
      .single();

    let courseName = "Unknown";
    let universityName = "Unknown";
    if (profile?.course_id) {
      const { data: course } = await service.from("courses").select("name").eq("id", profile.course_id).single();
      if (course) courseName = course.name;
    }
    if (profile?.university_id) {
      const { data: uni } = await service.from("universities").select("name").eq("id", profile.university_id).single();
      if (uni) universityName = uni.name;
    }

    const { data: achievements } = await service
      .from("achievements")
      .select("title, description, created_at")
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: false })
      .limit(10);

    const { data: events } = await service
      .from("events")
      .select("title, event_date, description")
      .gte("event_date", new Date().toISOString())
      .order("event_date", { ascending: true })
      .limit(5);

    const { data: assignments } = await service
      .from("assignments")
      .select("title, deadline, description")
      .gte("deadline", new Date().toISOString())
      .order("deadline", { ascending: true })
      .limit(5);

    const profileContext = profile ? `
Student: ${profile.full_name}
University: ${universityName}
Course: ${courseName}
Year: ${profile.year || "Not set"}, Semester: ${profile.semester || "Not set"}
Skills: ${(profile.skills || []).join(", ") || "None listed"}
Career Interests: ${profile.career_interests || "Not set"}
Points: ${profile.points}, Rank: ${profile.rank}
` : "No profile data available.";

    const sifaContext = achievements?.length
      ? `Recent Sifa posts:\n${achievements.map((a) => `- "${a.title}"`).join("\n")}`
      : "No Sifa posts yet.";

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) return jsonResponse({ error: "AI not configured" }, 500);

    const today = new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are Bunifu Insights for East African university students. Today is ${today}. Return JSON with greeting, career_readiness_score, career_readiness_label, top_insights[], trending_in_field[], skill_gaps[], weekly_challenge, profile_tips[], motivational_quote.`,
          },
          {
            role: "user",
            content: `${profileContext}\n${sifaContext}\nEvents: ${JSON.stringify(events)}\nAssignments: ${JSON.stringify(assignments)}`,
          },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!aiResponse.ok) {
      if (aiResponse.status === 429) return jsonResponse({ error: "Rate limited" }, 429);
      if (aiResponse.status === 402) return jsonResponse({ error: "AI credits exhausted" }, 402);
      return jsonResponse({ error: "Failed to generate insights" }, 500);
    }

    const aiData = await aiResponse.json();
    const content = aiData.choices?.[0]?.message?.content;
    let insights;
    try {
      insights = JSON.parse(content);
    } catch {
      insights = { error: "Failed to parse AI response" };
    }

    return jsonResponse({ ...insights, credits_spent: spend.cost, balance: spend.balance });
  } catch (e) {
    console.error("student-insights error:", e);
    return jsonResponse({ error: e instanceof Error ? e.message : "Unknown error" }, 500);
  }
});
