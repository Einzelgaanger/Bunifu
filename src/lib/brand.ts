/**
 * Bunifu brand — blue + orange + white (heritage campus identity).
 *
 * Blue = primary structure / trust
 * Orange = energy / CTAs / accent
 * White = surfaces
 * Display type: Fredoka
 */
export const BRAND = {
  name: "Bunifu",
  tagline: "Your campus, your craft, your career",
  shortTagline: "Where learning meets creativity",
  shortDescription:
    "The university platform for learning, collaboration, and careers.",
  domain: "https://bunifu.world",
  founders: {
    founderCto: "Alfred Mulige",
    cofounder: "Arnold Byarugaba",
  },
  world:
    "Campus life for African universities — study, community, and careers in one creative OS.",
  colors: {
    blue: "#2563EB",
    blueDeep: "#1D4ED8",
    blueSoft: "#EFF6FF",
    blueWash: "#DBEAFE",
    orange: "#F97316",
    orangeDeep: "#EA580C",
    orangeSoft: "#FFF7ED",
    orangeWash: "#FFEDD5",
    ink: "#111827",
    muted: "#6B7280",
    line: "#E5E7EB",
    paper: "#FFFFFF",
    ambient: "#F8FAFC",
    soft: "#F1F5F9",
    nearWhite: "#FFFFFF",
    /** legacy aliases used across CSS/components */
    forest: "#2563EB",
    forestHover: "#1D4ED8",
    forestSoft: "#1E40AF",
    forestDeep: "#1E3A8A",
    lime: "#F97316",
    limeBright: "#FB923C",
    limeWash: "#FFF7ED",
    gold: "#F59E0B",
    goldWash: "#FEF3C7",
    goldText: "#92400E",
    softGreenGray: "#F1F5F9",
    paperWarm: "#FFFBF7",
    mutedPortal: "#6B7280",
    mutedMarketing: "#6B7280",
    sidebarText: "#F3F4F6",
  },
} as const;

/** Demo accounts for QA / pitch walkthroughs (password auth). */
export const DEMO_ACCOUNTS = [
  {
    id: "student",
    label: "Demo Student",
    description: "Full student portal (Masomo, Ukumbi, Sifa, Ajira…)",
    email: "demo.student@bunifu.local",
    password: "BunifuDemo2026!",
    role: "student" as const,
    fullName: "Demo Student",
  },
  {
    id: "employer",
    label: "Demo Employer",
    description: "Employer portal + job posting flows",
    email: "demo.employer@bunifu.local",
    password: "BunifuDemo2026!",
    role: "employer" as const,
    fullName: "Demo Employer",
  },
  {
    id: "admin",
    label: "Demo Admin",
    description: "Admin console access",
    email: "demo.admin@bunifu.local",
    password: "BunifuDemo2026!",
    role: "admin" as const,
    fullName: "Demo Admin",
  },
] as const;

export type DemoAccount = (typeof DEMO_ACCOUNTS)[number];

export const isDemoEmail = (email?: string | null) =>
  !!email && DEMO_ACCOUNTS.some((a) => a.email.toLowerCase() === email.toLowerCase());

/**
 * Domain photography — campus / learning / careers only.
 */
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
