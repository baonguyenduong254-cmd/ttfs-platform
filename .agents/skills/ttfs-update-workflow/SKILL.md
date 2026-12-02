---
name: ttfs-update-workflow
description: Carry out The Two Faces Sky (TTFS) website updates from an owner request through scoped implementation, selected skills, evidence, and release records.
---

# TTFS Updates Workflow

Read `AGENTS.md` and `docs/AI-OPERATING-WORKFLOW.md` before a TTFS update. Read only the relevant skill/reference for the current task.

Establish current `main`, open issues, actual deployment provenance, and overlapping work. Turn the owner's request into observable acceptance criteria while preserving lore canon and data schemas. Reuse a suitable active task branch or create one; preserve concurrent edits.

Use the workflow's routing table for web research, design, React/performance, motion, tests, and media. Skill selection and ordinary reversible preparation do not require repeated owner review. A skill is not execution access, account entitlement, or permission to deploy.

Implement with the incumbent stack (`site/` zero-build ES modules in V0.1; Vinext/React 19 in V0.2+ when migrated). Match validation to the changed behavior; UI/logic work needs `node --test` + desktop `1280` and mobile `390` rendered evidence. Documentation/skill-only work needs integrity, naming, links, scope, and conflict review without claiming runtime tests.

Keep PRs concrete and reviewable. Report changed files, evidence, and limitations. Merge or publish only within the owner's authorization for that task.

After any release, record exact GitHub commit, version, URL, tests, and rollback target in `ops/status.json` and `ops/handoff.json`.
