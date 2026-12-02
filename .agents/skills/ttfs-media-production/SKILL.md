---
name: ttfs-media-production
description: Produce or adapt TTFS images, faction emblems, 30s faction trailers, and motion assets while preserving far-future Earth canon, CRT aesthetic consistency, and website performance.
---

# TTFS Media Production

Read `docs/AI-OPERATING-WORKFLOW.md` and use the media route. This skill routes work; it does not install or connect an image/video service.

## 1. Visual Canon for *The Two Faces Sky*
- **Setting:** Far-future Earth (same planet/universe as *Through Frost and Myth*, millennia after the Frost era — ancient strata buried beneath equatorial orbital infrastructure and atmospheric splits).
- **Palette & Treatment:** Analog CRT Static Gray (`#111214` to `#2e3239`), archival telemetry grain, desaturated photography/illustration with restrained single-faction phosphor highlights (`#e05643` Meridian, `#5cb4d9` Aegis, `#e6ae52` Solaris).
- **Text-free generation rule:** Generated faction portraits and tactical map plates must contain **zero baked-in text, letters, numbers, logos, or watermarks**. Crisp SVG faction emblems, labels, and HUD coordinates are rendered in code.

## 2. Production Rules
1. Discover available image/video tools in the active session before calling them. Never invent a render ID or completed export.
2. Inspect generated assets directly via `read_file` for aspect ratio, unwanted text/artifacts, tonal alignment, and composition before integrating into `site/assets/`.
3. For 30-second faction trailers: support deterministic 5-beat 30.0s storyboard sequences in code (`site/data/world-data.js`) with optional `.mp4` `data-video-src` upgrades when narrated/rendered footage is produced in V0.2+.
4. Keep audio muted/opt-in by default; never trigger loud audible autoplay without explicit user gesture.
5. Respect `prefers-reduced-motion: reduce` with clean static key-art fallbacks.
