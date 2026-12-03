import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { handleOptions, jsonResponse } from "../_shared/cors.ts";
import { authenticateRequest, createServiceClient } from "../_shared/auth.ts";
import { getMpesaToken, isSandboxMode, mpesaBaseUrl } from "../_shared/mpesa.ts";

serve(async (req) => {
  const options = handleOptions(req);
  if (options) return options;

  try {
    const auth = await authenticateRequest(req);
    if (auth instanceof Response) return auth;

    const { payment_intent_id } = await req.json();
    if (!payment_intent_id) {
      return jsonResponse({ error: "payment_intent_id required" }, 400);
    }

    const service = createServiceClient();
    const { data: intent, error } = await service
      .from("payment_intents")
      .select("*")
      .eq("id", payment_intent_id)
      .eq("user_id", auth.user.id)
      .single();

    if (error || !intent) {
      return jsonResponse({ error: "Payment not found" }, 404);
    }

    if (intent.status === "completed") {
      const balance = await service.rpc("get_wallet_balance", { p_user_id: auth.user.id });
      return jsonResponse({
        status: "completed",
        mpesa_receipt: intent.mpesa_receipt,
        balance: balance.data,
      });
    }

    if (intent.status === "failed" || intent.status === "cancelled" || intent.status === "timeout") {
      return jsonResponse({ status: intent.status, message: intent.result_description });
    }

    // Optionally query M-Pesa STK status for pending payments
    if (!isSandboxMode() && intent.checkout_request_id) {
      try {
        const token = await getMpesaToken();
        const shortcode = Deno.env.get("MPESA_SHORTCODE") ?? "174379";
        const passkey = Deno.env.get("MPESA_PASSKEY")!;
        const timestamp = new Date().toISOString().replace(/[^0-9]/g, "").slice(0, 14);
        const password = btoa(`${shortcode}${passkey}${timestamp}`);

        const queryRes = await fetch(`${mpesaBaseUrl()}/mpesa/stkpushquery/v1/query`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            BusinessShortCode: shortcode,
            Password: password,
            Timestamp: timestamp,
            CheckoutRequestID: intent.checkout_request_id,
          }),
        });

        const queryData = await queryRes.json();
        if (queryData.ResultCode === "0") {
          // Callback may not have arrived yet — mark completed if M-Pesa confirms
          const receipt = `STK-${intent.checkout_request_id}`;
          await service.rpc("credit_wallet", {
            p_user_id: auth.user.id,
            p_amount: intent.amount_kes,
            p_type: "topup",
            p_reference_id: intent.id,
            p_mpesa_receipt: receipt,
            p_metadata: { source: "stk_query" },
          });
          await service
            .from("payment_intents")
            .update({ status: "completed", mpesa_receipt: receipt, completed_at: new Date().toISOString() })
            .eq("id", intent.id);

          const balance = await service.rpc("get_wallet_balance", { p_user_id: auth.user.id });
          return jsonResponse({ status: "completed", mpesa_receipt: receipt, balance: balance.data });
        }

        if (queryData.ResultCode === "1032") {
          return jsonResponse({ status: "cancelled", message: "Payment cancelled by user" });
        }
      } catch (queryErr) {
        console.warn("STK query failed:", queryErr);
      }
    }

    return jsonResponse({ status: "pending", message: "Awaiting M-Pesa confirmation" });
  } catch (err) {
    console.error("mpesa-payment-status error:", err);
    return jsonResponse({ error: "Status check failed" }, 500);
  }
});
