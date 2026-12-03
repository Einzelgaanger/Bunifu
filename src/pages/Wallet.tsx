import { useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Wallet, Smartphone, Sparkles, Briefcase, Calendar, Award, Brain, Users } from 'lucide-react';
import { useWallet } from '@/hooks/useWallet';
import { WalletTopUpDialog } from '@/components/wallet/WalletTopUpDialog';
import { fetchRecentTransactions } from '@/lib/walletService';
import { useEffect } from 'react';

const ACTION_ICONS: Record<string, React.ElementType> = {
  post_wall: Award,
  post_job: Briefcase,
  post_event: Calendar,
  post_employer_ad: Briefcase,
  ai_insights: Brain,
  ai_talent_search: Users,
  ai_collab_match: Sparkles,
};

export default function Wallet() {
  const { balance, costs, loading, refresh } = useWallet();
  const [topUpOpen, setTopUpOpen] = useState(false);
  const [transactions, setTransactions] = useState<Array<Record<string, unknown>>>([]);

  useEffect(() => {
    void fetchRecentTransactions(20).then(setTransactions);
  }, [balance]);

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Wallet className="h-7 w-7 text-primary" />
              Credits Wallet
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              Load via M-Pesa · 1 credit = 1 KES
            </p>
          </div>
          <Button onClick={() => setTopUpOpen(true)}>
            <Smartphone className="h-4 w-4 mr-2" />
            Top Up
          </Button>
        </div>

        <Card>
          <CardContent className="pt-6 text-center">
            <p className="text-sm text-muted-foreground">Available balance</p>
            <p className="text-5xl font-bold text-primary mt-1">
              {loading ? '...' : balance}
            </p>
            <p className="text-sm text-muted-foreground mt-1">credits</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Premium Features</CardTitle>
            <CardDescription>What your credits unlock</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {costs.map((cost) => {
              const Icon = ACTION_ICONS[cost.action_key] ?? Sparkles;
              return (
                <div key={cost.action_key} className="flex items-center justify-between py-2 border-b last:border-0">
                  <div className="flex items-center gap-3">
                    <Icon className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">{cost.label}</p>
                      {cost.description && (
                        <p className="text-xs text-muted-foreground">{cost.description}</p>
                      )}
                    </div>
                  </div>
                  <Badge variant="secondary">{cost.credit_cost} credits</Badge>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Recent Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            {transactions.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No transactions yet</p>
            ) : (
              <div className="space-y-2">
                {transactions.map((tx) => (
                  <div key={String(tx.id)} className="flex justify-between items-center text-sm py-2 border-b last:border-0">
                    <div>
                      <span className="capitalize font-medium">{String(tx.type)}</span>
                      {tx.action_key && (
                        <span className="text-xs text-muted-foreground ml-2">{String(tx.action_key)}</span>
                      )}
                      {tx.mpesa_receipt && (
                        <p className="text-xs text-muted-foreground">{String(tx.mpesa_receipt)}</p>
                      )}
                    </div>
                    <span className={tx.type === 'spend' ? 'text-destructive font-medium' : 'text-green-600 font-medium'}>
                      {tx.type === 'spend' ? '-' : '+'}{String(tx.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <WalletTopUpDialog open={topUpOpen} onOpenChange={(open) => { setTopUpOpen(open); if (!open) void refresh(); }} />
    </AppLayout>
  );
}
