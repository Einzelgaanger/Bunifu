import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Briefcase, GraduationCap, Shield } from "lucide-react";
import { BRAND, type DemoAccount } from "@/lib/brand";
import { isDemoModeAllowed } from "@/lib/demoGate";
import { listVisibleDemoAccounts, loginAsDemo } from "@/lib/demoAuth";
import { FocusLayout } from "@/components/layout/FocusLayout";
import { ChoiceCard } from "@/components/shared/ChoiceCard";
import { toast } from "sonner";

const icons = {
  student: GraduationCap,
  employer: Briefcase,
  admin: Shield,
} as const;

const DemoLogin = () => {
  const navigate = useNavigate();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<DemoAccount[]>([]);

  useEffect(() => {
    setAccounts(listVisibleDemoAccounts());
  }, []);

  if (!isDemoModeAllowed()) {
    return <Navigate to="/login" replace />;
  }

  const handleDemo = async (id: DemoAccount["id"]) => {
    setLoadingId(id);
    setError(null);
    try {
      const result = await loginAsDemo(id);
      toast.success(`Signed in as ${result.account.label}`);
      navigate(result.redirectTo, { replace: true });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to sign in to demo account.";
      setError(message);
      toast.error(message);
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <FocusLayout
      panelTitle="Try a demo"
      panelBody={`Explore ${BRAND.name} as a student or employer. Demo access is disabled in production unless explicitly enabled.`}
    >
      <h2 className="text-xl font-semibold text-[#0F172A]">Demo logins</h2>
      <p className="mt-1 text-sm text-[#64748B]">
        Pick a role to walk through the product.
      </p>

      <div className="mt-5 grid gap-3">
        {accounts.map((account) => {
          const Icon = icons[account.id];
          const busy = loadingId === account.id;
          return (
            <ChoiceCard
              key={account.id}
              title={busy ? `${account.label}…` : account.label}
              description={account.description}
              icon={<Icon className="h-5 w-5" strokeWidth={1.75} />}
              disabled={!!loadingId}
              onClick={() => handleDemo(account.id)}
            />
          );
        })}
      </div>

      {error ? <p className="mt-4 text-sm text-destructive">{error}</p> : null}
    </FocusLayout>
  );
};

export default DemoLogin;
