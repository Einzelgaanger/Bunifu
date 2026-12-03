# REORG_INVENTORY.md — Phase 0 Discovery Report

**Project:** Bunifu  
**Scan date:** 2026-08-28  
**Scope:** Full repository scan excluding `.git/`, `node_modules/`, `dist/`, `build/`, `dev-dist/`, `venv/`, `.venv/`, `__pycache__/`

---

## Executive Summary

Bunifu is a **React + Vite + TypeScript** full-stack web/mobile app (Capacitor PWA + Android/iOS shells, Supabase backend). It is **not** a Python monolith — the canonical template from the master prompt must be **adapted** for a JS/TS frontend + Supabase edge functions layout.

| Metric | Value |
|--------|-------|
| Total files on disk (excl. ignored dirs) | **691** |
| Git-tracked files | **273** |
| Untracked files on disk | **~418** (mostly Capacitor sync copies under `android/` and `ios/`) |
| Root `README.md` | **Missing** |
| Frontend test suite | **None** (only Capacitor boilerplate Java test) |
| Production entry points | `index.html` → `src/main.tsx` → `src/App.tsx`; Supabase functions under `supabase/functions/` |

**Overall assessment:** The **application source (`src/`) is reasonably organized** (components, pages, hooks, lib, integrations). Clutter is concentrated at the **repo root** (debug scripts, SQL patches, stray assets), **misplaced documentation**, **duplicate Capacitor build artifacts**, and **several unreferenced/orphan source files**.

---

## 1. File Count by Extension

### All files on disk (691 total)

| Extension | Count | Notes |
|-----------|------:|-------|
| `.js` | 193 | Mostly Vite build output copied into `android/`/`ios/` via Capacitor sync |
| `.tsx` | 165 | React components & pages |
| `.png` | 134 | Icons, characters, marketing, native splash/launcher |
| `.ts` | 57 | Lib, hooks, Supabase edge functions, config |
| `.json` | 18 | Manifest, i18n, package, Capacitor config |
| `.xml` | 17 | Android resources |
| `.svg` | 12 | Logos, marks, favicons |
| `.mp4` | 9 | Marketing video (triplicated across public + native copies) |
| `.html` | 9 | `index.html`, test pages, placeholders |
| `.gradle` | 8 | Android build |
| `.md` | 7 | Docs (scattered) |
| `.ico` | 6 | Favicons |
| `.txt` | 6 | robots, demo notes |
| `.css` | 5 | Global + marketing styles |
| `.gitignore` | 5 | Root + platform folders |
| `.sql` | 4 | Supabase migrations + root patch |
| `.java` | 3 | Android tests |
| `.swift` | 3 | iOS app |
| `.mjs` | 2 | Icon/asset generation scripts |
| `.toml` | 2 | Supabase + Netlify |
| `.tsbuildinfo` | 2 | TypeScript cache (gitignored) |
| `.lock` / `.lockb` | 2 | **Both** `bun.lock` and `bun.lockb` present |
| `.env` / `.example` | 2 | Real secrets + example |
| Other | 12 | `.storyboard`, `.plist`, `.jar`, `.bat`, `.pro`, etc. |

### Git-tracked only (273 total)

| Extension | Count |
|-----------|------:|
| `.tsx` | 150 |
| `.ts` | 42 |
| `.png` | 32 |
| `.json` | 10 |
| `.js` | 9 |
| `.svg` | 5 |
| `.mp4` | 3 |
| `.md` | 3 |
| `.html` | 3 |
| `.sql` | 3 |
| Other | 13 |

**Note:** Large portions of `android/` and `ios/` (Capacitor synced web assets) are **untracked** but present on disk — inflating on-disk counts vs git.

---

## 2. Current Structure (Tree View)

