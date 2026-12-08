import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { Eye, EyeOff } from "lucide-react";
import { FocusLayout } from "@/components/layout/FocusLayout";
import { useLoginRateLimit } from "@/hooks/useRateLimit";

const RATE_LIMIT_MESSAGE = "Too many sign-in attempts. Please try again later.";

const MyLogin = () => {
  const navigate = useNavigate();
  const loginRateLimit = useLoginRateLimit();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    if (!loginRateLimit.recordRequest()) {
      setError(RATE_LIMIT_MESSAGE);
      setIsLoading(false);
      return;
    }
    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (authError) throw authError;
      if (data.user) navigate("/dashboard");
    } catch {
      setError("Email or password is wrong.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <FocusLayout panelTitle="Sign in" panelBody="Legacy email and password sign-in.">
      <h2 className="text-xl font-semibold text-[#0F172A]">Sign in</h2>
      <p className="mt-1 text-sm text-[#64748B]">Use your email and password.</p>

      <form onSubmit={handleLogin} className="mt-5 space-y-4" aria-describedby={error ? "mylogin-error" : undefined}>
        <div className="space-y-2">
          <Label htmlFor="email">Email *</Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            aria-invalid={!!error}
            className="border-[#64748B]"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password *</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              aria-invalid={!!error}
              className="border-[#64748B] pr-10"
            />
            <button
              type="button"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[#64748B] touch-target"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((v) => !v)}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {error ? (
          <p id="mylogin-error" role="alert" className="text-sm text-red-700">
            {error}
          </p>
        ) : null}

        <Button type="submit" className="w-full h-11" disabled={isLoading}>
          {isLoading ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </FocusLayout>
  );
};

export default MyLogin;
