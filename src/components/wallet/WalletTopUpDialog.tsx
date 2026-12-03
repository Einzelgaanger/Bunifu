import { useState } from 'react';
import { Wallet, Plus, Loader2, Smartphone, History } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useWallet } from '@/hooks/useWallet';
import { topUpWithMpesa, fetchRecentTransactions, pollPaymentStatus } from '@/lib/walletService';

const QUICK_AMOUNTS = [50, 100, 200, 500];

export function WalletTopUpDialog({
  open,
  onOpenChange,
  requiredCredits,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  requiredCredits?: number;
}) {
  const { balance, refresh } = useWallet();
  const { toast } = useToast();
  const [amount, setAmount] = useState('100');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [polling, setPolling] = useState(false);
  const [pollStatus, setPollStatus] = useState('');
  const [transactions, setTransactions] = useState<Array<Record<string, unknown>>>([]);
  const [showHistory, setShowHistory] = useState(false);

  const handleTopUp = async () => {
    const amountKes = Number(amount);
    if (!amountKes || amountKes < 10) {
      toast({ title: 'Invalid amount', description: 'Minimum top-up is KES 10.', variant: 'destructive' });
      return;
    }
    if (!phone.trim()) {
      toast({ title: 'Phone required', description: 'Enter your M-Pesa number.', variant: 'destructive' });
      return;
    }

    setLoading(true);
    try {
      const result = await topUpWithMpesa(amountKes, phone.trim());
      if (!result.success) {
        toast({ title: 'Top-up failed', description: result.error ?? 'Please try again.', variant: 'destructive' });
        return;
      }

      toast({
        title: result.sandbox ? 'Credits added (sandbox)' : 'STK push sent',
        description: result.message ?? 'Check your phone for the M-Pesa prompt.',
      });

      if (!result.sandbox && result.payment_intent_id) {
        setPolling(true);
        setPollStatus('Waiting for M-Pesa confirmation...');
        const pollResult = await pollPaymentStatus(
          result.payment_intent_id,
          (status) => setPollStatus(`Payment status: ${status}`),
        );
        setPolling(false);
        setPollStatus('');
        if (pollResult.status === 'completed') {
          toast({ title: 'Payment successful', description: 'Credits added to your wallet.' });
        } else if (pollResult.status !== 'timeout') {
          toast({ title: 'Payment issue', description: `Status: ${pollResult.status}`, variant: 'destructive' });
        } else {
          toast({ title: 'Payment pending', description: 'Check your transaction history shortly.' });
        }
      }

      await refresh();
      onOpenChange(false);
    } finally {
      setLoading(false);
    }
  };

  const loadHistory = async () => {
    const txs = await fetchRecentTransactions(8);
    setTransactions(txs);
    setShowHistory(true);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wallet className="h-5 w-5 text-primary" />
            Bunifu Credits
          </DialogTitle>
          <DialogDescription>
            1 credit = 1 KES. Load via M-Pesa and spend on premium features.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg bg-muted/50 p-4 text-center">
          <p className="text-sm text-muted-foreground">Current balance</p>
          <p className="text-3xl font-bold text-primary">{balance} credits</p>
          {requiredCredits && balance < requiredCredits && (
            <p className="text-sm text-destructive mt-1">
              You need {requiredCredits - balance} more credits for this action
            </p>
          )}
        </div>

        {!showHistory ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Amount (KES)</Label>
              <Input
                type="number"
                min={10}
                max={150000}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="text-base"
              />
              <div className="flex flex-wrap gap-2">
                {QUICK_AMOUNTS.map((a) => (
                  <Button key={a} type="button" variant="outline" size="sm" className="min-h-11 min-w-[4.5rem]" onClick={() => setAmount(String(a))}>
                    KES {a}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-1">
                <Smartphone className="h-4 w-4" /> M-Pesa Number
              </Label>
              <Input
                placeholder="07XX XXX XXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="text-base"
                inputMode="tel"
                autoComplete="tel"
              />
            </div>

            <Button className="w-full min-h-11" onClick={handleTopUp} disabled={loading || polling}>
              {loading || polling ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
              {polling ? 'Confirming payment...' : 'Load Credits via M-Pesa'}
            </Button>
            {pollStatus && (
              <p className="text-xs text-center text-muted-foreground">{pollStatus}</p>
            )}

            <Button variant="ghost" className="w-full text-sm" onClick={loadHistory}>
              <History className="h-4 w-4 mr-2" /> View transaction history
            </Button>
          </div>
        ) : (
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {transactions.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No transactions yet</p>
            ) : (
              transactions.map((tx) => (
                <div key={String(tx.id)} className="flex justify-between text-sm border-b py-2">
                  <span className="capitalize">{String(tx.type)}</span>
                  <span className={tx.type === 'spend' ? 'text-destructive' : 'text-green-600'}>
                    {tx.type === 'spend' ? '-' : '+'}{String(tx.amount)}
                  </span>
                </div>
              ))
            )}
            <Button variant="ghost" size="sm" className="w-full" onClick={() => setShowHistory(false)}>
              Back to top-up
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function WalletBadge({ onClick }: { onClick?: () => void }) {
  const { balance, loading } = useWallet();

  return (
    <button
      type="button"
      onClick={onClick}
      className="touch-target flex items-center gap-1.5 rounded-full border bg-background px-3 py-2 text-sm font-medium hover:bg-muted transition-colors"
    >
      <Wallet className="h-4 w-4 text-primary" />
      {loading ? '...' : `${balance}`}
      <Badge variant="secondary" className="text-[10px] px-1.5 py-0">credits</Badge>
    </button>
  );
}

export function PremiumCostLabel({ actionKey }: { actionKey: string }) {
  const { getCost } = useWallet();
  const cost = getCost(actionKey);
  if (cost === 0) return null;
  return (
    <span className="text-xs text-muted-foreground">
      Costs <strong className="text-primary">{cost} credits</strong>
    </span>
  );
}
