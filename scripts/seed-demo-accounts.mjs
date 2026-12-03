/**
 * Seed Bunifu demo auth users + profiles (anon key).
 * Usage: node --env-file=.env scripts/seed-demo-accounts.mjs
 */
import { createClient } from "@supabase/supabase-js";

const DEMO_ACCOUNTS = [
  {
    id: "student",
    email: "demo.student@bunifu.local",
    password: "BunifuDemo2026!",
    role: "student",
    fullName: "Demo Student",
  },
  {
    id: "employer",
    email: "demo.employer@bunifu.local",
    password: "BunifuDemo2026!",
    role: "employer",
    fullName: "Demo Employer",
  },
  {
    id: "admin",
    email: "demo.admin@bunifu.local",
    password: "BunifuDemo2026!",
    role: "admin",
    fullName: "Demo Admin",
  },
];

const url = process.env.VITE_SUPABASE_URL;
const anon = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !anon) {
  console.error("Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY");
  process.exit(1);
}

const supabase = createClient(url, anon, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function ensureAccount(account) {
  console.log(`\n→ ${account.label || account.id} (${account.email})`);

  let userId = null;
  const signIn = await supabase.auth.signInWithPassword({
    email: account.email,
    password: account.password,
  });

  if (signIn.data.user) {
    userId = signIn.data.user.id;
    console.log("  signed in existing user");
  } else {
    const signUp = await supabase.auth.signUp({
      email: account.email,
      password: account.password,
      options: { data: { full_name: account.fullName, role: account.role, is_demo: true } },
    });
    if (signUp.error) {
      console.error("  signUp failed:", signUp.error.message);
      return false;
    }
    userId = signUp.data.user?.id ?? null;
    if (!signUp.data.session) {
      const retry = await supabase.auth.signInWithPassword({
        email: account.email,
        password: account.password,
      });
      if (retry.error) {
        console.error(
          "  created but cannot sign in (email confirmation may be required):",
          retry.error.message,
        );
        return false;
      }
      userId = retry.data.user.id;
    }
    console.log("  created user");
  }

  let classId = null;
  if (account.role === "student") {
    const { data: classes } = await supabase.from("classes").select("id").limit(1);
    classId = classes?.[0]?.id ?? null;
  }

  const { data: existing } = await supabase
    .from("profiles")
    .select("id")
    .eq("user_id", userId)
    .maybeSingle();

  const row = {
    user_id: userId,
    email: account.email,
    full_name: account.fullName,
    role: account.role,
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

  if (existing) {
    const { error } = await supabase.from("profiles").update(row).eq("user_id", userId);
    if (error) console.warn("  profile update:", error.message);
    else console.log("  profile updated");
  } else {
    const { error } = await supabase.from("profiles").insert(row);
    if (error) console.warn("  profile insert:", error.message);
    else console.log("  profile inserted");
  }

  await supabase.auth.signOut();
  return true;
}

let ok = 0;
for (const account of DEMO_ACCOUNTS) {
  if (await ensureAccount(account)) ok += 1;
}
console.log(`\nDone. ${ok}/${DEMO_ACCOUNTS.length} demo accounts ready.`);
console.log("Open /demo in the app for one-click login.");
