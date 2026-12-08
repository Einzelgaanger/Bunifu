import { supabase } from '@/integrations/supabase/client';
import { resolveAccessToken } from '@/lib/authTokens';
import { getLocalDemoAccount } from '@/lib/demoSession';

export type PremiumActionKey =
  | 'post_wall'
  | 'post_job'
  | 'post_event'
  | 'post_employer_ad'
  | 'ai_insights'
  | 'ai_talent_search'
  | 'ai_collab_match';

export interface PremiumCost {
  action_key: PremiumActionKey;
  label: string;
  credit_cost: number;
  description: string | null;
}

/** Fallback prices when premium_action_costs is missing or unreachable. */
export const DEFAULT_PREMIUM_COSTS: PremiumCost[] = [
  { action_key: 'post_wall', label: 'Post on University Wall (Sifa)', credit_cost: 10, description: 'Share an achievement on the campus wall' },
  { action_key: 'post_job', label: 'Post a Job (Ajira)', credit_cost: 50, description: 'Publish a job listing for students' },
  { action_key: 'post_event', label: 'Post a Campus Event', credit_cost: 30, description: 'Create a public campus event' },
  { action_key: 'post_employer_ad', label: 'Employer Job Listing', credit_cost: 100, description: 'Publish a paid employer recruitment ad' },
  { action_key: 'ai_insights', label: 'AI Career Insights', credit_cost: 15, description: 'Generate personalised AI career insights' },
  { action_key: 'ai_talent_search', label: 'AI Talent Search', credit_cost: 25, description: 'AI-powered candidate matching for employers' },
  { action_key: 'ai_collab_match', label: 'AI Collaboration Match', credit_cost: 10, description: 'Find collaboration partners via AI' },
];

let premiumCostsUnavailable = false;
let edgeFunctionsUnavailable: Record<string, boolean> = {};

export interface SpendResult {
  success: boolean;
  error?: string;
  required?: number;
  balance?: number;
  cost?: number;
  transaction_id?: string;
}

export interface TopUpResult {
  success: boolean;
  sandbox?: boolean;
  message?: string;
  balance?: number;
  error?: string;
}

function isMissingFunctionError(error: unknown): boolean {
  const msg = typeof error === 'string' ? error : (error as Error)?.message ?? '';
  const status = (error as { context?: { status?: number } })?.context?.status;
  // Treat gateway/auth misconfig as soft-fail so RPC fallback keeps posting live.
  return (
    status === 404 ||
    status === 401 ||
    /not found|404|401|Unauthorized|Failed to send a request/i.test(msg)
  );
}

async function authHeaders() {
  const token = await resolveAccessToken();
  if (!token) throw new Error('Not authenticated');
  return { Authorization: `Bearer ${token}` };
}

async function requireUserId(): Promise<string> {
  if (getLocalDemoAccount()) {
    throw new Error('Demo walkthrough mode cannot spend credits. Sign in with a real account.');
  }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');
  return user.id;
}

function pickPayloadFields(
  payload: Record<string, unknown>,
  allowed: string[]
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const key of allowed) {
    if (payload[key] !== undefined) result[key] = payload[key];
  }
  return result;
}

function assertHttpsUrl(value: unknown, fieldName: string): string | null | undefined {
  if (value == null || value === '') return value == null ? undefined : null;
  const url = String(value).trim();
  if (!url.startsWith('https://')) {
    throw new Error(`${fieldName} must use HTTPS`);
  }
  return url;
}

async function spendCreditsViaRpc(
  actionKey: PremiumActionKey,
  referenceId?: string
): Promise<SpendResult> {
  const userId = await requireUserId();
  const { data, error } = await supabase.rpc('spend_wallet_credits', {
    p_user_id: userId,
    p_action_key: actionKey,
    p_reference_id: referenceId ?? null,
    p_metadata: { action: actionKey, client_fallback: true },
  });

  if (error) {
    return { success: false, error: error.message };
  }
  return (data ?? { success: false, error: 'spend_failed' }) as SpendResult;
}

