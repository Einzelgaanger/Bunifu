import { supabase } from "@/integrations/supabase/client";
import { DEMO_ACCOUNTS, type DemoAccount } from "@/lib/brand";
import { isDemoAdminAllowed, isDemoModeAllowed } from "@/lib/demoGate";
import {
  clearLocalDemoSession,
  setLocalDemoSession,
} from "@/lib/demoSession";

export type DemoLoginResult = {
  account: DemoAccount;
  userId: string;
  redirectTo: string;
  mode: "supabase" | "local";
};

/**
 * Demo Auth passwords come from env only (never hardcoded).
 * Set VITE_DEMO_PASSWORD locally/staging when VITE_ENABLE_DEMO=true.
 */
function getDemoPassword(): string {
  const password = import.meta.env.VITE_DEMO_PASSWORD as string | undefined;
  if (!password) {
    throw new Error("VITE_DEMO_PASSWORD is not set — demo Auth login unavailable.");
  }
  return password;
}

async function ensureProfile(account: DemoAccount, userId: string) {
  const { data: existing } = await supabase
    .from("profiles")
    .select("id, role, class_id")
    .eq("user_id", userId)
    .maybeSingle();

  let classId: string | null = existing?.class_id ?? null;

  if (account.role === "student" && !classId) {
    const { data: classes } = await supabase.from("classes").select("id").limit(1);
    classId = classes?.[0]?.id ?? null;
  }

  const base = {
    user_id: userId,
    email: account.email,
    full_name: account.fullName,
    role: account.role as "student" | "employer" | "admin",
    profile_completed: true,
    ...(account.role === "employer"
      ? {
          company_name: "Bunifu Demo Co",
          company_role: "Talent Lead",
          company_website: "https://bunifu.world",
        }
      : {}),
    ...(classId ? { class_id: classId } : {}),
  };

  if (!existing) {
    const { error } = await supabase.from("profiles").insert(base as never);
    if (error) throw error;
    return;
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: account.fullName,
      email: account.email,
      role: account.role as "student" | "employer" | "admin",
      profile_completed: true,
      ...(account.role === "employer"
        ? {
            company_name: "Bunifu Demo Co",
            company_role: "Talent Lead",
            company_website: "https://bunifu.world",
          }
        : {}),
      ...(classId && !existing.class_id ? { class_id: classId } : {}),
    } as never)
    .eq("user_id", userId);

  if (error) {
    console.warn("Demo profile update warning:", error.message);
  }
}

function redirectFor(account: DemoAccount) {
  if (account.role === "employer") return "/employer-portal";
  if (account.role === "admin") return "/admin";
  return "/dashboard";
}

async function trySupabaseDemoLogin(account: DemoAccount): Promise<string | null> {
  let password: string;
  try {
    password = getDemoPassword();
  } catch {
    return null;
  }
  const { data: signedIn, error: signInError } = await supabase.auth.signInWithPassword({
    email: account.email,
    password,
  });

  if (!signInError && signedIn.user) {
    return signedIn.user.id;
  }

  const { data: signedUp, error: signUpError } = await supabase.auth.signUp({
    email: account.email,
    password,
    options: {
      data: {
        full_name: account.fullName,
        role: account.role,
        is_demo: true,
      },
    },
  });

  if (!signUpError && signedUp.user) {
    if (signedUp.session) return signedUp.user.id;

    const retry = await supabase.auth.signInWithPassword({
      email: account.email,
      password,
    });
    if (!retry.error && retry.data.user) return retry.data.user.id;
  }

  if (signInError) {
    console.warn("Supabase demo sign-in unavailable:", signInError.message);
  }
  if (signUpError) {
    console.warn("Supabase demo sign-up unavailable:", signUpError.message);
  }
  return null;
}

/**
 * Prefer real Supabase auth. Local synthetic sessions are for non-production
 * student/employer walkthroughs only — never for admin.
 */
export async function loginAsDemo(accountId: DemoAccount["id"]): Promise<DemoLoginResult> {
  if (!isDemoModeAllowed()) {
    throw new Error("Demo logins are disabled in this environment.");
  }

  const account = DEMO_ACCOUNTS.find((a) => a.id === accountId);
  if (!account) throw new Error("Unknown demo account");

  if (account.role === "admin" && !isDemoAdminAllowed()) {
    // Allow real Supabase admin demo user only — no local bypass
    const userId = await trySupabaseDemoLogin(account);
    if (!userId) {
      throw new Error(
        "Demo admin requires a real Auth user. Local admin walkthrough is disabled.",
      );
    }
    clearLocalDemoSession();
    try {
      await ensureProfile(account, userId);
    } catch (err) {
      console.warn("Demo profile ensure skipped:", err);
    }
    return { account, userId, redirectTo: redirectFor(account), mode: "supabase" };
  }

  try {
    const userId = await trySupabaseDemoLogin(account);
    if (userId) {
      clearLocalDemoSession();
      try {
        await ensureProfile(account, userId);
      } catch (err) {
        console.warn("Demo profile ensure skipped:", err);
      }
      return { account, userId, redirectTo: redirectFor(account), mode: "supabase" };
    }
  } catch (err) {
    console.warn("Supabase demo login failed:", err);
  }

  if (account.role === "admin") {
    throw new Error("Local demo admin is not allowed.");
  }

  try {
    await supabase.auth.signOut();
  } catch {
    /* ignore */
  }
  setLocalDemoSession(account.id);
  window.dispatchEvent(new CustomEvent("bunifu:demo-login", { detail: { accountId: account.id } }));

  return {
    account,
    userId: `local:${account.id}`,
    redirectTo: redirectFor(account),
    mode: "local",
  };
}

export function listVisibleDemoAccounts(): DemoAccount[] {
  if (!isDemoModeAllowed()) return [];
  return DEMO_ACCOUNTS.filter((a) => a.role !== "admin" || isDemoAdminAllowed());
}
