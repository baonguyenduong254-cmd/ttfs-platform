const INTERACTIVE_SELECTOR =
  'button, a, input[type="range"], [role="radio"], [role="button"], select, .sector-pin, .faction-pillar, .triangle-vertex-btn, .mission-row, .command-tab, .audio-pill button, .audio-track-btn, .audio-filter-btn';
const READING_SELECTOR = '.reader-body p, .reader-chapter-meta, .card-copy';

export function initTacticalCursor() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  const finePointer =
    window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!finePointer) {
    return () => {};
  }

  const reducedMotion = Boolean(
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  const existing = document.getElementById('ttfs-cursor-layer');
  if (existing) existing.remove();

  const layer = document.createElement('div');
  layer.id = 'ttfs-cursor-layer';
  layer.className = 'ttfs-cursor-layer';
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = `
    <div class="ttfs-cursor-reticle">
      <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M5 13V5H13" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" />
        <path d="M27 5H35V13" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" />
        <path d="M35 27V35H27" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" />
        <path d="M13 35H5V27" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" />
      </svg>
    </div>
    <div class="ttfs-cursor-core">
      <span class="ttfs-cursor-tick ttfs-cursor-tick--n"></span>
      <span class="ttfs-cursor-tick ttfs-cursor-tick--e"></span>
      <span class="ttfs-cursor-tick ttfs-cursor-tick--s"></span>
      <span class="ttfs-cursor-tick ttfs-cursor-tick--w"></span>
      <span class="ttfs-cursor-pip"></span>
    </div>
    <div class="ttfs-cursor-ping"></div>
  `;

  document.body.appendChild(layer);
  document.body.classList.add('has-custom-cursor');

  const reticleEl = layer.querySelector('.ttfs-cursor-reticle');
  const coreEl = layer.querySelector('.ttfs-cursor-core');
  const pingEl = layer.querySelector('.ttfs-cursor-ping');

  let targetX = -100;
  let targetY = -100;
  let ringX = -100;
  let ringY = -100;
  let hasMoved = false;
  let rafId = 0;

  const applyTransform = (el, x, y) => {
    if (el) {
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    }
  };

  const updateContextState = (target) => {
    const el = target && typeof target.closest === 'function' ? target : null;
    const isInteractive = Boolean(el && el.closest(INTERACTIVE_SELECTOR));
    const isReading = !isInteractive && Boolean(el && el.closest(READING_SELECTOR));
    layer.classList.toggle('is-interactive', isInteractive);
    layer.classList.toggle('is-reading', isReading);
  };

  const onPointerMove = (e) => {
    targetX = e.clientX;
    targetY = e.clientY;
    if (!hasMoved) {
      hasMoved = true;
      ringX = targetX;
      ringY = targetY;
      applyTransform(reticleEl, ringX, ringY);
    }
    applyTransform(coreEl, targetX, targetY);
    layer.classList.add('is-visible');
    updateContextState(e.target);
  };

  const onPointerDown = (e) => {
    targetX = e.clientX;
    targetY = e.clientY;
    applyTransform(coreEl, targetX, targetY);
    layer.classList.add('is-visible', 'is-pressed');
    updateContextState(e.target);
    if (pingEl) {
      applyTransform(pingEl, targetX, targetY);
      pingEl.classList.remove('is-firing');
      // Force reflow so rapid clicks restart the lock-on ping animation
      void pingEl.offsetWidth;
      pingEl.classList.add('is-firing');
    }
  };

  const onPointerUp = () => {
    layer.classList.remove('is-pressed');
  };

  const onHide = () => {
    layer.classList.remove('is-visible', 'is-pressed', 'is-interactive', 'is-reading');
  };

  const tick = () => {
    rafId = window.requestAnimationFrame(tick);
    if (!hasMoved) return;
    const lerp = reducedMotion ? 1 : 0.22;
    ringX += (targetX - ringX) * lerp;
    ringY += (targetY - ringY) * lerp;
    applyTransform(reticleEl, ringX, ringY);
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('pointerup', onPointerUp, { passive: true });
  document.addEventListener('mouseleave', onHide);
  window.addEventListener('blur', onHide);
  rafId = window.requestAnimationFrame(tick);

  return () => {
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointerup', onPointerUp);
    document.removeEventListener('mouseleave', onHide);
    window.removeEventListener('blur', onHide);
    document.body.classList.remove('has-custom-cursor');
    if (layer.parentNode) {
      layer.parentNode.removeChild(layer);
    }
  };
}
