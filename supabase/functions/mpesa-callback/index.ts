import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createServiceClient } from "../_shared/auth.ts";
import {
  getMpesaToken,
  isSandboxMode,
  queryStkStatus,
} from "../_shared/mpesa.ts";

/**
 * M-Pesa STK callback webhook — no JWT (called by Safaricom servers).
 *
 * SEC-003 hardening:
 * - Shared secret via ?token= or X-Mpesa-Callback-Token (MPESA_CALLBACK_SECRET)
 * - Optional IP allowlist (MPESA_CALLBACK_IP_ALLOWLIST, comma-separated)
 * - Confirm success with Daraja STK query before crediting wallet
 * - Amount must match the stored payment intent
 */
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}

function authorizeCallback(req: Request): Response | null {
  const secret = Deno.env.get("MPESA_CALLBACK_SECRET") ?? "";
  if (!secret) {
    console.error("MPESA_CALLBACK_SECRET is not configured — rejecting callback");
    return new Response(JSON.stringify({ ResultCode: 1, ResultDesc: "Misconfigured" }), {
      status: 503,
      headers: { "Content-Type": "application/json" },
    });
  }

  const url = new URL(req.url);
  const token =
    url.searchParams.get("token") ??
    req.headers.get("x-mpesa-callback-token") ??
    "";

  if (!token || !timingSafeEqual(token, secret)) {
    return new Response(JSON.stringify({ ResultCode: 1, ResultDesc: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const allowlist = (Deno.env.get("MPESA_CALLBACK_IP_ALLOWLIST") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (allowlist.length > 0) {
    const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
    const realIp = req.headers.get("x-real-ip")?.trim() ?? forwarded;
    if (!realIp || !allowlist.includes(realIp)) {
      console.warn("mpesa-callback IP rejected:", realIp || "(missing)");
      return new Response(JSON.stringify({ ResultCode: 1, ResultDesc: "Forbidden" }), {
        status: 403,
        headers: { "Content-Type": "application/json" },
      });
    }
  }

  return null;
}

serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const denied = authorizeCallback(req);
  if (denied) return denied;

  try {
    const body = await req.json();
    const stkCallback = body?.Body?.stkCallback;
    if (!stkCallback) {
      return new Response(JSON.stringify({ ResultCode: 1, ResultDesc: "Invalid payload" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const checkoutRequestId = stkCallback.CheckoutRequestID;
    const resultCode = stkCallback.ResultCode;
    const resultDesc = stkCallback.ResultDesc;

    if (!checkoutRequestId || typeof checkoutRequestId !== "string") {
      return new Response(JSON.stringify({ ResultCode: 1, ResultDesc: "Invalid checkout id" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const service = createServiceClient();

    const { data: intent } = await service
      .from("payment_intents")
      .select("*")
      .eq("checkout_request_id", checkoutRequestId)
      .maybeSingle();

    if (!intent) {
      console.error("Payment intent not found for checkout:", checkoutRequestId);
      // Acknowledge to avoid Safaricom retries leaking existence
      return new Response(JSON.stringify({ ResultCode: 0, ResultDesc: "Accepted" }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    if (intent.status === "completed") {
      return new Response(JSON.stringify({ ResultCode: 0, ResultDesc: "Already processed" }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    if (resultCode !== 0) {
      await service
        .from("payment_intents")
        .update({
          status: "failed",
          result_description: resultDesc,
          completed_at: new Date().toISOString(),
        })
        .eq("id", intent.id)
        .neq("status", "completed");
      return new Response(JSON.stringify({ ResultCode: 0, ResultDesc: "Accepted" }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    // Confirm with Daraja before any credit (skip only when sandbox has no live API)
    if (!isSandboxMode()) {
      try {
        const token = await getMpesaToken();
        const query = await queryStkStatus(token, checkoutRequestId);
        const qCode = String(query.ResultCode ?? "");
        if (qCode !== "0") {
          console.error("STK query did not confirm success:", qCode, query.ResultDesc);
          await service
            .from("payment_intents")
            .update({
              status: "pending_confirm",
              result_description: `Callback claimed success; STK query: ${qCode} ${query.ResultDesc ?? ""}`,
            })
            .eq("id", intent.id)
            .neq("status", "completed");
          return new Response(JSON.stringify({ ResultCode: 0, ResultDesc: "Accepted" }), {
            headers: { "Content-Type": "application/json" },
          });
        }
      } catch (queryErr) {
        console.error("STK query failed; refusing to credit:", queryErr);
        await service
          .from("payment_intents")
          .update({
            status: "pending_confirm",
            result_description: "Callback received; STK query failed — manual review",
          })
          .eq("id", intent.id)
          .neq("status", "completed");
        return new Response(JSON.stringify({ ResultCode: 0, ResultDesc: "Accepted" }), {
          headers: { "Content-Type": "application/json" },
        });
      }
    } else {
      // Sandbox: still require secret (above); log that query was skipped
      console.info("Sandbox mode: skipping STK query confirmation for", checkoutRequestId);
    }

    const metadata = stkCallback.CallbackMetadata?.Item ?? [];
    const receipt = metadata.find((i: { Name: string }) => i.Name === "MpesaReceiptNumber")?.Value;
    const amountPaidRaw = metadata.find((i: { Name: string }) => i.Name === "Amount")?.Value;
    const amountPaid = Number(amountPaidRaw ?? intent.amount_kes);
    const expected = Number(intent.amount_kes);

    if (!Number.isFinite(amountPaid) || amountPaid <= 0 || Math.abs(amountPaid - expected) > 0.01) {
      console.error("Amount mismatch; refusing credit", { amountPaid, expected, intentId: intent.id });
      await service
        .from("payment_intents")
        .update({
          status: "pending_confirm",
          result_description: `Amount mismatch callback=${amountPaid} expected=${expected}`,
        })
        .eq("id", intent.id)
        .neq("status", "completed");
      return new Response(JSON.stringify({ ResultCode: 0, ResultDesc: "Accepted" }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    await service.rpc("credit_wallet", {
      p_user_id: intent.user_id,
      p_amount: expected,
      p_type: "topup",
      p_reference_id: intent.id,
      p_mpesa_receipt: String(receipt ?? ""),
      p_metadata: { checkout_request_id: checkoutRequestId, phone: intent.phone_number },
    });

    await service
      .from("payment_intents")
      .update({
        status: "completed",
        mpesa_receipt: String(receipt ?? ""),
        result_description: resultDesc,
        completed_at: new Date().toISOString(),
      })
      .eq("id", intent.id);

    return new Response(JSON.stringify({ ResultCode: 0, ResultDesc: "Accepted" }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("mpesa-callback error:", err);
    return new Response(JSON.stringify({ ResultCode: 1, ResultDesc: "Error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
