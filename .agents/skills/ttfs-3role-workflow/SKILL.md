---
name: ttfs-3role-workflow
description: >-
  Orchestrate the TTFS development workflow across Remote Orchestrator (baonguyenduong254, Paid Pro), Local Execution Workers (leonardoravennax Trial hydrogen & Zed Student IDE), and OpenAI Codex (Business: Site Sync, Image Generation, and Technical Supervision). Use when dispatching tasks, handing off across machines, reviewing PRs, or syncing production.
---

# TTFS Multi-Tool Orchestration Workflow

Adapted from `baonguyenduong254-cmd/tfam-platform` for *The Two Faces Sky* (`baonguyenduong254-cmd/ttfs-platform`).

## 1. Single Source of Truth (Cross-Machine Sync: Company PC · Personal PC · Home Laptop)
- Never keep active state only in local chat history or an unpushed local folder.
- **GitHub (`baonguyenduong254-cmd/ttfs-platform`):** owns code, `.agents/skills/*`, `AGENTS.md`, `GitHub Issues`, `Pull Requests`, `ops/status.json`, and **`ops/handoff.json`** (cross-machine session handoff ledger).
- **Company PC rule:** Operate browser-only (`antigravity.google.com`, `chatgpt.com/codex`, `github.com`) without needing local clones.
- **Home Laptop / Personal PC rule:** Pull `main` at session start (`git pull`), always push work-in-progress to a `task/*` branch or Draft PR before ending a session, and update `ops/handoff.json`.

## 2. Role & Tool Ownership
1. **Orchestrator / Owner (`baonguyenduong254@gmail.com`, Gemini Paid Pro — Remote Agent):**
   - Runs remotely via `antigravity.google.com` across all machines.
   - Designs architecture, solves complex bugs/performance problems, writes exact GitHub Issue blueprints (`File Scope`, `Forbidden Files`, `Spec`, `Verification`), reviews Supervisor findings, and holds sole authority to merge `main`.
2. **Worker A (`leonardoravennax@gmail.com`, Gemini Trial Pro `hydrogen` — Local):**
   - Executes packaged, bounded Issues only (copy/lore data, JSON/manifests, CSS tokens from `ttfs-web-design`, unit tests from existing patterns, `file:line` review fixes).
   - Never improvises architecture or pushes directly to `main`. Max **2 fix rounds** per PR before escalating blockers to Orchestrator.
3. **Worker B (`Zed Student` — Local IDE on Personal PC & Home Laptop):**
   - Reads `AGENTS.md` automatically from repo root; used for fast multi-file local editing, local test/browser verification, and PR creation.
4. **Specialist & Supervisor (`Codex Business`, `chatgpt.com/codex`):**
   - **Technical Supervision:** Mandatory `read-only` audit of Worker/Zed PR diffs against `AGENTS.md` and `ttfs-web-design` (`VERDICT: PASS` or `FAIL` with `file:line`).
   - **Image/Media Generation:** Generates TTFS-styled artwork (`Analog CRT Static Gray · Far-Future Earth`) for `site/assets/` or future R2 storage.
   - **Hosting Sync & Publish:** When TTFS advances to hosted deployment (V0.2+ Cloudflare Workers / ChatGPT Sites), verify active workspace ownership before publishing.

## 3. Standard Dispatch Loop
1. **Blueprint (`baonguyenduong254` Remote):** Open GitHub Issue (`File Scope`, `Forbidden`, `Checks`) + update `ops/handoff.json`.
2. **Execute (`leonardoravennax` or `Zed Student` Local):** Pull `main`, branch `task/<issue>-<slug>`, implement, pass `node --test site/tests/*.test.mjs` (+ build checks in V0.2+), open PR referencing `Closes #<issue>`.
3. **Supervise (`Codex` Cloud/MCP):** Audit PR diff (`PASS/FAIL`). If `FAIL`, post findings to PR comments for Worker fix (max 2 rounds).
4. **Merge & Record (`baonguyenduong254`):** Merge PR into `main`, update `ops/status.json` & `ops/handoff.json`.
