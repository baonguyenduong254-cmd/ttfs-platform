# Architecture — *The Two Faces Sky* (`ttfs-platform`)

## V0.1 Architecture (Zero-Build Modular ES-Module Stack)

V0.1 is intentionally engineered as a dependency-free, modular static + ES-module web application under `site/`:

- **Entry & Shell (`site/index.html`):** Semantic HTML5 landmark layout (`<main>`, `<header>`, `<nav>`, `<section>`), `viewport-fit=cover`, SVG noise filter (`#ttfs-static-noise`), `aria-live="polite"` scene announcement region, and strict 2-font loading (`Chakra Petch` + `IBM Plex Sans`).
- **Styling (`site/styles/`):**
  - `tokens.css`: Root CRT Static Gray palette (`#111214`, `#1b1d20`, `#24272c`, `#2e3239`), WCAG >= 4.5:1 ink tokens, faction phosphor tokens (`#e05643`, `#5cb4d9`, `#e6ae52`), spacing, typography, and `:focus-visible` outlines.
  - `crt-effects.css`: Compositor-only CRT scanlines, SVG turbulence grain overlay, cathode vignette, `.crt-tear` scene transition, and `.static-off` toggle for the Reading Room. Zero 60fps canvas or WebGL loops.
  - `scenes.css`: Responsive layout rules for all 5 stages across desktop (`>= 1024px`), tablet (`768px`), and mobile (`390px`).
- **Single Source of Truth Data (`site/data/`):**
  - `emblems.js`: Inline crisp geometric SVG emblems for the 3 factions.
  - `world-data.js`: Factions, 30-second trailer 5-beat scripts, 6 Earth sectors (Surface + Upper Sky-Ring telemetry), 9 faction missions, and 9 faction characters.
  - `chapters.js`: Prologue + Chapter 01–02 manuscript data for the Reading Room.
- **State Router & Engine (`site/scripts/app.js`):** Hash-synced router (`#entry`, `#factions`, `#trailer/:faction`, `#command/:faction/:tab`, `#read/:chapterId`), deterministic 30.0s trailer engine with `100ms` timecode ticker, interactive Tactical Map layer switcher (`surface` / `upperSky`), optional Web Audio static/drone synthesizer (disabled until user toggle), and `localStorage` reading persistence (`ttfs-reading-progress-v1`).
- **Verification (`site/tests/ttfs.test.mjs`, `site/server.mjs`):** Built-in `node:test` domain/asset integrity tests and loopback `127.0.0.1:4173` static server.

## V0.2+ Evolution Path (Vinext / Cloudflare Workers)

When *The Two Faces Sky* moves from V0.1 prototype to production hosting:
1. Promote `site/` data contracts (`world-data.js`, `chapters.js`) into typed TypeScript modules / Drizzle D1 tables (`chapters`, `factions`, `sectors`, `reader_progress`).
2. Host `.mp4` 30-second faction trailers and high-res assets in Cloudflare R2 (`ttfs-assets`) via build-time URL manifest.
3. Wrap the 5-stage shell in Vinext / React 19 + Motion (`motion/react` `LazyMotion`) while preserving the exact Analog CRT Static Gray design tokens and 390px mobile discipline.
