import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { authenticateRequest, createServiceClient } from "../_shared/auth.ts";
import { checkRateLimit } from "../_shared/rateLimit.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function secureRandomInt(max: number): number {
  if (max <= 0) return 0;
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] % max;
}

function shuffleSecure<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function generateSecurePassword(length = 12): string {
  const lowercase = "abcdefghijklmnopqrstuvwxyz";
  const uppercase = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const numbers = "0123456789";
  const symbols = "!@#$%^&*()_+-=[]{}|;:,.<>?";
  const allChars = lowercase + uppercase + numbers + symbols;

  const chars: string[] = [
    lowercase[secureRandomInt(lowercase.length)],
    uppercase[secureRandomInt(uppercase.length)],
    numbers[secureRandomInt(numbers.length)],
    symbols[secureRandomInt(symbols.length)],
  ];

  for (let i = chars.length; i < length; i++) {
    chars.push(allChars[secureRandomInt(allChars.length)]);
  }

  return shuffleSecure(chars).join("");
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const auth = await authenticateRequest(req);
    if (auth instanceof Response) return auth;

    const rate = checkRateLimit(`register-student:${auth.user.id}`, 10, 60 * 1000);
    if (!rate.allowed) {
      return json({ success: false, error: "Rate limit exceeded" }, 429);
    }

    const service = createServiceClient();

    const { data: profile } = await service
      .from("profiles")
      .select("role")
      .eq("user_id", auth.user.id)
      .maybeSingle();

    const role = (profile as { role?: string } | null)?.role;
    if (!role || !["admin", "super_admin"].includes(role)) {
      return json({ success: false, error: "Forbidden" }, 403);
    }

    const { email, fullName, admissionNumber, classId } = await req.json();

    if (!email || !fullName || !admissionNumber || !classId) {
      return json({ success: false, error: "Invalid request" }, 400);
    }

    const generatedPassword = generateSecurePassword(12);

    const { data: authData, error: authError } = await service.auth.admin.createUser({
      email: String(email),
      password: generatedPassword,
      email_confirm: false,
      user_metadata: {
        full_name: fullName,
        admission_number: admissionNumber,
        class_id: classId,
      },
    });

    if (authError || !authData.user) {
      console.error("Failed to create user:", authError);
      return json({ success: false, error: "Failed to register student" }, 500);
    }

    const siteUrl = Deno.env.get("SITE_URL") || "https://bunifu.onrender.com";
    const emailSubject = "Welcome to Bunifu - Your Account is Ready!";
    const emailHtml = `
      <div style="font-family: 'Inter', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);">
        <div style="text-align: center; margin-bottom: 30px; padding: 30px 20px; background: white; border-radius: 20px; box-shadow: 0 10px 30px rgba(0,0,0,0.1);">
          <div style="margin-bottom: 20px;">
            <img src="https://bunifu.onrender.com/logo.svg" alt="Bunifu Logo" style="width: 80px; height: 80px; margin-bottom: 15px;">
          </div>
          <h1 style="color: #0F2744; margin: 0; font-size: 32px; font-weight: 700; font-family: 'Inter', sans-serif;">Bunifu</h1>
          <p style="color: #6b7280; font-size: 18px; margin: 8px 0 0 0; font-weight: 500; font-family: 'Inter', sans-serif;">Where learning meets creativity</p>
        </div>
        
        <div style="background: white; padding: 30px; border-radius: 20px; margin-bottom: 25px; box-shadow: 0 5px 15px rgba(0,0,0,0.08);">
          <h2 style="color: #1f2937; margin-bottom: 20px; font-size: 24px; font-weight: 600; font-family: 'Inter', sans-serif;">🎓 Welcome to Bunifu!</h2>
          <p style="color: #4b5563; line-height: 1.6; font-size: 16px; margin-bottom: 20px;">
            Hi ${fullName}!<br><br>
            Your account has been created successfully! You can now access the Bunifu platform with the credentials below.
          </p>
          
          <div style="background: #f8fafc; border: 2px solid #e2e8f0; border-radius: 12px; padding: 20px; margin: 20px 0;">
            <h3 style="color: #374151; margin-bottom: 15px; font-size: 18px; font-weight: 600; font-family: 'Inter', sans-serif;">🔐 Your Login Credentials</h3>
            <div style="margin-bottom: 10px;">
              <strong style="color: #374151; font-family: 'Inter', sans-serif;">Email:</strong>
              <span style="color: #6b7280; font-family: monospace; margin-left: 8px;">${email}</span>
            </div>
            <div style="margin-bottom: 15px;">
              <strong style="color: #374151; font-family: 'Inter', sans-serif;">Password:</strong>
              <span style="color: #6b7280; font-family: monospace; margin-left: 8px; background: #f3f4f6; padding: 4px 8px; border-radius: 4px;">${generatedPassword}</span>
            </div>
            <p style="color: #6b7280; font-size: 14px; margin: 0; font-style: italic;">
              💡 You can change this password after logging in from the Settings page.
            </p>
          </div>
          
          <div style="text-align: center; margin: 25px 0;">
            <a href="${siteUrl}/login" 
               style="display: inline-block; background: linear-gradient(135deg, #0F2744 0%, #0A1C33 100%); color: white; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: 600; font-family: 'Inter', sans-serif; transition: all 0.3s ease;">
              🚀 Login to Bunifu
            </a>
          </div>
          
          <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 8px;">
            <p style="color: #92400e; margin: 0; font-size: 14px; font-weight: 500;">
              <strong>⚠️ Important:</strong> Please keep your login credentials secure and do not share them with others.
            </p>
          </div>
        </div>
        
        <div style="text-align: center; padding: 20px; background: white; border-radius: 20px; box-shadow: 0 5px 15px rgba(0,0,0,0.08);">
          <p style="color: #6b7280; font-size: 14px; margin: 0; font-family: 'Inter', sans-serif;">
            Need help? Contact us at <a href="mailto:support@bunifu.onrender.com" style="color: #0F2744; text-decoration: none;">support@bunifu.onrender.com</a>
          </p>
          <p style="color: #9ca3af; font-size: 12px; margin: 10px 0 0 0;">
            © 2024 Bunifu. All rights reserved.
          </p>
        </div>
      </div>
    `;

    const resendApiKey = Deno.env.get("RESEND_API_KEY");

    if (resendApiKey) {
      try {
        const resendResponse = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: "Bunifu <noreply@bunifu.onrender.com>",
            to: [email],
            subject: emailSubject,
            html: emailHtml,
          }),
        });

        if (!resendResponse.ok) {
          const resendData = await resendResponse.json();
          console.error("Resend API error:", resendData);
        }
      } catch (resendError) {
        console.error("Failed to send welcome email via Resend:", resendError);
      }
    }

    return json({
      success: true,
      message: "Student registered successfully and email sent",
      userId: authData.user.id,
      email,
    });
  } catch (error) {
    console.error("Error in register-student-secure:", error);
    return json({ success: false, error: "An unexpected error occurred" }, 500);
  }
});