```
Bunifu/
├── .cursor/commands/              # Cursor IDE command snippets (.md)
├── .env                           # ⚠ Real secrets — DO NOT MOVE/EDIT
├── .env.example
├── .gitignore
├── android/                       # Capacitor Android shell + synced dist copy
├── ios/                           # Capacitor iOS shell + synced dist copy
├── public/                        # Static web assets (PWA, characters, video)
├── resources/                     # Native icon source (icon.png)
├── scripts/                       # generate-icons.mjs, generate-native-assets.mjs
├── src/                           # ✅ Main React application (well-structured)
│   ├── components/                # Feature + ui (shadcn) + layout + shared
│   ├── data/
│   ├── hooks/
│   ├── i18n/
│   ├── integrations/supabase/
│   ├── lib/
│   ├── pages/
│   ├── styles/
│   ├── types/
│   └── utils/
├── supabase/
│   ├── config.toml
│   ├── functions/                 # Deno edge functions (+ _shared/)
│   └── migrations/
│
├── [ROOT CLUTTER — see Section 6]
│   ├── BUNIFU_COMPREHENSIVE_STARTUP_PROFILE.md
│   ├── ChatGPT Image Sep 23, 2025, 11_03_56 PM.svg
│   ├── create-table-via-browser.js
│   ├── debug-survey-issue.js
│   ├── fix-profiles-rls-policies.sql
│   ├── fix-rls-policies.js
│   ├── open-book.svg
│   ├── simple-register-student-function.ts
│   ├── test-*.js / test-*.ts / test-info-page.html
│   └── tukio.png
│
├── [ROOT CONFIG — correct location]
│   ├── bun.lock, bun.lockb, package-lock.json
│   ├── capacitor.config.ts, vite.config.ts, tailwind.config.ts
│   ├── tsconfig*.json, eslint.config.js, postcss.config.js
│   ├── components.json, index.html
│   ├── netlify.toml, vercel.json
│   └── package.json
```

### `src/` detail (application core — already logical)

```
src/
├── App.tsx, main.tsx, index.css, vite-env.d.ts
├── App.css                        # ⚠ Orphan — not imported anywhere
├── components/
│   ├── achievements/, admin/, brand/, classes/, dashboard/
│   ├── gamification/, layout/, marketing/, profile/, shared/
│   ├── sifa/, unit/, wallet/
│   └── ui/                        # shadcn primitives + app-specific UI
├── pages/                         # 30+ route-level views
├── hooks/                         # 15 custom hooks
├── lib/                           # 14 service/utility modules
├── integrations/supabase/         # client + generated types
├── data/, types/, utils/, i18n/, styles/
```

### `supabase/functions/` detail

```
supabase/functions/
├── _shared/          auth.ts, cors.ts, mpesa.ts, rateLimit.ts, validate.ts
├── ai-collab-match/
├── ai-talent-search/
├── approve-application/           # ⚠ 4 variant folders (see duplicates)
├── approve-application-basic/
├── approve-application-secure/
├── approve-application-simple/
├── mpesa-callback/, mpesa-payment-status/, mpesa-stk-push/
├── premium-action/, spend-credits/, student-insights/
├── register-student/, register-student-secure/
└── send-email/
```

---

## 3. Duplicate & Near-Duplicate Files

### 3A. Byte-identical duplicates (SHA-256 confirmed)

| Files | Relationship | Recommended action (Phase 1+) |
|-------|--------------|-------------------------------|
| `public/favicon.ico` ↔ `public/favicon.png` | **Identical bytes** | Keep one canonical format in `public/`; regenerate other if needed |
| `tukio.png` (root) ↔ `public/characters/Freshman.png` | **Identical bytes** | Move root copy to `_needs_review/` or delete after logging (duplicate) |
| `public/BUNIFU WEBSITE VIDEO FINAL.mp4` ↔ `public/video/BUNIFU WEBSITE VIDEO FINAL.mp4` | **Identical bytes** | Keep single copy under `public/video/` |
| `android/.../public/*` ↔ `ios/App/App/public/*` ↔ `public/*` | Capacitor sync mirrors | **Do not dedupe manually** — regenerated by `npm run cap:sync` |
| `android/.../assets/*.js` ↔ `ios/.../assets/*.js` | Build artifact pairs | Ignore — build output |

### 3B. Near-duplicate / overlapping source (NOT byte-identical)

| Group | Files | Notes |
|-------|-------|-------|
| **Brand mark SVGs** | `open-book.svg` (root), `public/mark.svg`, `public/logo.svg`, `ChatGPT Image Sep 23, 2025, 11_03_56 PM.svg` | Only `mark.svg` referenced (`index.html` favicon). Others likely superseded drafts |
| **Toast hook** | `src/hooks/use-toast.ts`, `src/components/ui/use-toast.ts` | UI file re-exports hooks version — intentional shadcn pattern |
| **CharacterSelector** | `src/components/ui/CharacterSelector.tsx`, `src/components/gamification/CharacterSelector.tsx` | **Different components, same name** — used by different pages (`Info` vs `GamificationDashboard`) |
| **Wall of Fame** | `WallOfFameSection.tsx`, `WallOfFameSectionFast.tsx` | Only `WallOfFameSection` imported by `Dashboard`; Fast variant orphaned |
| **Approve application** | 4 edge function folders | Iteration variants — need human decision on which is canonical |
| **Register student** | `supabase/functions/register-student/`, `register-student-secure/`, root `simple-register-student-function.ts` | Root file is standalone Deno draft, not deployed |
| **Lockfiles** | `package-lock.json`, `bun.lock`, `bun.lockb` | Three package manager locks — pick one toolchain |
| **Login backup** | `src/pages/Login.tsx.backup` | Gitignored (`*.backup`); local only |