async function createPremiumContentViaRpc<T = unknown>(
  action: 'post_wall' | 'post_job' | 'post_event' | 'post_employer_ad',
  payload: Record<string, unknown>
): Promise<{ success: boolean; data?: T; error?: string; balance?: number; credits_spent?: number }> {
  const userId = await requireUserId();
  const spend = await spendCreditsViaRpc(action);
  if (!spend.success) {
    return {
      success: false,
      error: spend.error ?? 'insufficient_credits',
      balance: spend.balance,
    };
  }

  try {
    let row: unknown;

    if (action === 'post_wall') {
      const title = String(payload.title ?? '').trim();
      const description = payload.description == null ? null : String(payload.description).trim() || null;
      if (!title) return { success: false, error: 'Title required', balance: spend.balance };

      const { data: achievement, error } = await supabase
        .from('achievements')
        .insert({ user_id: userId, title, description } as never)
        .select()
        .single();
      if (error) throw error;

      const media = Array.isArray(payload.media) ? payload.media : [];
      if (media.length > 0) {
        const mediaRows = media.slice(0, 4).map((m: Record<string, unknown>, i: number) => ({
          achievement_id: (achievement as { id: string }).id,
          media_url: String(m.media_url ?? ''),
          media_type: m.media_type === 'video' ? 'video' : 'image',
          thumbnail_url: m.thumbnail_url ? String(m.thumbnail_url) : null,
          order_index: i,
        }));
        await supabase.from('achievement_media').insert(mediaRows as never);
      }
      row = achievement;
    } else if (action === 'post_job') {
      const job = pickPayloadFields(payload, [
        'title', 'company', 'description', 'job_type', 'location',
        'salary_range', 'application_deadline', 'application_url',
        'contact_email', 'requirements', 'benefits', 'visibility', 'target_countries',
      ]);
      const applicationUrl = assertHttpsUrl(job.application_url, 'application_url');
      if (applicationUrl !== undefined) job.application_url = applicationUrl;

      const { data, error } = await supabase
        .from('job_postings')
        .insert({ ...job, created_by: userId } as never)
        .select()
        .single();
      if (error) throw error;
      row = data;
    } else if (action === 'post_event') {
      const event = pickPayloadFields(payload, [
        'title', 'description', 'event_date', 'location', 'image_url', 'visibility', 'target_countries',
      ]);
      const imageUrl = assertHttpsUrl(event.image_url, 'image_url');
      if (imageUrl !== undefined) event.image_url = imageUrl;

      const { data, error } = await supabase
        .from('public_events')
        .insert({ ...event, created_by: userId } as never)
        .select()
        .single();
      if (error) throw error;
      row = data;
    } else {
      const { data: profile } = await supabase
        .from('profiles')
        .select('email, role, full_name')
        .eq('user_id', userId)
        .maybeSingle();

      if (!profile || !['employer', 'admin', 'super_admin'].includes((profile as { role?: string }).role ?? '')) {
        return { success: false, error: 'Employer account required', balance: spend.balance };
      }

      const ad = pickPayloadFields(payload, [
        'company_name', 'ad_title', 'ad_description', 'ad_type',
        'location', 'salary_range', 'application_url', 'contact_email', 'target_skills',
      ]);
      const adApplicationUrl = assertHttpsUrl(ad.application_url, 'application_url');
      if (adApplicationUrl !== undefined) ad.application_url = adApplicationUrl;

      const { data, error } = await supabase
        .from('employer_ads')
        .insert({
          ...ad,
          employer_email: (profile as { email?: string }).email,
          employer_name: (profile as { full_name?: string }).full_name,
        } as never)
        .select()
        .single();
      if (error) throw error;
      row = data;
    }

    return {
      success: true,
      data: row as T,
      balance: spend.balance,
      credits_spent: spend.cost,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'create_failed',
      balance: spend.balance,
    };
  }
}

export async function fetchWalletBalance(): Promise<number> {
  // Local demo has no auth JWT / wallet rows — show a seeded balance.
  if (getLocalDemoAccount()) return 420;

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return 0;

  const { data, error } = await supabase.rpc('get_wallet_balance', { p_user_id: user.id });
  if (error) {
    return 0;
  }
  return Number(data ?? 0);
}

export async function fetchPremiumCosts(): Promise<PremiumCost[]> {
  if (getLocalDemoAccount() || premiumCostsUnavailable) {
    return DEFAULT_PREMIUM_COSTS;
  }

  const { data, error } = await supabase
    .from('premium_action_costs')
    .select('action_key, label, credit_cost, description')
    .eq('is_active', true)
    .order('credit_cost');

  if (error) {
    premiumCostsUnavailable = true;
    return DEFAULT_PREMIUM_COSTS;
  }
  return ((data ?? []) as PremiumCost[]).length > 0
    ? (data as PremiumCost[])
    : DEFAULT_PREMIUM_COSTS;
}

export async function getCostForAction(action: PremiumActionKey): Promise<number> {
  const costs = await fetchPremiumCosts();
  return costs.find((c) => c.action_key === action)?.credit_cost ?? 0;
}

