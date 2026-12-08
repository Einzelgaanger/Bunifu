export function normalizePhone(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("254") && digits.length === 12) return digits;
  if (digits.startsWith("0") && digits.length === 10) return `254${digits.slice(1)}`;
  if (digits.length === 9) return `254${digits}`;
  return null;
}

export function mpesaBaseUrl(): string {
  const env = Deno.env.get("MPESA_ENV") ?? "sandbox";
  return env === "production"
    ? "https://api.safaricom.co.ke"
    : "https://sandbox.safaricom.co.ke";
}

export async function getMpesaToken(): Promise<string> {
  const consumerKey = Deno.env.get("MPESA_CONSUMER_KEY");
  const consumerSecret = Deno.env.get("MPESA_CONSUMER_SECRET");
  if (!consumerKey || !consumerSecret) {
    throw new Error("M-Pesa credentials not configured");
  }
  const credentials = btoa(`${consumerKey}:${consumerSecret}`);
  const res = await fetch(`${mpesaBaseUrl()}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${credentials}` },
  });
  if (!res.ok) throw new Error("Failed to get M-Pesa token");
  const data = await res.json();
  return data.access_token;
}

export function isSandboxMode(): boolean {
  return Deno.env.get("MPESA_SANDBOX_MODE") === "true" || !Deno.env.get("MPESA_CONSUMER_KEY");
}

/** Query Daraja STK push status (confirm before wallet credit). */
export async function queryStkStatus(
  accessToken: string,
  checkoutRequestId: string,
): Promise<{ ResultCode?: string | number; ResultDesc?: string }> {
  const shortcode = Deno.env.get("MPESA_SHORTCODE") ?? "174379";
  const passkey = Deno.env.get("MPESA_PASSKEY");
  if (!passkey) throw new Error("MPESA_PASSKEY not configured");

  const timestamp = new Date().toISOString().replace(/[^0-9]/g, "").slice(0, 14);
  const password = btoa(`${shortcode}${passkey}${timestamp}`);

  const queryRes = await fetch(`${mpesaBaseUrl()}/mpesa/stkpushquery/v1/query`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      BusinessShortCode: shortcode,
      Password: password,
      Timestamp: timestamp,
      CheckoutRequestID: checkoutRequestId,
    }),
  });

  if (!queryRes.ok) {
    throw new Error(`STK query HTTP ${queryRes.status}`);
  }
  return await queryRes.json();
}