### 3C. Filename collisions (same name, different paths — expected)

Android/iOS resource folders contain expected density variants (`splash.png`, `ic_launcher*.png`) — not duplicates, platform requirements.

---

## 4. Orphaned / Unreferenced Files

Files with **no inbound imports** and **not entry points** (candidates for `_needs_review/` or archival):

### Root-level scripts & drafts (zero repo references)

| File | Purpose (from content) |
|------|------------------------|
| `create-table-via-browser.js` | One-off Supabase table creation |
| `debug-survey-issue.js` | Debug script |
| `fix-rls-policies.js` | RLS fix runner — references **missing** `fix-messages-rls-policy.sql` |
| `fix-profiles-rls-policies.sql` | SQL patch (standalone) |
| `simple-register-student-function.ts` | Deno edge function draft (duplicate of deployed functions) |
| `test-function.ts` | "Hello from Edge Function" scaffold |
| `test-chat-functionality.js` | Manual chat test |
| `test-chat-in-browser.js` | Browser chat test |
| `test-navigation.js` | Navigation test |
| `test-upload-visibility.js` | Upload test |
| `test-info-page.html` | Static test page |

### Root-level assets (unreferenced)

| File | Notes |
|------|-------|
| `open-book.svg` | Not referenced; `public/mark.svg` is active favicon |
| `ChatGPT Image Sep 23, 2025, 11_03_56 PM.svg` | AI-generated asset, placeholder filename |
| `tukio.png` | Duplicate of `public/characters/Freshman.png` |

### `src/` orphans

| File | Issue |
|------|-------|
| `src/App.css` | Default Vite scaffold CSS — **not imported** (`main.tsx` uses `index.css` only) |
| `src/pages/DevLogin.tsx` | **Empty file** |
| `src/pages/Login.tsx.backup` | Backup copy (gitignored) |
| `src/pages/ClassUnits.tsx` | No route in `App.tsx` |
| `src/pages/UnitContent.tsx` | No route in `App.tsx` (superseded by `UnitPage.tsx`?) |
| `src/pages/GamificationDashboard.tsx` | No route in `App.tsx` |
| `src/components/CustomOAuthProvider.tsx` | Defined, never imported |
| `src/components/dashboard/WallOfFameSectionFast.tsx` | Never imported |
| `src/hooks/useSecureAuth.tsx` | Never imported |
| `src/hooks/useAuthOptimized.tsx` | Never imported (verify — no grep hits) |
| `src/lib/emailService.ts` | Never imported |
| `src/utils/createChatTable.ts` | Self-contained; only calls itself — not imported elsewhere |

### Misplaced public content

| File | Issue |
|------|-------|
| `public/BUNIFU_FUNDING_APPLICATION.md` | Business/grant doc served as static asset — should live in `docs/` |

---

## 5. Placeholder / Non-Descriptive Filenames

| Current name | Suggested rename (Phase 1+) | Reason |
|--------------|----------------------------|--------|
| `ChatGPT Image Sep 23, 2025, 11_03_56 PM.svg` | `assets/brand-mark-draft.svg` or `_needs_review/` | AI export naming convention |
| `test-function.ts` | `scripts/maintenance/edge-function-scaffold.ts` | Generic test name |
| `test-*.js` (6 files) | `scripts/maintenance/test-<feature>.js` | Generic test prefix |
| `tukio.png` | Remove (duplicate) or `assets/characters/freshman-alt.png` | Swahili word; duplicates Freshman.png |
| `.cursor/commands/supabasesupabase-jv302d5bab704042.md` | Keep in `.cursor/` or move to `docs/notes/` | Auto-generated Cursor command ID |
| `public/video/placeholder.html` | OK if intentional demo | Named placeholder |
| `public/video/placeholder.mp4` | OK if intentional demo | Named placeholder |

---

## 6. Root-Level Files That Should Not Be There

### Should move in Phase 1

