import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Briefcase, GraduationCap, Shield, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { DEMO_ACCOUNTS, BRAND } from "@/lib/brand";
import { loginAsDemo } from "@/lib/demoAuth";
import { BunifuMark } from "@/components/brand/BunifuMark";

const icons = {
  student: GraduationCap,
  employer: Briefcase,
  admin: Shield,
} as const;

const DemoLogin = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const handleDemo = async (id: (typeof DEMO_ACCOUNTS)[number]["id"]) => {
    setLoadingId(id);
    try {
      const result = await loginAsDemo(id);
      toast({
        title: `Signed in as ${result.account.label}`,
        description:
          result.mode === "local"
            ? `${result.account.description} (local walkthrough mode)`
            : result.account.description,
      });
      navigate(result.redirectTo, { replace: true });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to sign in to demo account.";
      toast({ title: "Demo login failed", description: message, variant: "destructive" });
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="fixed inset-0 overflow-y-auto bg-[#F8FAFC]">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 80% 50% at 10% -10%, rgba(15,39,68,0.12), transparent), radial-gradient(ellipse 60% 40% at 90% 0%, rgba(249,115,22,0.10), transparent)",
        }}
      />

      <div className="relative z-10 mx-auto flex min-h-full max-w-3xl flex-col justify-center px-4 py-12 sm:px-6">
        <div className="mb-8 flex items-center gap-3">
          <BunifuMark className="h-10 w-10" />
          <div>
            <p className="text-xl font-semibold tracking-tight text-[#0F172A]">
              {BRAND.name}
            </p>
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#64748B]">
              Demo access
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-6 shadow-sm sm:p-8">
          <p className="mb-2 text-xs font-medium uppercase tracking-[0.12em] text-[#0F2744]">
            Pitch &amp; QA
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A] sm:text-3xl">
            Demo logins
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#64748B]">
            Sign in as student, employer, or admin for walkthroughs.
            Password for all accounts: <span className="font-mono text-[#0F172A]">BunifuDemo2026!</span>
          </p>

          <div className="mt-6 grid gap-3">
            {DEMO_ACCOUNTS.map((account) => {
              const Icon = icons[account.id];
              const busy = loadingId === account.id;
              return (
                <button
                  key={account.id}
                  type="button"
                  disabled={!!loadingId}
                  onClick={() => handleDemo(account.id)}
                  className="group flex w-full items-start gap-4 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-left transition hover:border-[#0F2744]/35 hover:bg-[#E8EEF4] disabled:opacity-60"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#0F2744] text-white group-hover:bg-[#0A1C33]">
                    <Icon className="h-5 w-5" strokeWidth={1.75} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-base font-semibold text-[#0F172A]">
                        {account.label}
                      </span>
                      <span className="text-xs font-medium text-[#F97316]">
                        {busy ? "Signing in…" : "Continue"}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-sm text-[#6B7280]">
                      {account.description}
                    </span>
                    <span className="mt-1 block font-mono text-[11px] text-[#94A3B8]">
                      {account.email}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[#E5E7EB] pt-5">
            <Button asChild variant="outline" className="rounded-xl">
              <Link to="/login">
                <ArrowLeft className="mr-1 h-4 w-4" />
                School Google login
              </Link>
            </Button>
            <Button asChild variant="ghost" className="rounded-xl text-[#6B7280]">
              <Link to="/">Back to homepage</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DemoLogin;
