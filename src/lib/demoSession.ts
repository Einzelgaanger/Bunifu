import type { User } from "@supabase/supabase-js";
import { DEMO_ACCOUNTS, type DemoAccount } from "@/lib/brand";
import { isDemoModeAllowed } from "@/lib/demoGate";

export const DEMO_SESSION_KEY = "bunifu_demo_account";

/** Stable synthetic UUIDs for local-only demo sessions (not in auth.users). */
export const DEMO_USER_IDS: Record<DemoAccount["id"], string> = {
  student: "00000000-0000-4000-a000-000000000001",
  employer: "00000000-0000-4000-a000-000000000002",
  admin: "00000000-0000-4000-a000-000000000003",
};

export function getLocalDemoAccount(): DemoAccount | null {
  if (typeof window === "undefined") return null;
  if (!isDemoModeAllowed()) {
    sessionStorage.removeItem(DEMO_SESSION_KEY);
    return null;
  }
  const id = sessionStorage.getItem(DEMO_SESSION_KEY);
  if (!id) return null;
  const account = DEMO_ACCOUNTS.find((a) => a.id === id) ?? null;
  // Never restore local admin demo sessions
  if (account?.role === "admin") {
    sessionStorage.removeItem(DEMO_SESSION_KEY);
    return null;
  }
  return account;
}

export function setLocalDemoSession(accountId: DemoAccount["id"]) {
  if (!isDemoModeAllowed()) return;
  if (accountId === "admin") return;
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

/** Stable fake FKs so university-scoped pages can render without DB rows. */
export const DEMO_UNIVERSITY_ID = "00000000-0000-4000-b000-000000000001";
export const DEMO_COUNTRY_ID = "00000000-0000-4000-b000-000000000002";

export function buildDemoProfile(account: DemoAccount) {
  const isStudent = account.role === "student";
  const verifiedAt = new Date().toISOString();
  return {
    id: DEMO_USER_IDS[account.id],
    user_id: DEMO_USER_IDS[account.id],
    email: account.email,
    full_name: account.fullName,
    role: account.role,
    points: isStudent ? 420 : 120,
    rank: isStudent ? "silver" : "bronze",
    profile_completed: true,
    class_id: isStudent ? "demo-class" : null,
    university_id: DEMO_UNIVERSITY_ID,
    campus_verified: true,
    campus_verification_method: "admin",
    campus_verified_at: verifiedAt,
    country_id: DEMO_COUNTRY_ID,
    course_id: isStudent ? "demo-course" : null,
    year: isStudent ? 2 : null,
    semester: isStudent ? 1 : null,
    graduation_year: isStudent ? 2028 : null,
    // Realistic CS Y2 signals so Maarifa scores ~55–70 with clear gaps
    skills: isStudent
      ? ["Python", "JavaScript", "HTML/CSS", "Git", "SQL"]
      : null,
    soft_skills: isStudent ? ["Teamwork", "Communication"] : null,
    career_interests: isStudent
      ? "Software engineering internship in fintech"
      : null,
    industry_preferences: isStudent ? ["Fintech"] : null,
    about_me: isStudent
      ? "Second-year CS student. I build small web apps and want a backend internship."
      : null,
    work_experience: isStudent
      ? [{ title: "Campus coding club volunteer", org: "Demo CS Society", year: 2025 }]
      : null,
    certifications: null,
    portfolio_url: null,
    linkedin_url: isStudent ? "https://linkedin.com/in/demo-bunifu-student" : null,
    github_url: isStudent ? "https://github.com/bunifu-demo-student" : null,
    company_name: account.role === "employer" ? "Bunifu Demo Co" : null,
    company_role: account.role === "employer" ? "Talent Lead" : null,
    company_website: account.role === "employer" ? "https://bunifu.world" : null,
    universities: {
      name: "Bunifu Demo University",
      countries: { name: "Kenya" },
    },
    courses: isStudent ? { name: "Computer Science" } : null,
    classes:
      isStudent
        ? {
            id: "demo-class",
            name: "Demo Cohort — Computer Science Y2",
            code: "DEMO-CS-Y2",
            university_id: DEMO_UNIVERSITY_ID,
          }
        : null,
  };
}
