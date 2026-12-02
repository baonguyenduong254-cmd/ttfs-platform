const IMPERIAL_EASE = [0.22, 1, 0.36, 1];

function isReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function getMotion() {
  if (typeof window === 'undefined') return null;
  const m = window.Motion;
  if (!m || typeof m.animate !== 'function') return null;
  return m;
}

function toSafeKeyframes(keyframes, reduced) {
  if (!reduced) return keyframes;
  const safe = {};
  if ('opacity' in keyframes) safe.opacity = keyframes.opacity;
  if ('scaleX' in keyframes) safe.scaleX = keyframes.scaleX;
  return Object.keys(safe).length ? safe : { opacity: [0.65, 1] };
}

function runGroup(root, selector, keyframes, options = {}) {
  if (!root) return;
  const m = getMotion();
  if (!m) {
    root.dataset.motionStatus = 'unavailable';
    return;
  }
  const reduced = isReducedMotion();
  root.dataset.motionStatus = reduced ? 'active-calm' : 'active';
  const els = Array.from(root.querySelectorAll(selector));
  if (!els.length) return;
  const safeKeyframes = toSafeKeyframes(keyframes, reduced);
  const step = reduced ? (options.staggerStep || 0) * 0.45 : options.staggerStep;
  const startDelay = reduced ? 0 : options.startDelay || 0;
  const delayOption =
    typeof step === 'number' && step > 0 && typeof m.stagger === 'function'
      ? m.stagger(step, { startDelay })
      : reduced
        ? 0
        : options.delay || 0;
  try {
    m.animate(els, safeKeyframes, {
      duration: reduced ? Math.min(options.duration ?? 0.32, 0.32) : options.duration ?? 0.52,
      ease: options.ease ?? IMPERIAL_EASE,
      delay: delayOption,
    });
  } catch {
    // Graceful fallback to static layout if animation cannot run
  }
}

export function animateEntryScene(root) {
  runGroup(
    root,
    '.entry-topbar',
    { opacity: [0, 1], y: [-10, 0] },
    { duration: 0.48 }
  );
  runGroup(
    root,
    '.entry-hero-card > *',
    { opacity: [0, 1], y: [22, 0] },
    { duration: 0.62, staggerStep: 0.08, startDelay: 0.06 }
  );
  runGroup(
    root,
    '.entry-triangle-column',
    { opacity: [0, 1], y: [24, 0], scale: [0.96, 1] },
    { duration: 0.68, delay: 0.14 }
  );
  runGroup(
    root,
    '.triangle-vertex-btn svg',
    { scale: [0.76, 1], opacity: [0, 1] },
    { duration: 0.56, staggerStep: 0.09, startDelay: 0.24 }
  );
}

export function animateFactionsScene(root) {
  runGroup(
    root,
    '.scene-factions .section-header > *',
    { opacity: [0, 1], y: [14, 0] },
    { duration: 0.46, staggerStep: 0.06 }
  );
  runGroup(
    root,
    '.faction-pillar',
    { opacity: [0, 1], y: [24, 0], scale: [0.985, 1] },
    { duration: 0.54, staggerStep: 0.08, startDelay: 0.05 }
  );
  runGroup(
    root,
    '.faction-briefing-bar',
    { opacity: [0, 1], y: [16, 0] },
    { duration: 0.48, delay: 0.18 }
  );
}

export function animateFactionSelectPulse(root) {
  runGroup(
    root,
    '.faction-pillar.is-selected .faction-pillar-emblem',
    { scale: [0.88, 1.04, 1] },
    { duration: 0.42 }
  );
  runGroup(
    root,
    '.faction-briefing-bar .briefing-copy',
    { opacity: [0.45, 1], y: [8, 0] },
    { duration: 0.36 }
  );
}

export function animateTrailerBeat(root) {
  runGroup(
    root,
    '.trailer-beat-center > *',
    { opacity: [0, 1], y: [16, 0] },
    { duration: 0.46, staggerStep: 0.05 }
  );
}

export function animateCommandScene(root, tab, { filterOnly = false } = {}) {
  if (!filterOnly) {
    runGroup(
      root,
      '.command-header',
      { opacity: [0, 1], y: [-10, 0] },
      { duration: 0.42 }
    );
  }

  if (tab === 'map') {
    runGroup(
      root,
      '.map-panel--wide',
      { opacity: [0, 1], scale: [0.99, 1] },
      { duration: 0.52 }
    );
    runGroup(
      root,
      '.map-telemetry-panel, .map-mission-deck',
      { opacity: [0, 1], y: [18, 0] },
      { duration: 0.48, staggerStep: 0.07, startDelay: 0.08 }
    );
    return;
  }

  if (tab === 'arsenal') {
    if (!filterOnly) {
      runGroup(
        root,
        '.arsenal-toolbar',
        { opacity: [0, 1], y: [10, 0] },
        { duration: 0.4 }
      );
    }
    runGroup(
      root,
      '.arsenal-card',
      { opacity: [0, 1], y: [20, 0], scale: [0.98, 1] },
      { duration: 0.48, staggerStep: 0.06, startDelay: filterOnly ? 0 : 0.05 }
    );
    runGroup(
      root,
      '.stat-bar-fill',
      { scaleX: [0, 1] },
      { duration: 0.65, staggerStep: 0.025, startDelay: filterOnly ? 0.06 : 0.14 }
    );
    return;
  }

  if (tab === 'characters') {
    runGroup(
      root,
      '.tactical-card',
      { opacity: [0, 1], y: [20, 0] },
      { duration: 0.48, staggerStep: 0.08, startDelay: 0.05 }
    );
  }
}

export function animateReaderScene(root) {
  runGroup(
    root,
    '.reader-toolbar',
    { opacity: [0, 1], y: [-10, 0] },
    { duration: 0.4 }
  );
  runGroup(
    root,
    '.reader-article-inner > *',
    { opacity: [0, 1], y: [14, 0] },
    { duration: 0.48, staggerStep: 0.04, startDelay: 0.05 }
  );
}
