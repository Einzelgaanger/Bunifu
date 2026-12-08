import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { authenticateRequest, createServiceClient } from "../_shared/auth.ts";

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

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const auth = await authenticateRequest(req);
    if (auth instanceof Response) return auth;

    const service = createServiceClient();

    const { data: profile } = await service
      .from("profiles")
      .select("role, university_id")
      .eq("user_id", auth.user.id)
      .maybeSingle();

    const role = (profile as { role?: string } | null)?.role;
    if (!role || !["admin", "super_admin"].includes(role)) {
      return json({ success: false, error: "Forbidden" }, 403);
    }

    const body = await req.json();
    const applicationId = body?.applicationId;
    const decision = body?.decision;
    const rejectionReason = body?.rejectionReason;

    if (!applicationId || typeof applicationId !== "string") {
      return json({ success: false, error: "Invalid request" }, 400);
    }
    if (decision !== "approved" && decision !== "rejected") {
      return json({ success: false, error: "Invalid request" }, 400);
    }

    const { data: application, error: appError } = await service
      .from("applications")
      .select(`
        *,
        classes!inner(
          university_id,
          course_name,
          course_year,
          semester,
          course_group,
          universities!inner(
            name,
            countries!inner(name)
          )
        )
      `)
      .eq("id", applicationId)
      .single();

    if (appError || !application) {
      return json({ success: false, error: "Application not found" }, 404);
    }

    const classRow = (application as { classes: { university_id?: string } }).classes;
    const appUniversityId = classRow?.university_id;

    if (role === "admin") {
      const adminUniversityId = (profile as { university_id?: string }).university_id;
      if (!adminUniversityId || !appUniversityId || adminUniversityId !== appUniversityId) {
        return json({ success: false, error: "Forbidden" }, 403);
      }
    }

    const adminUserId = auth.user.id;
    const updateData: Record<string, unknown> = {
      status: decision,
      updated_at: new Date().toISOString(),
    };

    if (decision === "approved") {
      updateData.approved_at = new Date().toISOString();
      updateData.approved_by = adminUserId;
    } else {
      updateData.rejected_at = new Date().toISOString();
      updateData.rejected_by = adminUserId;
      updateData.rejection_reason =
        typeof rejectionReason === "string" && rejectionReason.trim()
          ? rejectionReason.trim()
          : "Application rejected";
    }

    const { error: updateError } = await service
      .from("applications")
      .update(updateData)
      .eq("id", applicationId);

    if (updateError) {
      console.error("Failed to update application:", updateError);
      return json({ success: false, error: "Failed to update application" }, 500);
    }

    const { data: userData, error: userError } = await service.auth.admin.getUserById(
      (application as { user_id: string }).user_id,
    );

    if (userError || !userData.user?.email) {
      console.error("User lookup failed:", userError);
      return json({
        success: true,
        message: `Application ${decision} successfully`,
        applicationId,
        emailSent: false,
      });
    }

    const userEmail = userData.user.email;
    const userName = (application as { full_name: string }).full_name;
    const classes = (application as {
      classes: {
        course_name: string;
        course_year: number;
        semester: string;
        course_group: string;
        universities: { name: string; countries: { name: string } };
      };
    }).classes;

    const siteUrl = Deno.env.get("SITE_URL") || "https://bunifu.onrender.com";
    let emailSubject = "";
    let emailHtml = "";

    if (decision === "approved") {
      emailSubject = "🎉 Application Approved - Welcome to Bunifu!";
      emailHtml = `
        <div style="font-family: 'Inter', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%);">
          <div style="text-align: center; margin-bottom: 30px; padding: 30px 20px; background: white; border-radius: 20px; box-shadow: 0 10px 30px rgba(0,0,0,0.1);">
            <div style="margin-bottom: 20px;">
              <img src="https://bunifu.onrender.com/logo.svg" alt="Bunifu Logo" style="width: 80px; height: 80px; margin-bottom: 15px;">
            </div>
            <h1 style="color: #0F2744; margin: 0; font-size: 32px; font-weight: 700; font-family: 'Inter', sans-serif;">Bunifu</h1>
            <p style="color: #6b7280; font-size: 18px; margin: 8px 0 0 0; font-weight: 500; font-family: 'Inter', sans-serif;">Where learning meets creativity</p>
          </div>
          
          <div style="background: white; padding: 30px; border-radius: 20px; margin-bottom: 25px; box-shadow: 0 5px 15px rgba(0,0,0,0.08);">
            <div style="text-align: center; margin-bottom: 20px;">
              <div style="width: 80px; height: 80px; background: linear-gradient(135deg, #10b981 0%, #059669 100%); border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 15px;">
                <span style="font-size: 40px;">✅</span>
              </div>
              <h2 style="color: #059669; margin: 0; font-size: 28px; font-weight: 700; font-family: 'Inter', sans-serif;">Application Approved!</h2>
            </div>
            
            <p style="color: #4b5563; line-height: 1.6; font-size: 16px; margin-bottom: 20px;">
              Hi ${userName}!<br><br>
              Great news! Your application to join <strong>${classes.course_name}</strong> has been approved by your administrator.
            </p>
            
            <div style="background: #f0fdf4; border: 2px solid #bbf7d0; border-radius: 12px; padding: 20px; margin: 20px 0;">
              <h3 style="color: #065f46; margin-bottom: 15px; font-size: 18px; font-weight: 600; font-family: 'Inter', sans-serif;">📚 Your Class Details</h3>
              <div style="color: #065f46; font-size: 14px;">
                <p style="margin: 5px 0;"><strong>Course:</strong> ${classes.course_name}</p>
                <p style="margin: 5px 0;"><strong>Year:</strong> ${classes.course_year}</p>
                <p style="margin: 5px 0;"><strong>Semester:</strong> ${classes.semester}</p>
                <p style="margin: 5px 0;"><strong>Group:</strong> ${classes.course_group}</p>
                <p style="margin: 5px 0;"><strong>University:</strong> ${classes.universities.name}</p>
                <p style="margin: 5px 0;"><strong>Country:</strong> ${classes.universities.countries.name}</p>
              </div>
            </div>
            
            <div style="text-align: center; margin: 25px 0;">
              <a href="${siteUrl}/login" 
                 style="display: inline-block; background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: 600; font-family: 'Inter', sans-serif; transition: all 0.3s ease;">
                🚀 Access Your Dashboard
              </a>
            </div>
            
            <p style="color: #6b7280; font-size: 14px; text-align: center; margin: 20px 0 0 0;">
              You can now log in with your email and password to access all the learning materials, assignments, and collaborate with your classmates!
            </p>
          </div>
        </div>
      `;
    } else {
      const reason =
        typeof rejectionReason === "string" && rejectionReason.trim()
          ? rejectionReason.trim()
          : "";
      emailSubject = "Application Status Update - Bunifu";
      emailHtml = `
        <div style="font-family: 'Inter', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%);">
          <div style="text-align: center; margin-bottom: 30px; padding: 30px 20px; background: white; border-radius: 20px; box-shadow: 0 10px 30px rgba(0,0,0,0.1);">
            <div style="margin-bottom: 20px;">
              <img src="https://bunifu.onrender.com/logo.svg" alt="Bunifu Logo" style="width: 80px; height: 80px; margin-bottom: 15px;">
            </div>
            <h1 style="color: #0F2744; margin: 0; font-size: 32px; font-weight: 700; font-family: 'Inter', sans-serif;">Bunifu</h1>
            <p style="color: #6b7280; font-size: 18px; margin: 8px 0 0 0; font-weight: 500; font-family: 'Inter', sans-serif;">Where learning meets creativity</p>
          </div>
          
          <div style="background: white; padding: 30px; border-radius: 20px; margin-bottom: 25px; box-shadow: 0 5px 15px rgba(0,0,0,0.08);">
            <div style="text-align: center; margin-bottom: 20px;">
              <div style="width: 80px; height: 80px; background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 15px;">
                <span style="font-size: 40px;">❌</span>
              </div>
              <h2 style="color: #dc2626; margin: 0; font-size: 28px; font-weight: 700; font-family: 'Inter', sans-serif;">Application Not Approved</h2>
            </div>
            
            <p style="color: #4b5563; line-height: 1.6; font-size: 16px; margin-bottom: 20px;">
              Hi ${userName},<br><br>
              Thank you for your interest in joining Bunifu. Unfortunately, your application was not approved at this time.
            </p>
            
            ${reason ? `
            <div style="background: #fef2f2; border: 2px solid #fecaca; border-radius: 12px; padding: 20px; margin: 20px 0;">
              <h3 style="color: #991b1b; margin-bottom: 10px; font-size: 16px; font-weight: 600; font-family: 'Inter', sans-serif;">Reason:</h3>
              <p style="color: #991b1b; margin: 0; font-size: 14px;">${reason}</p>
            </div>
            ` : ""}
            
            <div style="text-align: center; margin: 25px 0;">
              <a href="${siteUrl}/" 
                 style="display: inline-block; background: linear-gradient(135deg, #6b7280 0%, #4b5563 100%); color: white; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: 600; font-family: 'Inter', sans-serif; transition: all 0.3s ease;">
                🏠 Return to Homepage
              </a>
            </div>
            
            <p style="color: #6b7280; font-size: 14px; text-align: center; margin: 20px 0 0 0;">
              If you believe this is an error, please contact your administrator or try applying again with correct information.
            </p>
          </div>
        </div>
      `;
    }

    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    let emailSent = false;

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
            to: [userEmail],
            subject: emailSubject,
            html: emailHtml,
          }),
        });

        if (resendResponse.ok) {
          emailSent = true;
        } else {
          const resendData = await resendResponse.json();
          console.error("Resend API error:", resendData);
        }
      } catch (resendError) {
        console.error("Failed to send notification email:", resendError);
      }
    }

    return json({
      success: true,
      message: `Application ${decision} successfully`,
      applicationId,
      emailSent,
    });
  } catch (error) {
    console.error("Error in approve-application-secure:", error);
    return json({ success: false, error: "An unexpected error occurred" }, 500);
  }
});