| File | Proposed destination |
|------|---------------------|
| `BUNIFU_COMPREHENSIVE_STARTUP_PROFILE.md` | `docs/architecture/` or `docs/notes/` |
| `fix-profiles-rls-policies.sql` | `supabase/migrations/` (if still needed) or `scripts/maintenance/sql/` |
| `create-table-via-browser.js` | `scripts/maintenance/` |
| `debug-survey-issue.js` | `scripts/maintenance/` |
| `fix-rls-policies.js` | `scripts/maintenance/` |
| `simple-register-student-function.ts` | `_needs_review/` (compare with deployed functions first) |
| `test-function.ts` | `scripts/maintenance/` |
| `test-*.js`, `test-info-page.html` | `scripts/maintenance/` or `tests/manual/` |
| `open-book.svg` | `_needs_review/` or `assets/brand/` |
| `ChatGPT Image Sep 23, 2025, 11_03_56 PM.svg` | `_needs_review/` or `assets/brand/` |
| `tukio.png` | Remove after logging duplicate |

### Should stay at root (tooling convention)

| File | Reason |
|------|--------|
| `package.json`, `package-lock.json` | npm standard |
| `bun.lock`, `bun.lockb` | Bun lockfiles (consolidate to one PM) |
| `vite.config.ts`, `tailwind.config.ts`, `tsconfig*.json` | Build tooling |
| `eslint.config.js`, `postcss.config.js`, `components.json` | Tooling |
| `capacitor.config.ts`, `index.html` | App entry |
| `netlify.toml`, `vercel.json` | Deploy config |
| `.env.example`, `.gitignore` | Standard |

### Do NOT move automatically

| File | Reason |
|------|--------|
| `.env` | Real secrets; tooling may expect root path |

---

## 7. Mixed-Responsibility Files

| File | Issue |
|------|-------|
| `public/BUNIFU_FUNDING_APPLICATION.md` | Grant/funding content in web static dir — not app code |
| `BUNIFU_COMPREHENSIVE_STARTUP_PROFILE.md` | Investor/business doc at repo root |
| `.cursor/commands/*.md` | IDE automation snippets mixed with repo |
| `fix-rls-policies.js` + missing SQL | Script references `fix-messages-rls-policy.sql` which **does not exist** — broken pair |
| Multiple `approve-application-*` functions | Operational overlap — needs canonical pick |

---

## 8. Adapted Target Structure (Phase 1 Preview)

Since this is **React/Supabase/Capacitor**, not Python:

```
Bunifu/
├── README.md                      # CREATE — missing today
├── package.json, vite.config.ts, capacitor.config.ts, ...
├── docs/
│   ├── architecture/              # Startup profile, system design
│   ├── setup/                     # Env, Capacitor, Supabase setup
│   ├── guides/                    # How-to docs
│   └── notes/                     # Scratch, Cursor commands (optional)
├── public/                        # Web static assets (keep — Vite convention)
├── src/                           # Frontend (mostly keep current layout)
├── supabase/                      # Backend (keep — Supabase convention)
├── scripts/
│   ├── deployment/                # generate-icons, generate-native-assets
│   └── maintenance/               # Root debug/test scripts
├── android/, ios/                 # Native shells (keep — Capacitor convention)
├── resources/                     # Native asset sources
├── assets/                        # Non-public repo assets (root SVG drafts)
├── tests/
│   ├── unit/                      # Future Vitest tests
│   └── manual/                    # test-*.html/js from root
└── _needs_review/                 # Ambiguous orphans
```

**Folders to omit** (empty / N/A): `notebooks/`, `data/raw/`, `src/<python-package>/`, `logs/` (already gitignored).

---

## 9. Flags & Risks for Reorganization

| Risk | Detail |
|------|--------|
| Capacitor sync copies | Moving `public/` contents requires updating Vite + Capacitor config, then re-sync |
| Path aliases | `@/` → `./src/` in `vite.config.ts` — moves within `src/` need import updates |
| Supabase function names | Deployed function URLs depend on folder names under `supabase/functions/` |
| Triple lockfiles | Standardize on npm **or** bun before Phase 1 |
| No README | Must create root README with project structure section |
| `.env` at root | Flag only — do not move |
| 418 untracked files | Mostly build artifacts — consider adding to `.gitignore` vs committing |

---

## 10. Phase 0 Checklist

- [x] Recursive scan completed
- [x] File counts by extension
- [x] Tree view documented
- [x] Duplicates identified (content hash + semantic)
- [x] Orphans identified
- [x] Placeholder filenames flagged
- [x] Root clutter listed
- [x] Mixed-responsibility files noted
- [x] Adapted structure proposed for TS/React stack
- [ ] **Phase 1 moves — BLOCKED pending confirmation**

---

## Next Step

**Phase 0 is complete.** No files have been moved.

Reply with **"proceed"** (or similar) to begin **Phase 1 — Target Folder Structure**, or specify constraints (e.g., "don't touch supabase functions", "keep all root scripts", "run end-to-end without pauses").
