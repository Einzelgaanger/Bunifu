import type { User } from "@supabase/supabase-js";
import { DEMO_ACCOUNTS, type DemoAccount } from "@/lib/brand";

export const DEMO_SESSION_KEY = "bunifu_demo_account";

/** Stable synthetic UUIDs for local-only demo sessions (not in auth.users). */
export const DEMO_USER_IDS: Record<DemoAccount["id"], string> = {
  student: "00000000-0000-4000-a000-000000000001",
  employer: "00000000-0000-4000-a000-000000000002",
  admin: "00000000-0000-4000-a000-000000000003",
};

export function getLocalDemoAccount(): DemoAccount | null {
  if (typeof window === "undefined") return null;
  const id = sessionStorage.getItem(DEMO_SESSION_KEY);
  if (!id) return null;
  return DEMO_ACCOUNTS.find((a) => a.id === id) ?? null;
}

export function setLocalDemoSession(accountId: DemoAccount["id"]) {
  sessionStorage.setItem(DEMO_SESSION_KEY, accountId);
}

export function clearLocalDemoSession() {
  sessionStorage.removeItem(DEMO_SESSION_KEY);
}

export function makeDemoUser(account: DemoAccount): User {
  const now = new Date().toISOString();
  return {
    id: DEMO_USER_IDS[account.id],
    app_metadata: { provider: "demo", providers: ["demo"] },
    user_metadata: {
      full_name: account.fullName,
      role: account.role,
      is_demo: true,
    },
    aud: "authenticated",
    confirmation_sent_at: now,
    recovery_sent_at: undefined,
    email_change_sent_at: undefined,
    new_email: undefined,
    invited_at: undefined,
    action_link: undefined,
    email: account.email,
    phone: "",
    created_at: now,
    confirmed_at: now,
    email_confirmed_at: now,
    phone_confirmed_at: undefined,
    last_sign_in_at: now,
    role: "authenticated",
    updated_at: now,
    identities: [],
    is_anonymous: false,
    factors: undefined,
  } as User;
}

export function buildDemoProfile(account: DemoAccount) {
  return {
    id: DEMO_USER_IDS[account.id],
    user_id: DEMO_USER_IDS[account.id],
    email: account.email,
    full_name: account.fullName,
    role: account.role,
    points: 420,
    rank: "silver",
    profile_completed: true,
    class_id: account.role === "student" ? "demo-class" : null,
    company_name: account.role === "employer" ? "Bunifu Demo Co" : null,
    company_role: account.role === "employer" ? "Talent Lead" : null,
    company_website: account.role === "employer" ? "https://bunifu.world" : null,
    classes:
      account.role === "student"
        ? {
            id: "demo-class",
            name: "Demo Cohort — Computer Science Y2",
            code: "DEMO-CS-Y2",
          }
        : null,
  };
}
