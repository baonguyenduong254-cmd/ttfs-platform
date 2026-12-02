# The Two Faces Sky (`ttfs-platform`)

Web platform, faction command portal, novel reader, and multi-agent AI workflow for **The Two Faces Sky (TTFS)** — set on far-future Earth in the same planetary universe as *Through Frost and Myth* millennia later.

## 5-Stage Experience (V0.1)

1. **Starting Scene (`#entry`):** Three faction emblems positioned at the vertices of an equilateral triangle over analog CRT static gray, paired with the entry call-to-action **`DIVE INTO THE NEW WORLD ORDER`**.
2. **Choose Your Faction (`#factions`):** Three tall vertical faction campaign frames (inspired by classic RTS campaign selection) with bottom faction dossier, tactical metrics, and `BACK` / `CONTINUE`.
3. **30-Second Faction Trailer (`#trailer/:faction`):** 30.0-second per-faction broadcast briefing (`00:00.0 / 00:30.0`) with 5 timed story beats, optional muted-by-default signal drone, `PLAY/PAUSE`, `REPLAY`, and `SKIP TRAILER →`.
4. **Faction Command Hub (`#command/:faction/:tab`):**
   - **Tactical Map:** Code-rendered TFAM-style steeped-color SVG vector world map (`site/data/world-map-paths.js`) highlighting **`N.A.T.I.O.N`** (Crimson: Asia + Australia + East India + Asian Russia), **`ORGANIZATION`** (Indigo-Violet: Europe + European Russia + Middle East + West India + Africa), and **`UNITED`** (Amber-Gold: Full Americas), complete with `60.0°E` Ural & `78.5°E` Mid-India partition seams, **`SURFACE THEATER` / `UPPER SKY-RING`** toggle, 7 interactive sector pins, and a clean 3-faction filter bar.
   - **Missions:** Faction operations (`OP-01`..`OP-03`) linked to Tactical Map sectors and novel chapters.
   - **Characters:** Faction leadership & field operatives with full archival dossiers.
   - **Đọc Truyện · Read Novel:** Persistent CTA leading directly to the Reading Room.
5. **Reading Room (`#read/:chapterId`):** Clean long-form novel reader (`< 68ch`), `A- / A+` font sizing, `CRT STATIC: OFF / SUBTLE` toggle (off by default for reading comfort), and `localStorage` reading progress.

## Local Preview & Tests

V0.1 uses a zero-build ES-module stack so it runs anywhere with Node.js (no `npm install` needed):

```bash
# Run automated domain & asset checks
node --test site/tests/ttfs.test.mjs

# Start local preview server on http://127.0.0.1:4173
node site/server.mjs
```

*(On Antigravity Windows workstations without global `node`, use `C:\Users\bao.nguyenduong\AppData\Roaming\Antigravity\bin\agy-node.cmd`.)*

## Where to Edit Canonical Lore & Chapters

- Factions, 30s trailer beats, Tactical Map sectors, Missions, and Characters: `site/data/world-data.js`
- Novel chapters (Prologue & chapters): `site/data/chapters.js`
- SVG Faction Emblems: `site/data/emblems.js`

## Repository Layout

- `.agents/skills/` — Imported web design, React, testing, and TTFS multi-agent orchestration skills
- `docs/` — Operating workflow, V0.1 architecture, and author design brief
- `ops/` — Live status (`status.json`) and cross-machine handoff ledger (`handoff.json`)
- `references/` — Skill capability registry and upstream lockfiles
- `site/` — *The Two Faces Sky* V0.1 web application, art assets, preview server, and tests
