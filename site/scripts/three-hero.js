import * as THREE from '../vendor/three/three.module.js';

const TRANSITION_MS = 850;

const VERTEX_SHADER = `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision highp float;

uniform sampler2D uTexture;
uniform sampler2D uTextureNext;
uniform float uTextureAspect;
uniform float uTextureAspectNext;
uniform float uMix;
uniform float uTransitionGlitch;
uniform float uMotion;
uniform float uTime;
uniform vec2 uPointer;
uniform vec2 uResolution;
uniform vec3 uAccent;

varying vec2 vUv;

float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec2 getCoverUv(vec2 uv, float texAspect) {
  float viewAspect = max(uResolution.x / max(uResolution.y, 1.0), 0.1);
  vec2 scale = min(vec2(viewAspect / texAspect, texAspect / viewAspect), 1.0);
  scale *= 0.94;
  vec2 center = mix(scale * 0.5, 1.0 - scale * 0.5, vec2(0.5, 0.36));
  return (uv - 0.5) * scale + center;
}

vec3 sampleSignal(sampler2D source, vec2 uv, float chromaSpread) {
  vec2 offset = vec2(chromaSpread, 0.0);
  float red = texture2D(source, clamp(uv + offset, 0.001, 0.999)).r;
  float green = texture2D(source, clamp(uv, 0.001, 0.999)).g;
  float blue = texture2D(source, clamp(uv - offset, 0.001, 0.999)).b;
  return vec3(red, green, blue);
}

void main() {
  vec2 uv = getCoverUv(vUv, uTextureAspect);
  float motionScale = clamp(uMotion, 0.35, 1.0);

  float burstClock = floor(uTime * 3.8);
  float isBurst = step(0.68, hash11(burstClock));
  float rowNoise = hash21(vec2(floor(vUv.y * 26.0), burstClock));
  float tearMask = max(isBurst, 0.24) * step(0.74, rowNoise);
  float sliceRand = hash21(vec2(floor(vUv.y * 74.0), floor(uTime * 11.0)));
  float microTear = step(0.955, sliceRand) * (0.4 + 0.6 * isBurst);

  float transitionClock = floor(uTime * 30.0);
  float transitionNoise = hash21(vec2(floor(vUv.y * 38.0), transitionClock));
  float transitionTear = step(0.61, transitionNoise) * uTransitionGlitch;
  float tearDirection = mix(-1.0, 1.0, step(0.5, hash11(transitionClock + 7.0)));

  float xShift = (rowNoise - 0.5) * 0.048 * tearMask;
  xShift += (sliceRand - 0.5) * 0.022 * microTear;
  xShift += tearDirection * (0.026 + 0.095 * transitionNoise) * transitionTear;
  xShift *= motionScale;

  float chromaSpread = 0.0014 + (0.0085 * tearMask + 0.0045 * microTear + 0.014 * uTransitionGlitch + 0.034 * transitionTear) * motionScale;

  vec2 displacement = uPointer * vec2(-0.018, 0.012) * motionScale + vec2(xShift, 0.0);
  vec3 color = sampleSignal(uTexture, uv + displacement, chromaSpread);

  if (uMix > 0.0) {
    vec2 nextUv = getCoverUv(vUv, uTextureAspectNext) + displacement;
    vec3 nextColor = sampleSignal(uTextureNext, nextUv, chromaSpread);
    color = mix(color, nextColor, uMix);
  }

  float sweepY = fract(1.0 - uTime * 0.24);
  float sweepDistance = abs(vUv.y - sweepY);
  float sweepGlow = 1.0 - smoothstep(0.0, 0.075, sweepDistance);
  color += vec3(0.10, 0.11, 0.13) * sweepGlow * (0.65 + 0.35 * isBurst);

  float rollingY = fract(uTime * 0.13 + 0.37);
  float rollingDistance = abs(vUv.y - rollingY);
  rollingDistance = min(rollingDistance, 1.0 - rollingDistance);
  float rollingBar = 1.0 - smoothstep(0.004, 0.025, rollingDistance);
  color += vec3(0.040, 0.044, 0.052) * rollingBar;

  float scanline = sin(vUv.y * uResolution.y * 1.15 - uTime * 4.5);
  color -= scanline * 0.024;

  float tintStrength = tearMask * 0.16 + microTear * 0.12 + transitionTear * 0.12;
  color += uAccent * 0.42 * tintStrength;
  color = clamp((color - 0.5) * 1.06 + 0.51, 0.0, 1.0);

  gl_FragColor = vec4(color, 1.0);
}
`;

