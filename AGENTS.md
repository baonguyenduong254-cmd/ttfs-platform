# TTFS agent instructions

## Scope and current constraints
- Read `README.md`, `ops/status.json`, `ops/handoff.json`, `docs/ARCHITECTURE.md`, and `docs/DESIGN-BRIEF-V0.1.md` first.
- Site source lives in `site/`. V0.1 is a zero-build modular ES-module + CSS-token web application; V0.2+ may migrate to Vinext/Next.js 16 + Cloudflare Workers/R2/D1 when authorized.
- Preserve the *The Two Faces Sky* visual identity: **Analog CRT Static Gray** (`#111214` to `#2e3239`), restrained single-faction phosphor highlights, far-future Earth setting (same planet/universe as *Through Frost and Myth* millennia later), readable prose, keyboard access, and reduced motion.
- **Image generation rule (strict):** Always use **ChatGPT / GPT (`chatgpt.com`)** to generate all images and visual assets; do NOT use Antigravity's built-in `image-generator` or Gemini Web for image generation.

## Data ownership
- **GitHub (`baonguyenduong254-cmd/ttfs-platform`):** application code, tests, `.agents/skills/*`, content contracts (`site/data/world-data.js`, `site/data/chapters.js`), design docs, and release records (`ops/`).
- **Author canonical manuscripts:** external original drafts remain authoritative until migrated into `site/data/chapters.js` or future D1 storage.
- **Browser storage (`localStorage`):** guest reading progress (`ttfs-reading-progress-v1`), active faction/layer state, and CRT static preference (`ttfs-crt-static`); never claim it syncs across devices.
- Never commit secrets, API tokens, `.env` values, or `auth.json`.

## Skill routing & design discipline
- Web design & UI polish: `ttfs-web-design` (primary project skill) + `design-taste-frontend` / `impeccable` references.
- React/performance (for V0.2+ React/Vinext migration): `vercel-react-best-practices`.
- Interface/accessibility audit: `web-design-guidelines`.
- Browser & runtime testing: `webapp-testing` + `node --test site/tests/*.test.mjs`.
- Choose one primary design direction per task; do not mix competing default aesthetics (e.g. do not reintroduce TFAM's obsidian-plum/brass theme or neon cyberpunk slop into TTFS).
- Do not run vendored Impeccable launchers, download binaries, activate hooks, or install packages automatically on skill activation. Read existing project context and text references directly.

## Multi-Tool Orchestration & Cross-Machine Workflow
- **Single Source of Truth:** GitHub (`main`, Issues, PRs, `ops/status.json`, `ops/handoff.json`). Every session (Company PC, Personal PC, Home Laptop) starts by reading `README.md`, `ops/status.json`, `ops/handoff.json`, and open Issues/PRs, and ends by pushing work to a `task/*` branch or updating `ops/handoff.json`.
- **Orchestrator (`baonguyenduong254`, Gemini Paid Pro — Remote Agent):** Runs remotely at `antigravity.google.com`. Owns architecture, complex debugging, authoring exact GitHub Issue blueprints (`File Scope`, `Forbidden`, `Checks`), and final merge authority into `main`.
- **Local Execution Workers (`leonardoravennax` Trial Pro `hydrogen` + `Zed Student` IDE):** Pull `main` on Personal PC / Home Laptop, work strictly on `task/<issue>-<slug>` branches inside Issue `File Scope`, verify `node --test site/tests/*.test.mjs` and desktop/390px checks, and open PRs (`Closes #<issue>`). Never push directly to `main`; max 2 fix rounds after Codex review.
- **Specialist & Supervisor (`Codex Business`, `chatgpt.com/codex`):** Handles (1) mandatory `read-only` technical review (`PASS/FAIL` with `file:line`) of Worker/Zed PRs, (2) image/trailer media generation for `site/assets/`, and (3) hosting sync & publish once V0.2+ cloud hosting is configured.
