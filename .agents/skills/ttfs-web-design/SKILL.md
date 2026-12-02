---
name: ttfs-web-design
description: >-
  TTFS v0.1+ studio-grade web design, UX/UI Pro intelligence, motion engineering (Motion & CSS), responsive 390px discipline, and frontend guidelines for The Two Faces Sky. Use whenever designing, auditing, or upgrading any TTFS page or UI component.
---

# The Two Faces Sky (TTFS) Web Design & Motion Engineering Skill (v0.1+)

Synthesized for *The Two Faces Sky* (far-future Earth, same planet/universe as *Through Frost and Myth* millennia later) from **UI/UX Pro Max**, **Anthropic Frontend Design** (anti-slop subject-driven art direction), **Jakub Krehel Better Motion & Layout**, **Vercel Web Interface Guidelines**, and **Impeccable** / **Design Taste Frontend**.

## 1. Studio POV & Subject-First Direction (Anti-Slop)
- **Theme:** Analog CRT Static Gray · Broadcast Telemetry · Far-Future Earth Split-Sky Brutalism · Tactical Command Dossier.
- **Root Palette (`body`):**
  - Cathode Void Ground: `#111214`
  - Static Charcoal Surface: `#1b1d20`
  - Raised Telemetry Panel: `#24272c`
  - Elevated Slate Control: `#2e3239`
  - Primary Ink: `#eceef0` (Phosphor Off-White, >= 4.5:1 contrast); Secondary Ink: `#adb3bc` (Broadcast Slate)
  - Muted Metadata Ink: `#8a919c` (only on `#111214` or `#1b1d20` so contrast stays >= 4.5:1)
  - Hairlines: `rgba(236, 238, 240, 0.14)` (subtle) / `rgba(236, 238, 240, 0.34)` (strong)
  - Faction Accents (*Bầu Trời Hai Mặt* — Dokutah W.S):
    - `N.A.T.I.O.N` (`nation`): Crimson Red `#e03a3e` (Á + Úc + 1/2 Đông Ấn Độ + Nga Châu Á)
    - `ORGANIZATION` (`organization`): Royal Indigo-Violet `#7366ff` (Full Châu Âu + Nga Châu Âu + Trung Đông + 1/2 Tây Ấn Độ + Châu Phi)
    - `UNITED` (`united`): Tactical Amber-Gold `#e5ad45` (Full Châu Mỹ)
- **Editorial restraint (anti-AI-tells):**
  - Use **two distinct font families maximum**: `Chakra Petch` (display / tactical telemetry) + `IBM Plex Sans` (prose / dossiers).
  - Reading room prose width `< 68ch`; body copy `16px–18px` with `1.7–1.8` line-height.
  - Analog TV static must feel tactile and restrained — never neon cyberpunk purple/cyan slop, never decorative `01 / 02 / 03` card badges, never emoji UI placeholders.
  - Allow the user to toggle CRT static `OFF` inside the Reading Room for long-form reading comfort.

## 2. Priority Rules (Fix P0 First)
1. **Accessibility & Keyboard (CRITICAL):** >= 4.5:1 text contrast, visible `:focus-visible` outline (`2px solid #eceef0`), explicit `aria-label` on icon/vertex buttons, proper `aria-live="polite"` scene transitions.
2. **Touch Targets & Mobile `390px` (CRITICAL):** Min `44×44px` tap target, `>= 12px` bordered control gap, `env(safe-area-inset-*)` padding, `100svh`/`100dvh` (never raw `100vh` or `100vw` overflow breakouts), `minmax(0, 1fr)` / `min-width: 0` on flex/grid children, and `overflow-x: clip` on root shell.
3. **Zero Idle CPU/GPU Waste (HIGH):**
   - Never run continuous 60fps JS `requestAnimationFrame` canvas particle loops or full-bleed WebGL fragment shaders behind static content.
   - Use lightweight CSS SVG `<feTurbulence>` noise + crisp scanlines + compositor-only `transform`/`opacity` transitions.
   - Avoid stacking `backdrop-filter: blur(...)` across scrolling card grids on mobile.
4. **Reduced Motion & Static Fallbacks (HIGH):**
   - Isolate movement and CRT sync-tear animations inside `@media (prefers-reduced-motion: no-preference)`.
   - Every animated state keeps a crisp static border, color, and label cue.

## 3. Canonical 5-Stage Page Contracts
1. **Starting Scene (`#entry`):** Full-viewport `100svh` centered composition with the 3 faction emblems placed at the 3 vertices of an equilateral triangle + `"DIVE INTO THE NEW WORLD ORDER"` primary CTA fitting cleanly above the fold on both `1280×800` and `390×844`.
2. **Choose Your Faction (`#factions`):** Red Alert 3-inspired **3 vertical faction frames** side-by-side on desktop (and vertical-silhouette snap showcase on `390px` mobile) + bottom briefing bar (`BACK` and `CONTINUE` >= `44px` tall).
3. **30s Faction Trailer (`#trailer/:faction`):** 30.0-second per-faction broadcast briefing with tabular `00:00.0 / 00:30.0` timecode, 5 timed 6-second story beats, subtle optional Web Audio signal drone (OFF by default), `PLAY/PAUSE`, `REPLAY`, and prominent `SKIP TRAILER →`.
4. **Faction Command Hub (`#command/:faction/:tab`):** Uncluttered top bar with Active Faction selector, 3 view tabs (`TACTICAL MAP`, `MISSIONS`, `CHARACTERS`), and prominent **`ĐỌC TRUYỆN · READ NOVEL`** CTA. Tactical Map includes the **`SURFACE THEATER` / `UPPER SKY-RING` ("Two Faces")** layer toggle and clickable Earth sector pins.
5. **Reading Room (`#read/:chapterId`):** Distraction-free novel reader (`< 68ch`), `A- / A+` font sizing, `CRT STATIC: OFF / SUBTLE` toggle, chapter selector, and `localStorage` reading progress persistence.

## 4. Detailed References (Load on Demand)
- [Motion & Micro-Interactions](references/motion-and-microinteractions.md)
- [UI/UX Pro Pre-Delivery Checklist](references/ui-ux-pro-checklist.md)
