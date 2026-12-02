---
name: ttfs-github-management
description: >-
  Manage GitHub branches, pull requests, release synchronization, and documentation hygiene for baonguyenduong254-cmd/ttfs-platform so main stays aligned with verified builds.
---

# TTFS GitHub Management & Release Sync Skill

Use this skill when inspecting, organizing, merging, cleaning up, or documenting changes in `baonguyenduong254-cmd/ttfs-platform`.

## 1. Repository & Sync Principles
- **Repository:** `baonguyenduong254-cmd/ttfs-platform` (`site/` contains the web application).
- **`main` Must Reflect Verified State:** Never leave verified changes stranded on unmerged task branches. After merge or deployment, update `ops/status.json` and `ops/handoff.json`.
- **One Active Branch Per Area:** Use `task/<topic>` for features/fixes and `maintenance/<topic>` for cleanup/retirement. Close or merge superseded PRs promptly and delete merged branches.

## 2. Release & Provenance Checklist
Every release PR must record in `ops/status.json` (and `ops/releases/<ver>-source.json` once production hosting is live):
1. `siteVersion` and live `url` (or `local-preview-only` in V0.1).
2. `githubCommit` and `githubBranch`.
3. Verification scope (`node --test site/tests/*.test.mjs`, desktop `1280` and mobile `390` checks, console/network status).

## 3. Documentation & `.md` Hygiene
- Keep root docs concise and current: `README.md`, `AGENTS.md`, `docs/ARCHITECTURE.md`, `docs/AI-OPERATING-WORKFLOW.md`, `docs/DESIGN-BRIEF-V0.1.md`.
- Retire obsolete checkpoint notes cleanly rather than scattering stale markdown files.

## 4. Safety Rules
- Never commit secrets, API tokens, `.env` values, or `auth.json`.
- Never force-push `main` or rewrite shared history.
- Before deleting any file, verify no build script, runtime route, test, or workflow references it.
