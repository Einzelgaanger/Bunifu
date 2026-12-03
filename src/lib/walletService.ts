import { supabase } from '@/integrations/supabase/client';
import { resolveAccessToken } from '@/lib/authTokens';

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

async function authHeaders() {
  const token = await resolveAccessToken();
  if (!token) throw new Error('Not authenticated');
  return { Authorization: `Bearer ${token}` };
}

export async function fetchWalletBalance(): Promise<number> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return 0;

  const { data, error } = await supabase.rpc('get_wallet_balance', { p_user_id: user.id });
  if (error) {
    console.warn('Wallet balance fetch failed:', error);
    return 0;
  }
  return Number(data ?? 0);
}

export async function fetchPremiumCosts(): Promise<PremiumCost[]> {
  const { data, error } = await supabase
    .from('premium_action_costs')
    .select('action_key, label, credit_cost, description')
    .eq('is_active', true)
    .order('credit_cost');

  if (error) {
    console.warn('Premium costs fetch failed:', error);
    return [];
  }
  return (data ?? []) as PremiumCost[];
}

export async function getCostForAction(action: PremiumActionKey): Promise<number> {
  const costs = await fetchPremiumCosts();
  return costs.find((c) => c.action_key === action)?.credit_cost ?? 0;
}

export async function spendCredits(
  actionKey: PremiumActionKey,
  referenceId?: string
): Promise<SpendResult> {
  const headers = await authHeaders();
  const { data, error } = await supabase.functions.invoke('spend-credits', {
    body: { action_key: actionKey, reference_id: referenceId },
    headers,
  });

  if (error) {
    return { success: false, error: error.message };
  }
  return data as SpendResult;
}

export async function createPremiumContent<T = unknown>(
  action: 'post_wall' | 'post_job' | 'post_event' | 'post_employer_ad',
  payload: Record<string, unknown>
): Promise<{ success: boolean; data?: T; error?: string; balance?: number; credits_spent?: number }> {
  const headers = await authHeaders();
  const { data, error } = await supabase.functions.invoke('premium-action', {
    body: { action, payload },
    headers,
  });

  if (error) {
    const msg = error.message?.includes('402') ? 'insufficient_credits' : error.message;
    return { success: false, error: msg };
  }

  if (data?.error === 'insufficient_credits' || data?.success === false) {
    return {
      success: false,
      error: 'insufficient_credits',
      balance: data?.balance,
    };
  }

  return {
    success: true,
    data: data?.data as T,
    balance: data?.balance,
    credits_spent: data?.credits_spent,
  };
}

export async function topUpWithMpesa(
  amountKes: number,
  phoneNumber: string
): Promise<TopUpResult & { payment_intent_id?: string }> {
  const headers = await authHeaders();
  const { data, error } = await supabase.functions.invoke('mpesa-stk-push', {
    body: { amount_kes: amountKes, phone_number: phoneNumber },
    headers,
  });

  if (error) {
    return { success: false, error: error.message };
  }
  return data as TopUpResult & { payment_intent_id?: string };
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