export async function spendCredits(
  actionKey: PremiumActionKey,
  referenceId?: string
): Promise<SpendResult> {
  if (getLocalDemoAccount()) {
    return { success: false, error: 'Demo walkthrough mode cannot spend credits. Sign in with a real account.' };
  }

  if (!edgeFunctionsUnavailable['spend-credits']) {
    try {
      const headers = await authHeaders();
      const { data, error } = await supabase.functions.invoke('spend-credits', {
        body: { action_key: actionKey, reference_id: referenceId },
        headers,
      });

      if (error) {
        if (isMissingFunctionError(error)) {
          edgeFunctionsUnavailable['spend-credits'] = true;
        } else {
          return { success: false, error: error.message };
        }
      } else {
        return data as SpendResult;
      }
    } catch (error) {
      if (!isMissingFunctionError(error)) {
        return { success: false, error: error instanceof Error ? error.message : 'spend_failed' };
      }
      edgeFunctionsUnavailable['spend-credits'] = true;
    }
  }

  return spendCreditsViaRpc(actionKey, referenceId);
}

export async function createPremiumContent<T = unknown>(
  action: 'post_wall' | 'post_job' | 'post_event' | 'post_employer_ad',
  payload: Record<string, unknown>
): Promise<{ success: boolean; data?: T; error?: string; balance?: number; credits_spent?: number }> {
  if (getLocalDemoAccount()) {
    return {
      success: false,
      error: 'Demo walkthrough mode cannot create paid content. Sign in with Google or a seeded demo account.',
    };
  }

  if (!edgeFunctionsUnavailable['premium-action']) {
    try {
      const headers = await authHeaders();
      const { data, error } = await supabase.functions.invoke('premium-action', {
        body: { action, payload },
        headers,
      });

      if (error) {
        if (isMissingFunctionError(error)) {
          edgeFunctionsUnavailable['premium-action'] = true;
        } else {
          const msg = error.message?.includes('402') ? 'insufficient_credits' : error.message;
          return { success: false, error: msg };
        }
      } else if (data?.error === 'insufficient_credits' || data?.success === false) {
        return {
          success: false,
          error: 'insufficient_credits',
          balance: data?.balance,
        };
      } else {
        return {
          success: true,
          data: data?.data as T,
          balance: data?.balance,
          credits_spent: data?.credits_spent,
        };
      }
    } catch (error) {
      if (!isMissingFunctionError(error)) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'create_failed',
        };
      }
      edgeFunctionsUnavailable['premium-action'] = true;
    }
  }

  return {
    success: false,
    error: 'Premium posting requires the premium-action function. Deploy Edge Functions.',
  };
}

export async function topUpWithMpesa(
  amountKes: number,
  phoneNumber: string
): Promise<TopUpResult & { payment_intent_id?: string }> {
  if (getLocalDemoAccount()) {
    return { success: false, error: 'Demo walkthrough mode cannot top up. Sign in with a real account.' };
  }

  try {
    const headers = await authHeaders();
    const { data, error } = await supabase.functions.invoke('mpesa-stk-push', {
      body: { amount_kes: amountKes, phone_number: phoneNumber },
      headers,
    });

    if (error) {
      if (isMissingFunctionError(error)) {
        return {
          success: false,
          error: 'M-Pesa is not deployed yet. Deploy the mpesa-stk-push edge function to enable top-ups.',
        };
      }
      return { success: false, error: error.message };
    }
    return data as TopUpResult & { payment_intent_id?: string };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'topup_failed',
    };
  }
}

export async function checkPaymentStatus(paymentIntentId: string): Promise<{
  status: string;
  balance?: number;
  message?: string;
}> {
  const headers = await authHeaders();
  const { data, error } = await supabase.functions.invoke('mpesa-payment-status', {
    body: { payment_intent_id: paymentIntentId },
    headers,
  });
  if (error) return { status: 'error', message: error.message };
  return data as { status: string; balance?: number; message?: string };
}

/** Poll M-Pesa payment until completed, failed, or timeout. */
export async function pollPaymentStatus(
  paymentIntentId: string,
  onUpdate?: (status: string) => void,
  maxAttempts = 24,
  intervalMs = 5000
): Promise<{ status: string; balance?: number }> {
  for (let i = 0; i < maxAttempts; i++) {
    const result = await checkPaymentStatus(paymentIntentId);
    onUpdate?.(result.status);
    if (result.status === 'completed') return result;
    if (['failed', 'cancelled', 'timeout', 'error'].includes(result.status)) return result;
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  return { status: 'timeout' };
}

export function isInsufficientCreditsError(error: unknown): boolean {
  if (!error) return false;
  const msg = typeof error === 'string' ? error : (error as Error).message ?? '';
  return msg.includes('insufficient_credits') || msg.includes('402');
}

export async function fetchRecentTransactions(limit = 10) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from('wallet_transactions')
    .select('id, type, amount, balance_after, action_key, mpesa_receipt, status, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) return [];
  return data ?? [];
}
