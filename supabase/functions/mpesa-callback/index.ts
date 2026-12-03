import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createServiceClient } from "../_shared/auth.ts";

/**
 * M-Pesa STK callback webhook — no JWT (called by Safaricom servers).
 * Configure this URL in your Daraja portal.
 */
serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  try {
    const body = await req.json();
    const stkCallback = body?.Body?.stkCallback;
    if (!stkCallback) {
      return new Response(JSON.stringify({ ResultCode: 1, ResultDesc: "Invalid payload" }), { status: 400 });
    }

    const checkoutRequestId = stkCallback.CheckoutRequestID;
    const resultCode = stkCallback.ResultCode;
    const resultDesc = stkCallback.ResultDesc;

    const service = createServiceClient();

    const { data: intent } = await service
      .from("payment_intents")
      .select("*")
      .eq("checkout_request_id", checkoutRequestId)
      .maybeSingle();

    if (!intent) {
      console.error("Payment intent not found for checkout:", checkoutRequestId);
      return new Response(JSON.stringify({ ResultCode: 0, ResultDesc: "Accepted" }));
    }

    if (intent.status === "completed") {
      return new Response(JSON.stringify({ ResultCode: 0, ResultDesc: "Already processed" }));
    }

    if (resultCode !== 0) {
      await service
        .from("payment_intents")
        .update({ status: "failed", result_description: resultDesc, completed_at: new Date().toISOString() })
        .eq("id", intent.id);
      return new Response(JSON.stringify({ ResultCode: 0, ResultDesc: "Accepted" }));
    }

    // Extract M-Pesa receipt from callback metadata
    const metadata = stkCallback.CallbackMetadata?.Item ?? [];
    const receipt = metadata.find((i: { Name: string }) => i.Name === "MpesaReceiptNumber")?.Value;
    const amountPaid = metadata.find((i: { Name: string }) => i.Name === "Amount")?.Value ?? intent.amount_kes;

    await service.rpc("credit_wallet", {
      p_user_id: intent.user_id,
      p_amount: Number(amountPaid),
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

    return new Response(JSON.stringify({ ResultCode: 0, ResultDesc: "Accepted" }));
  } catch (err) {
    console.error("mpesa-callback error:", err);
    return new Response(JSON.stringify({ ResultCode: 1, ResultDesc: "Error" }), { status: 500 });
  }
});