const WALLPAPER_SELECTOR = '.entry-wallpaper-base, .entry-wallpaper-glitch';

function findStage(containerEl) {
  const stageEl = containerEl.closest('.entry-wallpaper-stage, .faction-showcase-stage');
  if (stageEl) return stageEl;

  for (let el = containerEl; el; el = el.parentElement) {
    if (el.querySelector(WALLPAPER_SELECTOR)) return el;
  }

  return containerEl;
}

function normalizeImageUrl(path) {
  if (/^(?:[a-z][a-z\d+.-]*:|\/)/i.test(path)) return path;
  return `./${path.replace(/^(?:\.\/)+/, '')}`;
}

function createEntry(slide, index) {
  return {
    slide,
    index,
    url: normalizeImageUrl(slide.image),
    image: null,
    texture: null,
    failed: false,
  };
}

export function mountThreeHero(containerEl, {
  slides = [],
  textureUrl = './assets/entry-wallpaper.jpg',
  accentHex = '#e03a3e',
  intervalMs = 6500,
  onSlideChange,
} = {}) {
  const stageEl = findStage(containerEl);
  const wallpaperEls = Array.from(stageEl.querySelectorAll(WALLPAPER_SELECTOR));
  const glitchStyles = wallpaperEls
    .filter((el) => el.matches('.entry-wallpaper-glitch'))
    .map(({ style }) => ({
      style,
      value: style.getPropertyValue('animation-play-state'),
      priority: style.getPropertyPriority('animation-play-state'),
    }));

  const gallery = slides.map(createEntry);
  const fallback = createEntry(
    { id: 'hero-fallback', image: textureUrl },
    gallery.length ? -1 : 0,
  );
  const cycleDelay = Number.isFinite(intervalMs) ? Math.max(0, intervalMs) : 6500;
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mountedAt = performance.now();

  const uniforms = {
    uTexture: { value: null },
    uTextureNext: { value: null },
    uTextureAspect: { value: 1 },
    uTextureAspectNext: { value: 1 },
    uMix: { value: 0 },
    uTransitionGlitch: { value: 0 },
    uMotion: { value: motionQuery.matches ? 0.55 : 1 },
    uTime: { value: 0 },
    uPointer: { value: new THREE.Vector2() },
    uResolution: { value: new THREE.Vector2(1, 1) },
    uAccent: { value: new THREE.Color(accentHex) },
  };

  let reducedMotion = motionQuery.matches;
  let defaultAccent = accentHex;
  let disposed = false;
  let active = null;
  let requested = null;
  let transition = null;
  let slideStartedAt = mountedAt;
  let cycleTimer = null;
  let frameId = null;
  const activeImages = new Set();
  let renderer = null;
  let scene = null;
  let camera = null;
  let geometry = null;
  let material = null;
  let resizeObserver = null;

  function setCssMotion(paused) {
    for (const { style, value, priority } of glitchStyles) {
      if (paused) {
        style.setProperty('animation-play-state', 'paused', 'important');
      } else if (value) {
        style.setProperty('animation-play-state', value, priority);
      } else {
        style.removeProperty('animation-play-state');
      }
    }
  }

  function stopCycle() {
    if (cycleTimer === null) return;
    window.clearTimeout(cycleTimer);
    cycleTimer = null;
  }

  function stopAnimation() {
    if (frameId === null) return;
    window.cancelAnimationFrame(frameId);
    frameId = null;
  }

  function draw(now) {
    if (!renderer || !active) return;
    uniforms.uTime.value = (now - mountedAt) / 1000;
    renderer.render(scene, camera);
  }

  function resize() {
    if (!renderer) return;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(
      Math.max(containerEl.clientWidth || stageEl.clientWidth, 1),
      Math.max(containerEl.clientHeight || stageEl.clientHeight, 1),
      false,
    );
    renderer.getDrawingBufferSize(uniforms.uResolution.value);
    draw(performance.now());
  }

  function bindTexture(entry, textureUniform, aspectUniform) {
    if (!entry.texture) {
      entry.texture = new THREE.Texture(entry.image);
      entry.texture.colorSpace = THREE.SRGBColorSpace;
      entry.texture.generateMipmaps = false;
      entry.texture.minFilter = THREE.LinearFilter;
      entry.texture.magFilter = THREE.LinearFilter;
      entry.texture.needsUpdate = true;
    }

    textureUniform.value = entry.texture;
    aspectUniform.value = entry.image.naturalWidth / entry.image.naturalHeight;
  }

  function requestFrame() {
    if (frameId !== null || disposed || !renderer || !active) return;
    frameId = window.requestAnimationFrame(animate);
  }

  function animate(now) {
    frameId = null;
    if (disposed || !renderer || !active) return;

    if (transition) {
      const progress = Math.max(0, (now - transition.startedAt) / TRANSITION_MS);

      if (progress >= 1) {
        activate(transition.entry);
        return;
      }

      uniforms.uMix.value = progress * progress * (3 - 2 * progress);
      uniforms.uTransitionGlitch.value = (1 - progress) ** 0.65;
    }

    draw(now);
    requestFrame();
  }

  function scheduleCycle() {
    if (disposed || transition || cycleTimer !== null || !active) return;

    const next = gallery.slice(active.index + 1).find((entry) => entry.image)
      ?? gallery.slice(0, active.index).find((entry) => entry.image);
    if (!next || next === active) return;

    const activeDelay = reducedMotion ? Math.max(cycleDelay, 7500) : cycleDelay;
    const elapsed = performance.now() - slideStartedAt;
    cycleTimer = window.setTimeout(() => {
      cycleTimer = null;

      const nextReady = gallery.slice(active.index + 1).find((entry) => entry.image)
        ?? gallery.slice(0, active.index).find((entry) => entry.image);
      if (nextReady && nextReady !== active) changeSlide(nextReady);
    }, Math.max(0, activeDelay - elapsed));
  }

  function activate(entry) {
    const changed = active !== entry;
    slideStartedAt = transition?.startedAt ?? performance.now();
    active = entry;
    transition = null;
    uniforms.uMix.value = 0;
    uniforms.uTransitionGlitch.value = 0;
    uniforms.uAccent.value.set(entry.slide.accentHex ?? defaultAccent);

    if (renderer) {
      bindTexture(entry, uniforms.uTexture, uniforms.uTextureAspect);
      uniforms.uTextureNext.value = uniforms.uTexture.value;
      uniforms.uTextureAspectNext.value = uniforms.uTextureAspect.value;
      if (stageEl) stageEl.dataset.webglLoaded = 'true';
    }

    if (changed) {
      const backgroundImage = `url(${JSON.stringify(entry.url)})`;
      for (const el of wallpaperEls) el.style.backgroundImage = backgroundImage;
    }

    draw(performance.now());
    requestFrame();
    scheduleCycle();

    try {
      if (changed) onSlideChange?.(entry.slide, entry.index);
    } finally {
      applyRequestedSlide();
    }
  }

  function changeSlide(entry) {
    stopCycle();

    if (!renderer) {
      activate(entry);
      return;
    }

    bindTexture(entry, uniforms.uTextureNext, uniforms.uTextureAspectNext);
    transition = { entry, startedAt: performance.now() };
    uniforms.uMix.value = 0;
    uniforms.uTransitionGlitch.value = 1;
    requestFrame();
  }

  function applyRequestedSlide() {
    if (disposed || !requested?.image || !active || transition) return;
    const entry = requested;
    requested = null;
    if (entry !== active) changeSlide(entry);
  }

  function loadEntryImage(entry, onSettled) {
    const img = new Image();
    activeImages.add(img);

    function settle() {
      img.onload = null;
      img.onerror = null;
      activeImages.delete(img);
      if (disposed) return;

      if (img.naturalWidth && img.naturalHeight) {
        entry.image = img;
      } else {
        entry.failed = true;
        if (requested === entry) requested = null;
      }

      onSettled();
    }

    img.onload = settle;
    img.onerror = settle;
    img.src = entry.url;
  }

  function loadEntry(entry, onComplete) {
    if (entry.image || entry.failed) {
      onComplete?.();
      return;
    }
    if (entry.pendingLoadCallbacks) {
      if (onComplete) entry.pendingLoadCallbacks.push(onComplete);
      return;
    }

    const callbacks = onComplete ? [onComplete] : [];
    entry.pendingLoadCallbacks = callbacks;

    try {
      return loadEntryImage(entry, (...args) => {
        delete entry.pendingLoadCallbacks;

        for (const callback of callbacks) {
          callback(...args);
        }
      });
    } catch (error) {
      if (entry.pendingLoadCallbacks === callbacks) {
        delete entry.pendingLoadCallbacks;
      }
      throw error;
    }
  }

  function loadGallery(index = 0) {
    if (disposed) return;

    const entry = gallery[index];
    if (!entry) {
      if (!active) {
        loadEntry(fallback, () => {
          if (fallback.image) activate(fallback);
        });
      }
      return;
    }

    loadEntry(entry, () => {
      try {
        if (!active && entry.image) activate(entry);
        applyRequestedSlide();
        scheduleCycle();
      } finally {
        loadGallery(index + 1);
      }
    });
  }

  function releaseWebGL() {
    stopAnimation();
    resizeObserver?.disconnect();
    resizeObserver = null;
    window.removeEventListener('resize', resize);

    for (const entry of [...gallery, fallback]) {
      entry.texture?.dispose();
      entry.texture = null;
    }

    uniforms.uTexture.value = null;
    uniforms.uTextureNext.value = null;
    geometry?.dispose();
    material?.dispose();
    geometry = null;
    material = null;
    scene = null;
    camera = null;

    if (renderer) {
      const canvas = renderer.domElement;
      canvas.removeEventListener('webglcontextlost', handleContextLoss);
      canvas.remove();
      renderer.dispose();
      renderer = null;
    }
    delete containerEl.dataset.webglActive;
    if (stageEl) delete stageEl.dataset.webglLoaded;
  }

  function handleContextLoss() {
    const destination = transition?.entry;
    releaseWebGL();
    if (destination && !disposed) activate(destination);
  }

  function handlePointer(event) {
    if (!renderer) return;

    const bounds = stageEl.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;

    uniforms.uPointer.value.set(
      THREE.MathUtils.clamp(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -1, 1),
      THREE.MathUtils.clamp(1 - ((event.clientY - bounds.top) / bounds.height) * 2, -1, 1),
    );
  }

  function resetPointer() {
    uniforms.uPointer.value.set(0, 0);
  }

  function handleMotionChange(event) {
    reducedMotion = event.matches;
    uniforms.uMotion.value = reducedMotion ? 0.55 : 1;
    setCssMotion(false);
    resetPointer();
    stopCycle();
    slideStartedAt = performance.now();
    requestFrame();
    scheduleCycle();
  }

  function cleanup() {
    if (disposed) return;
    disposed = true;
    stopCycle();

    for (const img of activeImages) {
      img.onload = null;
      img.onerror = null;
      img.removeAttribute('src');
    }
    activeImages.clear();

    motionQuery.removeEventListener('change', handleMotionChange);
    stageEl.removeEventListener('pointermove', handlePointer);
    stageEl.removeEventListener('pointerleave', resetPointer);
    setCssMotion(false);
    releaseWebGL();

    for (const entry of [...gallery, fallback]) entry.image = null;
    active = null;
    requested = null;
    transition = null;
  }

  cleanup.setAccent = (hex) => {
    if (disposed) return;
    defaultAccent = hex;
    uniforms.uAccent.value.set(hex);
  };

  cleanup.goToSlide = (index) => {
    if (disposed || !Number.isInteger(index)) return;
    const entry = gallery[index];
    if (!entry || entry.failed) return;

    requested = entry;
    if (entry.image) {
      applyRequestedSlide();
      return;
    }

    loadEntry(entry, () => {
      if (!disposed && requested === entry && entry.image) applyRequestedSlide();
    });
  };

  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const canvas = renderer.domElement;
    canvas.className = 'entry-three-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    Object.assign(canvas.style, {
      position: 'absolute',
      inset: '0',
      display: 'block',
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
    });
    canvas.addEventListener('webglcontextlost', handleContextLoss);

    scene = new THREE.Scene();
    camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 1;
    geometry = new THREE.PlaneGeometry(2, 2);
    material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
    });
    scene.add(new THREE.Mesh(geometry, material));
    containerEl.innerHTML = '';
    containerEl.appendChild(canvas);
    containerEl.dataset.webglActive = 'true';
    resize();

    if (typeof ResizeObserver === 'function') {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(containerEl);
      if (stageEl !== containerEl) resizeObserver.observe(stageEl);
    } else {
      window.addEventListener('resize', resize);
    }
  } catch {
    releaseWebGL();
  }

  motionQuery.addEventListener('change', handleMotionChange);
  stageEl.addEventListener('pointermove', handlePointer, { passive: true });
  stageEl.addEventListener('pointerleave', resetPointer);
  loadGallery();

  return cleanup;
}
