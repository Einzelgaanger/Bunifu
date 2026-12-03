import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { signInWithGoogle } from "@/lib/nativeAuth";
import { ArrowLeft, GraduationCap, Shield } from "lucide-react";
import { BRAND, BRAND_IMAGES } from "@/lib/brand";
import { BunifuMark } from "@/components/brand/BunifuMark";

/** Auth stack: photo → warm charcoal/orange shade → brand left → solid white card */
const Login = () => {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleGoogleAuth = async () => {
    setLoading(true);
    try {
      const { error } = await signInWithGoogle();
      if (error) throw error;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to authenticate with Google.";
      toast({ title: "Error", description: message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 overflow-y-auto overflow-x-clip bg-[#111827]">
      <img
        src={BRAND_IMAGES.auth}
        alt=""
        className="absolute inset-0 h-full w-full object-cover object-[center_30%]"
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(105deg, rgba(15,23,42,0.92) 0%, rgba(29,78,216,0.55) 42%, rgba(249,115,22,0.32) 68%, rgba(17,24,39,0.55) 100%)",
        }}
      />

      <div className="relative z-10 flex min-h-full flex-col justify-center px-4 py-10 sm:px-8 lg:px-12">
        <div className="mx-auto grid w-full max-w-6xl gap-10 lg:grid-cols-2 lg:items-center">
          <div className="text-white">
            <div className="mb-6 flex items-center gap-3">
              <BunifuMark className="h-12 w-12" />
              <div>
                <p className="font-display text-2xl font-bold tracking-tight">{BRAND.name}</p>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#F97316]">
                  {BRAND.tagline}
                </p>
              </div>
            </div>
            <h1 className="font-display max-w-[14ch] text-3xl font-bold leading-tight tracking-tight text-[#FFFFFF] sm:text-4xl">
              Sign in to your campus
            </h1>
            <p className="mt-3 max-w-[36ch] text-[15px] leading-relaxed text-white/75">
              Use your official school email. Verification keeps classes, jobs, and achievements trusted.
            </p>
          </div>

          <div className="w-full max-w-md justify-self-center lg:justify-self-end">
            <div className="rounded-2xl bg-white p-6 sm:p-8 shadow-[0_24px_64px_rgba(0,0,0,0.35)]">
              <h2 className="font-display text-xl font-bold text-[#111827]">
                Welcome to {BRAND.name}
              </h2>
              <p className="mt-1 text-sm font-medium text-[#6B7280]">
                Continue with Google using your school email
              </p>

              <div className="mt-5 rounded-lg border border-[rgba(240,196,25,0.4)] bg-[#FFF8E0] p-3.5">
                <div className="flex items-start gap-3">
                  <GraduationCap className="mt-0.5 h-5 w-5 shrink-0 text-[#8A6A00]" strokeWidth={1.75} />
                  <div>
                    <p className="text-sm font-semibold text-[#8A6A00]">Use your school email</p>
                    <p className="mt-1 text-xs font-medium text-[#8A6A00]/90">
                      Sign in with an address like student@university.edu so we can verify class access.
                    </p>
                  </div>
                </div>
              </div>

              <Button
                type="button"
                className="btn-primary mt-5 h-12 w-full rounded-2xl"
                onClick={handleGoogleAuth}
                disabled={loading}
              >
                {loading ? "Signing in..." : "Continue with Google"}
              </Button>

              <div className="mt-4 rounded-lg border border-[rgba(249,115,22,0.55)] bg-[#FFF7ED] p-3.5">
                <div className="flex items-start gap-3">
                  <Shield className="mt-0.5 h-5 w-5 shrink-0 text-[#EA580C]" strokeWidth={1.75} />
                  <div>
                    <p className="text-sm font-semibold text-[#111827]">Your privacy matters</p>
                    <p className="mt-1 text-xs font-medium text-[#EA580C]">
                      School email is used for verification only and is not sold to third parties.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <Link
                  to="/"
                  className="inline-flex items-center text-sm font-semibold text-[#6B7280] hover:text-[#111827]"
                >
                  <ArrowLeft className="mr-1 h-4 w-4" />
                  Back to homepage
                </Link>
                <Link
                  to="/demo"
                  className="text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8]"
                >
                  Use demo login →
                </Link>
              </div>
            </div>

            <p className="mt-4 text-center text-[11px] font-medium text-white/60">
              By signing in, you agree to our Terms of Service and Privacy Policy
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
