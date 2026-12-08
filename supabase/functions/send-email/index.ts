import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { authenticateRequest, createServiceClient } from "../_shared/auth.ts";
import { checkRateLimit } from "../_shared/rateLimit.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-internal-email-secret",
};

const ALLOWED_TYPES = new Set([
  "email_confirmation",
  "welcome",
  "password_reset",
  "application_decision",
]);

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function authorizeCaller(req: Request): Promise<Response | { ok: true; userId?: string }> {
  const internal = Deno.env.get("INTERNAL_EMAIL_SECRET") ?? "";
  const headerSecret = req.headers.get("x-internal-email-secret") ?? "";
  if (internal && headerSecret && headerSecret === internal) {
    return Promise.resolve({ ok: true });
  }

  return authenticateRequest(req).then(async (auth) => {
    if (auth instanceof Response) return auth;

    const service = createServiceClient();
    const { data: profile } = await service
      .from("profiles")
      .select("role")
      .eq("user_id", auth.user.id)
      .maybeSingle();

    const role = (profile as { role?: string } | null)?.role;
    if (!role || !["admin", "super_admin"].includes(role)) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    return { ok: true, userId: auth.user.id };
  });
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const gate = await authorizeCaller(req);
    if (gate instanceof Response) return gate;

    const rate = checkRateLimit(`send-email:${gate.userId ?? "internal"}`, 20, 10 * 60 * 1000);
    if (!rate.allowed) {
      return new Response(JSON.stringify({ error: "Rate limit exceeded" }), {
        status: 429,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const email = String(body.email ?? "").trim().toLowerCase();
    const type = String(body.type ?? "");
    const name = escapeHtml(String(body.name ?? "").slice(0, 120));
    // Never accept arbitrary HTML from clients
    const admissionNumber = escapeHtml(String(body.admissionNumber ?? "").slice(0, 64));

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return new Response(JSON.stringify({ error: "Invalid email" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!ALLOWED_TYPES.has(type)) {
      return new Response(JSON.stringify({ error: "Unsupported email type" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Password in welcome/reset emails may only be sent by internal secret callers
    const password = body.password != null ? escapeHtml(String(body.password).slice(0, 128)) : "";
    if ((type === "welcome" || type === "password_reset") && password) {
      const internal = Deno.env.get("INTERNAL_EMAIL_SECRET") ?? "";
      const headerSecret = req.headers.get("x-internal-email-secret") ?? "";
      if (!internal || headerSecret !== internal) {
        return new Response(JSON.stringify({ error: "Password emails require internal secret" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    const siteUrl = Deno.env.get("SITE_URL") || "https://bunifu.world";
    let subject = "";
    let htmlContent = "";

    if (type === "email_confirmation") {
      subject = "Welcome to Bunifu - Confirm Your Email";
      htmlContent = `<p>Hi${name ? ` ${name}` : ""},</p><p>Confirm your Bunifu account via the email from Auth, then <a href="${siteUrl}/login">sign in</a>.</p>`;
    } else if (type === "welcome") {
      subject = "Welcome to Bunifu - Your Login Credentials";
      htmlContent = `<p>Welcome, ${name || "there"}!</p><p>Email: ${escapeHtml(email)}</p>${
        password ? `<p>Temporary password: <code>${password}</code></p>` : ""
      }${admissionNumber ? `<p>Admission: ${admissionNumber}</p>` : ""}<p><a href="${siteUrl}/login">Login</a></p>`;
    } else if (type === "password_reset") {
      subject = "Bunifu - Password Reset";
      htmlContent = `<p>Hi ${name || "there"},</p>${
        password
          ? `<p>Temporary password: <code>${password}</code></p>`
          : `<p>Use the Auth reset flow to set a new password.</p>`
      }<p><a href="${siteUrl}/login">Login</a></p>`;
    } else if (type === "application_decision") {
      const decision = escapeHtml(String(body.decision ?? "").slice(0, 32));
      subject = `Bunifu application ${decision || "update"}`;
      htmlContent = `<p>Hi ${name || "there"},</p><p>Your application status: <strong>${decision || "updated"}</strong>.</p><p><a href="${siteUrl}/application-status">View status</a></p>`;
    }

    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    const from = Deno.env.get("RESEND_FROM") || "Bunifu <onboarding@resend.dev>";

    if (!resendApiKey) {
      console.log("Email skipped (RESEND_API_KEY not configured):", { to: email, subject, type });
      return new Response(
        JSON.stringify({ success: true, message: "Email queued (provider not configured)" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 },
      );
    }

    const resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [email], subject, html: htmlContent }),
    });

    const resendData = await resendResponse.json();
    if (!resendResponse.ok) {
      console.error("Resend API error:", resendData?.message || resendResponse.status);
      return new Response(JSON.stringify({ success: false, error: "Email send failed" }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({ success: true, message: "Email sent", emailId: resendData.id }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 },
    );
  } catch (error) {
    console.error("send-email error:", error);
    return new Response(JSON.stringify({ success: false, error: "Email request failed" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
