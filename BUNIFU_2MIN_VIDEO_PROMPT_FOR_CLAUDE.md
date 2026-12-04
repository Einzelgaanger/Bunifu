# Bunifu — 2-Minute Pitch Video Prompt for Claude

> Paste this file **and** attach / give Claude access to:
> 1. `BUNIFU_PITCH_DECK_BRIEF_FOR_CLAUDE.md` (story + facts)
> 2. Folder `pitch-assets/screenshots/` (real product UI frames)
>
> Claude should produce a **~120 second** video with **voiceover audio**, **motion/animations**, and **on-brand white + orange** visuals.

---

## Mission

Create a **2-minute university partnership pitch video** for:

- **Audience:** Makerere University + Mastercard Foundation program stakeholders  
- **Presenter identity:** **Alfred Mulige, Founder & CTO**  
- **Co-Founder credit:** Arnold Byarugaba  
- **Goal:** Get them sold on a **bounded Bunifu pilot** (not a generic startup hype reel)

Deliverable preferences (in order):
1. Editable motion project / storyboard + VO script + asset list Claude can render  
2. Or a finished MP4 if Claude’s environment can render with audio  
3. Always return: full VO script timed to seconds + shot list + animation notes

---

## Hard brand rules

| Token | Hex |
|-------|-----|
| Orange | `#F97316` |
| Orange deep | `#EA580C` |
| Orange soft | `#FFF7ED` |
| Ink | `#111827` |
| Paper / white | `#FFFFFF` |
| Muted | `#6B7280` |

- **Theme = white + orange.** Never forest/lime IOUX green.  
- Type: **Inter** throughout (formal campus product — avoid playful/rounded display fonts).  
- No purple SaaS, no glass neon, no emoji spam.  
- Use real screenshots from `pitch-assets/screenshots/` whenever showing product UI.

---

## Runtime & structure (exactly ~120s)

| Time | Beat | Visual |
|------|------|--------|
| 0–8s | Hook / title | Bunifu wordmark + orange rule; “Campus OS for African universities”; Alfred Mulige, Founder & CTO |
| 8–22s | Problem | WhatsApp chaos / lost notes / fragmented campus life (3 cards animate in) |
| 22–35s | Stakes | Why Makerere / MCF should care (experience + pathways) |
| 35–48s | Insight | WhatsApp ≠ LMS ≠ LinkedIn — gap chart/matrix |
| 48–62s | Solution | Learn · Connect · Launch pillars; Bunifu appears |
| 62–88s | Product demo | Screenshot montage with UI motion: landing → login → Masomo → Ukumbi/Inbox → Sifa → Ajira |
| 88–105s | Pilot plan | 8–12 week Makerere pilot + 4 KPI cards |
| 105–120s | Ask + close | Pilot approval ask; Alfred + Arnold; bunifu.world |

**Target length:** 115–125 seconds. Prefer cutting to 120.

---

## Voiceover requirements

- Voice: clear, warm, institutional English (East African–friendly cadence if available).  
- Speaker framing: first person as **Alfred** (“I’m Alfred Mulige…”) OR confident narrator VO referencing Alfred as founder — pick one and stay consistent. Prefer **Alfred first-person**.  
- No hype words: disrupt, revolutionize, synergy.  
- No invented metrics. Use “pilot will measure…” for KPIs.  
- Include Swahili module names once with English gloss (Masomo = learning, etc.).

### VO script scaffold (Claude must rewrite tightly to fit timing)

**(0–8)** I’m Alfred Mulige, Founder and CTO of Bunifu. Bunifu is the campus operating system for African universities — your campus, your craft, your career.

**(8–22)** At campuses like Makerere, student life still runs on WhatsApp chaos: notes disappear, deadlines get lost, and collaboration has no structure.

**(22–35)** That fragmentation costs learning time, weakens community, and breaks the path from classroom to opportunity — exactly where universities and partners like Mastercard Foundation need measurable progress.

**(35–48)** Messaging apps communicate. LMS systems organize courses. LinkedIn serves professionals. None of them are a student-native campus OS.

**(48–62)** Bunifu unifies three pillars: Learn with Masomo, Connect with Ukumbi, Inbox and Sifa, and Launch careers with Ajira and alumni pathways.

