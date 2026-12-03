import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Briefcase, GraduationCap, Shield, ArrowLeft, Sparkles } from "lucide-react";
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
            "radial-gradient(ellipse 80% 50% at 10% -10%, rgba(37,99,235,0.18), transparent), radial-gradient(ellipse 60% 40% at 90% 0%, rgba(249,115,22,0.16), transparent)",
        }}
      />

      <div className="relative z-10 mx-auto flex min-h-full max-w-3xl flex-col justify-center px-4 py-12 sm:px-6">
        <div className="mb-8 flex items-center gap-3">
          <BunifuMark className="h-11 w-11" />
          <div>
            <p className="font-display text-2xl font-bold tracking-tight text-[#111827]">
              {BRAND.name}
            </p>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#F97316]">
              Demo walkthrough
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#2563EB]">
            <Sparkles className="h-3.5 w-3.5" />
            Pitch & QA access
          </div>
          <h1 className="font-display text-2xl font-bold text-[#111827] sm:text-3xl">
            One-click demo logins
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#6B7280]">
            Jump into student, employer, or admin views with pre-seeded Bunifu demo accounts.
            Password for all: <span className="font-mono text-[#111827]">BunifuDemo2026!</span>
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
                  className="group flex w-full items-start gap-4 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-4 text-left transition hover:border-[#2563EB]/40 hover:bg-[#EFF6FF] disabled:opacity-60"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white group-hover:bg-[#1D4ED8]">
                    <Icon className="h-5 w-5" strokeWidth={2} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-display text-base font-bold text-[#111827]">
                        {account.label}
                      </span>
                      <span className="text-xs font-semibold text-[#F97316]">
                        {busy ? "Signing in…" : "Enter →"}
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
