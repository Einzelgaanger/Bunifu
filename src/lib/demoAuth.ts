import { supabase } from "@/integrations/supabase/client";
import { DEMO_ACCOUNTS, type DemoAccount } from "@/lib/brand";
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
  // Prefer existing auth users. Project currently errors on auth.users insert
  // ("Database error saving new user"), so we do not attempt signup here —
  // DemoLogin falls back to a local walkthrough session instead.
  const { data: signedIn, error: signInError } = await supabase.auth.signInWithPassword({
    email: account.email,
    password: account.password,
  });

  if (!signInError && signedIn.user) {
    return signedIn.user.id;
  }

  if (signInError) {
    console.warn("Supabase demo sign-in unavailable:", signInError.message);
  }
  return null;
}

/**
 * Prefer real Supabase auth. If project signup/login is broken, fall back to a
 * local-only demo session so pitch / QA walkthroughs still work.
 */
export async function loginAsDemo(accountId: DemoAccount["id"]): Promise<DemoLoginResult> {
  const account = DEMO_ACCOUNTS.find((a) => a.id === accountId);
  if (!account) throw new Error("Unknown demo account");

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
    console.warn("Supabase demo login failed, using local demo session:", err);
  }

  // Local walkthrough mode (no auth.users row)
  try {
    await supabase.auth.signOut();
  } catch {
    /* ignore */
  }
  setLocalDemoSession(account.id);

  // Notify AuthProvider immediately
  window.dispatchEvent(new CustomEvent("bunifu:demo-login", { detail: { accountId: account.id } }));

  return {
    account,
    userId: `local:${account.id}`,
    redirectTo: redirectFor(account),
    mode: "local",
  };
}