**(62–88)** Here’s the product live: organized class resources… campus conversation… achievement recognition… and student-targeted opportunities — as a mobile-first Progressive Web App built for East African realities, including English and Swahili.

**(88–105)** We’re proposing an 8–12 week Makerere pilot: dense cohorts, clear activation and engagement metrics, and a go/no-go review with university and Mastercard Foundation stakeholders.

**(105–120)** If Makerere is ready to pilot a campus OS students will actually use, let’s start. I’m Alfred Mulige, Founder and CTO, with Co-Founder Arnold Byarugaba. bunifu.world.

---

## Animation / motion design (mandatory)

Every beat needs purposeful motion (not bounce spam):

1. **Title:** wordmark fade → orange rule wipe L→R → subtitle rise  
2. **Problem cards:** stagger 0.2s  
3. **Gap matrix:** rows wipe; Bunifu column highlights last in orange  
4. **Pillars:** three cards scale in; thin orange connector line  
5. **Demo:** device frame holds; screens crossfade/Morph between screenshot files  
6. **Pilot:** timeline draws L→R; KPI cards pop  
7. **Ask:** orange CTA band rises; contacts fade  

Easing: soft cubic (~0.22, 1, 0.36, 1). Keep builds ≤2.5s per shot.

**Audio design:**
- Soft ambient bed under VO (low, warm, not corporate stock cheese)  
- Light whooshes on major transitions  
- Duck music under VO (~-18 to -22 LUFS music vs VO)  
- End on clean silence after last line (~0.4s)

---

## Screenshot assets (use these files)

Folder: `pitch-assets/screenshots/`

Expected frames (Claude should use whatever exists; if a file is missing, note it and use nearest):

| File | Use for |
|------|---------|
| `01-landing-hero.png` | Opening / brand / marketing |
| `02-landing-modules.png` | Learn/Connect/Launch section |
| `03-login.png` | Auth / trust |
| `04-dashboard.png` | Portal home (if available) |
| `05-masomo.png` | Learning / resources |
| `06-ukumbi-or-inbox.png` | Campus communication |
| `07-sifa.png` | Achievements |
| `08-ajira.png` | Jobs / careers |
| `09-mark-logo.png` | Brand lockup close-ups |
| `README.md` | Caption index |

**Composition tip:** place screenshots inside a clean phone or laptop frame on white/orange soft background. Add subtle Ken Burns (slow scale 1.0→1.04) only on photo heroes — keep UI screens mostly stable with crossfades.

---

## Charts allowed in video (max 2)

1. **Comparison strip:** Bunifu vs WhatsApp vs LMS vs LinkedIn (checks)  
2. **Pilot KPI board:** Activation · Resources · WAU · Survey  

Do not invent historical traction charts.

---

## Team credit (on-screen + VO)

- **Alfred Mulige** — Founder & CTO  
- **Arnold Byarugaba** — Co-Founder  

---

## Output Claude must return

1. **Final timed VO script** (with `[mm:ss]` markers)  
2. **Shot list** (timecode → visual → on-screen text → animation → audio)  
3. **Asset map** (which screenshot file in which shot)  
4. The **rendered video** if possible, else a Remotion / CapCut / Premiere-ready board  
5. A one-paragraph **Makerere send note** Alfred can paste in WhatsApp (“Here’s a 2-min walkthrough…”)

---

## Copy-paste starter for Claude

```
Using:
- BUNIFU_PITCH_DECK_BRIEF_FOR_CLAUDE.md
- BUNIFU_2MIN_VIDEO_PROMPT_FOR_CLAUDE.md
- all images in pitch-assets/screenshots/

Create a ~120s Bunifu pitch video for Makerere University × Mastercard Foundation.

Hard requirements:
1) White + orange brand only (#F97316) — no forest/lime
2) Alfred Mulige is Founder & CTO (presenter); Arnold Byarugaba is Co-Founder
3) Full voiceover audio + ambient bed + transition SFX
4) Purposeful animations every beat; use real screenshots for product demo segment
5) Deep pitch logic: problem → stakes → insight → solution → demo → pilot → ask
6) No invented metrics
7) Return timed VO + shot list + rendered MP4 if you can

Start by confirming which screenshot files you can see, then produce the timed shot list, then render.
```

---

*Self-contained video brief for Claude.*
