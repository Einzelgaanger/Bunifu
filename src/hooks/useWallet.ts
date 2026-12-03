import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import {
  fetchPremiumCosts,
  fetchWalletBalance,
  type PremiumCost,
} from '@/lib/walletService';

export function useWallet() {
  const { user } = useAuth();
  const [balance, setBalance] = useState(0);
  const [costs, setCosts] = useState<PremiumCost[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!user) {
      setBalance(0);
      setLoading(false);
      return;
    }
    setLoading(true);
    const [bal, priceList] = await Promise.all([
      fetchWalletBalance(),
      fetchPremiumCosts(),
    ]);
    setBalance(bal);
    setCosts(priceList);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Realtime balance updates after M-Pesa top-up
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel(`wallet-${user.id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'wallets', filter: `user_id=eq.${user.id}` },
        (payload) => {
          const newBalance = (payload.new as { balance_credits?: number })?.balance_credits;
          if (typeof newBalance === 'number') setBalance(newBalance);
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'wallet_transactions', filter: `user_id=eq.${user.id}` },
        () => { void refresh(); }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user, refresh]);

  const getCost = useCallback(
    (actionKey: string) => costs.find((c) => c.action_key === actionKey)?.credit_cost ?? 0,
    [costs]
  );

  return { balance, costs, loading, refresh, getCost };
}
