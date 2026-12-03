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
