/**
 * Bunifu brand — navy + orange + white (formal campus product).
 *
 * Navy = primary structure / trust / default actions
 * Orange = convert + credits only (navy label on orange fills)
 * White / ambient = surfaces
 * Type: Inter
 */
export const BRAND = {
  name: "Bunifu",
  tagline: "Your campus, your craft, your career",
  shortTagline: "Where learning meets opportunity",
  shortDescription:
    "The university platform for learning, collaboration, and careers.",
  domain: "https://bunifu.world",
  founders: {
    founderCto: "Alfred Mulige",
    cofounder: "Arnold Byarugaba",
  },
  world:
    "Campus life for African universities — study, community, and careers in one platform.",
  colors: {
    blue: "#0F2744",
    blueDeep: "#0A1C33",
    blueSoft: "#E8EEF4",
    blueWash: "#D7E0EA",
    orange: "#F97316",
    /** Accent text / credit glyph — 5.2:1 on white */
    orangeDeep: "#C2410C",
    orangeSoft: "#FFF7ED",
    orangeWash: "#FFEDD5",
    ink: "#0F172A",
    muted: "#64748B",
    line: "#E2E8F0",
    paper: "#FFFFFF",
    ambient: "#F8FAFC",
    soft: "#F1F5F9",
    nearWhite: "#FFFFFF",
    success: "#166534",
    successSoft: "#DCFCE7",
    warning: "#92400E",
    warningSoft: "#FEF3C7",
    danger: "#B91C1C",
    dangerSoft: "#FEE2E2",
    sidebarText: "#F1F5F9",
    /** @deprecated prefer blue / orange / orangeSoft */
    forest: "#0F2744",
    forestHover: "#0A1C33",
    forestSoft: "#163A5F",
    forestDeep: "#071422",
    lime: "#F97316",
    limeBright: "#FB923C",
    limeWash: "#FFF7ED",
    softGreenGray: "#F1F5F9",
    paperWarm: "#F8FAFC",
    mutedPortal: "#64748B",
    mutedMarketing: "#64748B",
  },
} as const;

/**
 * Demo account metadata for QA / pitch walkthroughs.
 * Passwords are NOT shipped here — see demoAuth (gated, non-production).
 */
export const DEMO_ACCOUNTS = [
  {
    id: "student",
    label: "Demo Student",
    description: "Full student portal (Masomo, Ukumbi, Sifa, Ajira…)",
    email: "demo.student@bunifu.local",
    role: "student" as const,
    fullName: "Demo Student",
  },
  {
    id: "employer",
    label: "Demo Employer",
    description: "Employer portal + job posting flows",
    email: "demo.employer@bunifu.local",
    role: "employer" as const,
    fullName: "Demo Employer",
  },
  {
    id: "admin",
    label: "Demo Admin",
    description: "Admin console (real Auth only; no local bypass)",
    email: "demo.admin@bunifu.local",
    role: "admin" as const,
    fullName: "Demo Admin",
  },
] as const;

export type DemoAccount = (typeof DEMO_ACCOUNTS)[number];

export const isDemoEmail = (email?: string | null) =>
  !!email && DEMO_ACCOUNTS.some((a) => a.email.toLowerCase() === email.toLowerCase());

/** Domain photography — campus / learning / careers only. */
export const BRAND_IMAGES = {
  hero:
    "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1920&q=80",
  auth:
    "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1920&q=80",
  portalBackdrop:
    "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?auto=format&fit=crop&w=1600&q=60",
  ribbon:
    "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=1400&q=80",
} as const;
