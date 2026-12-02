import * as THREE from '../vendor/three/three.module.js';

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
uniform float uHasTexture;
uniform float uTime;
uniform vec2 uPointer;
uniform vec2 uResolution;
uniform float uTextureAspect;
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

// Compute cover-fit UV centered slightly upward (center 36%) to keep Spire & jet fighters framed
vec2 getCoverUv(vec2 uv, vec2 res, float texAspect) {
  float viewAspect = max(res.x / max(res.y, 1.0), 0.1);
  vec2 scale = vec2(1.0);
  if (viewAspect > texAspect) {
    scale.y = texAspect / viewAspect;
  } else {
    scale.x = viewAspect / texAspect;
  }
  vec2 focal = vec2(0.5, 0.36);
  // Subtle zoom margin (0.94) gives safe room for pointer depth parallax without showing edges
  return (uv - 0.5) * scale * 0.94 + focal;
}

void main() {
  if (uHasTexture < 0.5) {
    gl_FragColor = vec4(0.067, 0.071, 0.078, 0.0);
    return;
  }

  // Smooth 2.5D parallax offset based on pointer position
  vec2 parallax = uPointer * vec2(-0.018, 0.012);
  vec2 uv = getCoverUv(vUv, uResolution, uTextureAspect) + parallax;

  // Periodic analog broadcast interference burst
  float burstClock = floor(uTime * 3.8);
  float burstRand = hash11(burstClock);
  float isBurst = step(0.68, burstRand);

  float rowBand = floor(vUv.y * 26.0);
  float rowNoise = hash21(vec2(rowBand, burstClock));
  float tearMask = isBurst * step(0.74, rowNoise);

  // Localized thin tear slice
  float sliceBand = floor(vUv.y * 74.0);
  float sliceRand = hash21(vec2(sliceBand, floor(uTime * 11.0)));
  float microTear = step(0.955, sliceRand) * (0.4 + 0.6 * isBurst);

  float xShift = (rowNoise - 0.5) * 0.048 * tearMask + (sliceRand - 0.5) * 0.022 * microTear;
  vec2 sampleUv = clamp(vec2(uv.x + xShift, uv.y), vec2(0.002), vec2(0.998));

  // Vivid true-color sample + chromatic aberration on glitch bursts
  float chromaSpread = 0.0014 + 0.0085 * tearMask + 0.0045 * microTear;
  float r = texture2D(uTexture, clamp(sampleUv + vec2(chromaSpread, 0.0), 0.001, 0.999)).r;
  float g = texture2D(uTexture, sampleUv).g;
  float b = texture2D(uTexture, clamp(sampleUv - vec2(chromaSpread, 0.0), 0.001, 0.999)).b;
  vec3 color = vec3(r, g, b);

  // Rolling broadcast sync highlight bar
  float sweepY = fract(1.0 - uTime * 0.24);
  float sweepDist = abs(vUv.y - sweepY);
  float sweepGlow = smoothstep(0.075, 0.0, sweepDist);
  color += vec3(0.10, 0.11, 0.13) * sweepGlow * (0.65 + 0.35 * isBurst);

  // Subtle horizontal analog scanline grain (keeps bright areas vivid)
  float scan = sin(vUv.y * uResolution.y * 1.15) * 0.024;
  color -= scan;

  // Faint faction accent static highlight inside intense tear slices
  float tintStrength = (tearMask * 0.16 + microTear * 0.12);
  color = mix(color, color + uAccent * 0.42, tintStrength);

  // Preserve crisp contrast without crushing highlights or shadows
  color = clamp((color - 0.5) * 1.06 + 0.51, 0.0, 1.0);

  gl_FragColor = vec4(color, 1.0);
}
`;

export function mountThreeHero(containerEl, { textureUrl = './assets/entry-wallpaper.jpg', accentHex = '#e03a3e' } = {}) {
  if (!containerEl || typeof window === 'undefined') {
    const noop = () => {};
    noop.setAccent = () => {};
    return noop;
  }

  const reducedMotion = Boolean(
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  containerEl.dataset.reducedMotion = String(reducedMotion);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'default',
      failIfMajorPerformanceCaveat: false,
    });
  } catch (err) {
    containerEl.dataset.webglActive = 'false';
    containerEl.dataset.webglError = String(err?.message || err || 'webgl-init-failed');
    const noop = () => {};
    noop.setAccent = () => {};
    return noop;
  }

  const width = Math.max(containerEl.clientWidth || window.innerWidth, 1);
  const height = Math.max(containerEl.clientHeight || window.innerHeight, 1);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const canvas = renderer.domElement;
  canvas.className = 'entry-three-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  containerEl.innerHTML = '';
  containerEl.appendChild(canvas);
  containerEl.dataset.webglActive = 'true';

  const stageEl = containerEl.closest('.entry-wallpaper-stage');
  const scene = new THREE.Scene();

  // Perspective camera overlays 3D orbital resonance geometry + cryo sparks on top of the cover shader quad
  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
  camera.position.set(0, 0, 5.2);

  // Full-viewport backdrop quad attached in front of far plane
  const quadDist = 9.0;
  const getQuadScale = (cam) => {
    const halfH = Math.tan(THREE.MathUtils.degToRad(cam.fov * 0.5)) * (cam.position.z + (quadDist - 5.2));
    const halfW = halfH * cam.aspect;
    return { w: halfW * 2.04, h: halfH * 2.04 };
  };

  const targetAccent = new THREE.Color(accentHex);
  const currentAccent = new THREE.Color(accentHex);

  const uniforms = {
    uTexture: { value: null },
    uHasTexture: { value: 0.0 },
    uTime: { value: 0.0 },
    uPointer: { value: new THREE.Vector2(0, 0) },
    uResolution: { value: new THREE.Vector2(width, height) },
    uTextureAspect: { value: 16 / 9 },
    uAccent: { value: currentAccent.clone() },
  };

  const planeGeo = new THREE.PlaneGeometry(1, 1, 1, 1);
  const planeMat = new THREE.ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    uniforms,
    depthWrite: false,
    transparent: true,
  });
  const bgMesh = new THREE.Mesh(planeGeo, planeMat);
  bgMesh.position.set(0, 0, -3.8);
  const initialScale = getQuadScale(camera);
  bgMesh.scale.set(initialScale.w, initialScale.h, 1);
  scene.add(bgMesh);

  // 3D Orbital Sky-Ring / Resonance Halo framing the upper Spire horizon
  const haloGroup = new THREE.Group();
  haloGroup.position.set(0.15, 0.45, -1.2);
  haloGroup.rotation.set(0.92, -0.24, 0.14);

  const outerRingGeo = new THREE.TorusGeometry(2.15, 0.012, 12, 96);
  const outerRingMat = new THREE.MeshBasicMaterial({
    color: currentAccent,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
  });
  const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);

  const innerRingGeo = new THREE.TorusGeometry(1.62, 0.008, 10, 84);
  const innerRingMat = new THREE.MeshBasicMaterial({
    color: 0xeceef0,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
  });
  const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
  innerRing.rotation.x = 0.28;

  haloGroup.add(outerRing, innerRing);
  scene.add(haloGroup);

  // 3D Frost Shards & Ember Sparks floating in shallow camera space
  const particleCount = 160;
  const positions = new Float32Array(particleCount * 3);
  const speeds = new Float32Array(particleCount);
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 9.5;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 5.6;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 3.2 - 0.4;
    speeds[i] = 0.22 + Math.random() * 0.48;
  }
  const particlesGeo = new THREE.BufferGeometry();
  particlesGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const particlesMat = new THREE.PointsMaterial({
    color: 0xeceef0,
    size: 0.036,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sparkCloud = new THREE.Points(particlesGeo, particlesMat);
  scene.add(sparkCloud);

  let loadedTexture = null;
  let disposed = false;
  const loader = new THREE.TextureLoader();
  loader.load(
    textureUrl,
    (tex) => {
      if (disposed) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      loadedTexture = tex;
      uniforms.uTexture.value = tex;
      uniforms.uHasTexture.value = 1.0;
      if (tex.image && tex.image.width && tex.image.height) {
        uniforms.uTextureAspect.value = tex.image.width / tex.image.height;
      }
      if (stageEl) {
        stageEl.dataset.webglLoaded = 'true';
      }
    },
    undefined,
    () => {
      // Keep CSS fallback wallpaper if texture fails to load
    }
  );

  const targetPointer = new THREE.Vector2(0, 0);
  const currentPointer = new THREE.Vector2(0, 0);

  const onPointerMove = (e) => {
    const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
    const ny = -((e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1);
    targetPointer.set(THREE.MathUtils.clamp(nx, -1, 1), THREE.MathUtils.clamp(ny, -1, 1));
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  const updateSize = () => {
    if (disposed) return;
    const w = Math.max(containerEl.clientWidth || window.innerWidth, 1);
    const h = Math.max(containerEl.clientHeight || window.innerHeight, 1);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    uniforms.uResolution.value.set(w, h);
    const nextScale = getQuadScale(camera);
    bgMesh.scale.set(nextScale.w, nextScale.h, 1);
  };

  let resizeObserver = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(containerEl);
  } else {
    window.addEventListener('resize', updateSize, { passive: true });
  }

  let rafId = 0;
  let lastTime = performance.now();
  const startTime = lastTime;

  const tick = (now) => {
    if (disposed) return;
    rafId = window.requestAnimationFrame(tick);

    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    const elapsed = (now - startTime) / 1000;

    // Smooth pointer & accent color interpolation
    currentPointer.lerp(targetPointer, 0.065);
    currentAccent.lerp(targetAccent, 0.08);
    uniforms.uTime.value = elapsed;
    uniforms.uPointer.value.copy(currentPointer);
    uniforms.uAccent.value.copy(currentAccent);
    outerRingMat.color.copy(currentAccent);

    // Subtle 3D halo resonance rotation + pointer parallax
    haloGroup.rotation.z = 0.14 + elapsed * 0.09 + currentPointer.x * 0.08;
    haloGroup.rotation.x = 0.92 + Math.sin(elapsed * 0.45) * 0.05 - currentPointer.y * 0.06;
    innerRing.rotation.z = -elapsed * 0.16;

    // Gentle camera depth shift for 3D foreground elements
    sparkCloud.position.x = currentPointer.x * 0.16;
    sparkCloud.position.y = currentPointer.y * 0.10;
    const posAttr = particlesGeo.getAttribute('position');
    const arr = posAttr.array;
    for (let i = 0; i < particleCount; i++) {
      const idx = i * 3 + 1;
      arr[idx] += speeds[i] * dt * 0.35;
      if (arr[idx] > 2.9) {
        arr[idx] = -2.9;
      }
    }
    posAttr.needsUpdate = true;

    renderer.render(scene, camera);
  };

  rafId = window.requestAnimationFrame(tick);

  const cleanup = () => {
    if (disposed) return;
    disposed = true;
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('pointermove', onPointerMove);
    if (resizeObserver) {
      resizeObserver.disconnect();
    } else {
      window.removeEventListener('resize', updateSize);
    }
    planeGeo.dispose();
    planeMat.dispose();
    outerRingGeo.dispose();
    outerRingMat.dispose();
    innerRingGeo.dispose();
    innerRingMat.dispose();
    particlesGeo.dispose();
    particlesMat.dispose();
    if (loadedTexture) {
      loadedTexture.dispose();
      loadedTexture = null;
    }
    renderer.dispose();
    if (canvas.parentNode === containerEl) {
      containerEl.removeChild(canvas);
    }
    delete containerEl.dataset.webglActive;
    if (stageEl) {
      delete stageEl.dataset.webglLoaded;
    }
  };

  cleanup.setAccent = (hex) => {
    if (hex) targetAccent.set(hex);
  };

  return cleanup;
}
