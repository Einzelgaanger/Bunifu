import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { Building2, Eye, EyeOff } from "lucide-react";
import { FocusLayout } from "@/components/layout/FocusLayout";
import { useLoginRateLimit } from "@/hooks/useRateLimit";

const RATE_LIMIT_MESSAGE = "Too many sign-in attempts. Please try again later.";

const SchoolAdminLogin = () => {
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

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role, university_id, full_name")
        .eq("user_id", data.user!.id)
        .single();

      if (profileError) throw profileError;

      if (profile.role === "super_admin") {
        navigate("/admin");
        return;
      }

      if (profile.role === "admin" && profile.university_id) {
        navigate("/school-admin");
        return;
      }

      await supabase.auth.signOut();
      setError("This login is for school admins only.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to sign in.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <FocusLayout
      panelTitle="School admin"
      panelBody="Manage invite codes and campus membership for your school."
    >
      <h2 className="text-xl font-semibold text-[#0F172A] flex items-center gap-2">
        <Building2 className="h-5 w-5 text-[#F97316]" />
        Sign in
      </h2>
      <p className="mt-1 text-sm text-[#64748B]">
        Use the email and temporary password from your system admin.
      </p>

      <form onSubmit={handleLogin} className="mt-5 space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email *</Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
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
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        ) : null}

        <Button type="submit" className="w-full h-11" disabled={isLoading}>
          {isLoading ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <p className="mt-4 text-sm text-[#64748B]">
        System admin?{" "}
        <Link to="/admin/login" className="font-semibold text-[#0F2744] hover:underline">
          Sign in here
        </Link>
      </p>
    </FocusLayout>
  );
};

export default SchoolAdminLogin;
