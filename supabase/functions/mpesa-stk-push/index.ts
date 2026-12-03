import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { handleOptions, jsonResponse } from "../_shared/cors.ts";
import { authenticateRequest, createServiceClient } from "../_shared/auth.ts";
import { checkRateLimit } from "../_shared/rateLimit.ts";
import { getMpesaToken, isSandboxMode, mpesaBaseUrl, normalizePhone } from "../_shared/mpesa.ts";

serve(async (req) => {
  const options = handleOptions(req);
  if (options) return options;

  try {
    const auth = await authenticateRequest(req);
    if (auth instanceof Response) return auth;

    const rate = checkRateLimit(`mpesa:${auth.user.id}`, 5, 10 * 60 * 1000);
    if (!rate.allowed) {
      return jsonResponse({ error: "Too many top-up attempts. Try again later." }, 429);
    }

    const { amount_kes, phone_number } = await req.json();
    const amount = Number(amount_kes);
    if (!amount || amount < 10 || amount > 150000) {
      return jsonResponse({ error: "Amount must be between 10 and 150,000 KES" }, 400);
    }

    const phone = normalizePhone(String(phone_number ?? ""));
    if (!phone) {
      return jsonResponse({ error: "Invalid phone number. Use 07XX or 2547XX format." }, 400);
    }

    const service = createServiceClient();

    const { data: intent, error: intentError } = await service
      .from("payment_intents")
      .insert({ user_id: auth.user.id, amount_kes: amount, phone_number: phone, status: "pending" })
      .select()
      .single();

    if (intentError) throw intentError;

    if (isSandboxMode()) {
      const receipt = `SANDBOX-${Date.now()}`;
      const { data: creditResult } = await service.rpc("credit_wallet", {
        p_user_id: auth.user.id,
        p_amount: amount,
        p_type: "topup",
        p_reference_id: intent.id,
        p_mpesa_receipt: receipt,
        p_metadata: { phone, sandbox: true },
      });

      await service
        .from("payment_intents")
        .update({ status: "completed", completed_at: new Date().toISOString(), mpesa_receipt: receipt })
        .eq("id", intent.id);

      return jsonResponse({
        success: true,
        sandbox: true,
        message: "Sandbox top-up completed instantly",
        balance: creditResult?.balance,
        payment_intent_id: intent.id,
      });
    }

    const shortcode = Deno.env.get("MPESA_SHORTCODE") ?? "174379";
    const passkey = Deno.env.get("MPESA_PASSKEY")!;
    const callbackUrl = Deno.env.get("MPESA_CALLBACK_URL")!;
    const token = await getMpesaToken();

    const timestamp = new Date().toISOString().replace(/[^0-9]/g, "").slice(0, 14);
    const password = btoa(`${shortcode}${passkey}${timestamp}`);

    const stkRes = await fetch(`${mpesaBaseUrl()}/mpesa/stkpush/v1/processrequest`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        BusinessShortCode: shortcode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: "CustomerPayBillOnline",
        Amount: amount,
        PartyA: phone,
        PartyB: shortcode,
        PhoneNumber: phone,
        CallBackURL: callbackUrl,
        AccountReference: `BUNIFU-${intent.id.slice(0, 8)}`,
        TransactionDesc: "Bunifu credits top-up",
      }),
    });

    const stkData = await stkRes.json();

    if (stkData.ResponseCode !== "0") {
      await service
        .from("payment_intents")
        .update({ status: "failed", result_description: stkData.ResponseDescription })
        .eq("id", intent.id);
      return jsonResponse({ error: stkData.ResponseDescription ?? "STK push failed" }, 400);
    }

    await service
      .from("payment_intents")
      .update({
        checkout_request_id: stkData.CheckoutRequestID,
        merchant_request_id: stkData.MerchantRequestID,
      })
      .eq("id", intent.id);

    return jsonResponse({
      success: true,
      message: "STK push sent. Enter your M-Pesa PIN on your phone.",
      checkout_request_id: stkData.CheckoutRequestID,
      payment_intent_id: intent.id,
    });
  } catch (err) {
    console.error("mpesa-stk-push error:", err);
    return jsonResponse({ error: err instanceof Error ? err.message : "STK push failed" }, 500);
  }
});
