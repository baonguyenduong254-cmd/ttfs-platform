import * as THREE from '../vendor/three/three.module.js';

const TAU = Math.PI * 2;
const ORBIT_DEPTH = 0.83;
const INITIAL_PHASES = [0.85, 5.8, 2.4, 3.7, 0.52, 2.63, 5.25, 3.6];
const FLEET_COLORS = { nation: 0xdb4b52, organization: 0x9680ff, united: 0xeac374 };

function randomSequence(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

function noiseField(random, columns, rows) {
  const samples = Float32Array.from({ length: columns * (rows + 1) }, random);
  return (u, v) => {
    const x = ((u % 1 + 1) % 1) * columns;
    const y = THREE.MathUtils.clamp(v, 0, 0.999999) * rows;
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const smooth = (t) => t * t * (3 - 2 * t);
    const tx = smooth(x - ix);
    const ty = smooth(y - iy);
    const left = iy * columns + ix;
    const right = iy * columns + (ix + 1) % columns;
    return THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(samples[left], samples[right], tx),
      THREE.MathUtils.lerp(samples[left + columns], samples[right + columns], tx), ty,
    );
  };
}

function planetTexture(planet, index) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const data = ctx.createImageData(canvas.width, canvas.height);
  const random = randomSequence(84 + index * 559);
  const land = noiseField(random, 14, 7);
  const detail = noiseField(random, 73, 38);
  const grain = noiseField(random, 240, 128);
  const palette = (Array.isArray(planet.palette) ? planet.palette : ['#40464f', '#747f8c', '#bbc4c9'])
    .slice(0, 3).map((hex) => new THREE.Color(hex).getRGB({}, THREE.SRGBColorSpace));
  const [dark, mid = dark, light = mid] = palette;
  const gas = ['venus', 'jupiter', 'saturn', 'uranus', 'neptune'].includes(planet.id);
  const storm = {
    jupiter: [0.62, 0.64, 0.095, 0.04, { r: 0.73, g: 0.31, b: 0.19 }],
    neptune: [0.41, 0.55, 0.085, 0.036, dark],
  }[planet.id];
  const craters = Array.from({ length: planet.id === 'mercury' ? 135 : 45 }, () => ({
    u: random(), v: 0.05 + random() * 0.9, radius: 0.003 + random() ** 2 * 0.025,
  }));
  for (let y = 0; y < canvas.height; y += 1) {
    const v = y / canvas.height;
    const latitude = Math.abs(2 * v - 1);
    for (let x = 0; x < canvas.width; x += 1) {
      const u = x / canvas.width;
      const n = land(u, v);
      const fine = detail(u, v);
      const texture = grain(u, v);
      let low = dark;
      let high = mid;
      let t = 0.13 + n * 0.37 + fine * 0.37 + texture * 0.19;
      if (planet.id === 'sun') {
        low = mid;
        high = light;
        t = 0.15 + fine * 0.48 + texture * 0.41 - n ** 6 * 0.74;
      } else if (gas) {
        const wave = Math.sin(TAU * (v * (planet.id === 'jupiter' ? 14 : 19) + n * 0.24 + fine * 0.093));
        t = 0.19 + n * 0.38 + wave * 0.21 + texture * 0.17;
        if (t > 0.49) {
          low = mid;
          high = light;
          t = (t - 0.49) * 2.2;
        }
        if (storm) {
          const [px, py, rx, ry, tint] = storm;
          const d = Math.hypot((u - px) / rx, (v - py) / ry) + (fine - 0.5) * 0.15;
          if (d < 1) {
            low = tint;
            high = d > 0.78 ? light : mid;
            t = (0.1 + Math.sin(d * 28) * 0.08 + 0.12 * fine) * (1 + d);
          }
        }
      } else if (planet.id === 'earth') {
        const terrain = n + (fine - 0.5) * 0.29 - latitude ** 5 * 0.08;
        if (terrain > 0.54) {
          low = mid;
          high = { r: 0.67, g: 0.54, b: 0.32 };
          t = (terrain - 0.54) * 1.2 + texture * 0.19;
        }
        const cloud = detail(u + n * 0.037, v * 0.87) * 0.72 + n * 0.28;
        if (cloud > 0.63 || latitude > 0.86 + (n - 0.5) * 0.11) {
          low = { r: THREE.MathUtils.lerp(low.r, high.r, t), g: THREE.MathUtils.lerp(low.g, high.g, t), b: THREE.MathUtils.lerp(low.b, high.b, t) };
          high = light;
          t = Math.max((cloud - 0.63) * 2.1, (latitude - 0.84) * 4.4);
        }
      } else if (planet.id === 'mars' && latitude > 0.86 + n * 0.08) {
        low = mid;
        high = { r: 0.91, g: 0.85, b: 0.75 };
        t = 0.65 + fine * 0.25;
      }
      const i = (y * canvas.width + x) * 4;
      data.data[i] = THREE.MathUtils.lerp(low.r, high.r, t) * 255;
      data.data[i + 1] = THREE.MathUtils.lerp(low.g, high.g, t) * 255;
      data.data[i + 2] = THREE.MathUtils.lerp(low.b, high.b, t) * 255;
      data.data[i + 3] = 255;
    }
  }
  ctx.putImageData(data, 0, 0);
  if (planet.id === 'mercury' || planet.id === 'mars') {
    for (const { u, v, radius } of craters) {
      const ry = radius * canvas.height;
      const stretch = 1 / Math.max(0.32, Math.sin(v * Math.PI));
      for (const offset of [-1, 0, 1]) {
        ctx.save();
        ctx.translate((u + offset) * canvas.width, v * canvas.height);
        ctx.scale(stretch, 1);
        const rim = ctx.createRadialGradient(-ry * 0.23, -ry * 0.22, 0, 0, 0, ry);
        rim.addColorStop(0, 'rgba(23,16,15,.42)');
        rim.addColorStop(0.72, 'rgba(44,26,20,.24)');
        rim.addColorStop(0.91, 'rgba(255,216,176,.25)');
        rim.addColorStop(1, 'rgba(255,216,176,0)');
        ctx.fillStyle = rim;
        ctx.fillRect(-ry, -ry, ry * 2, ry * 2);
        ctx.restore();
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function coronaTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
  gradient.addColorStop(0, 'rgba(255,235,173,1)');
  gradient.addColorStop(0.22, 'rgba(255,177,83,.89)');
  gradient.addColorStop(0.40, 'rgba(255,114,31,.28)');
  gradient.addColorStop(0.69, 'rgba(234,61,16,.06)');
  gradient.addColorStop(1, 'rgba(200,36,9,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function addRing(group, radius, inner, outer, color, opacity) {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(radius * inner, radius * outer, 112),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  group.add(ring);
}

function orbitLine(radius, color, opacity, tilt = 0) {
  const points = Array.from({ length: 144 }, (_, i) => {
    const angle = i * TAU / 144;
    return orbitalPosition(radius, angle, tilt);
  });
  return new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity }),
  );
}

function orbitalPosition(radius, angle, tilt, out = new THREE.Vector3()) {
  const depth = Math.sin(angle) * radius * ORBIT_DEPTH;
  return out.set(Math.cos(angle) * radius, depth * Math.sin(tilt), depth * Math.cos(tilt));
}

function addParticles(scene) {
  const random = randomSequence(57604);
  const stars = new Float32Array(2400 * 3);
  const colors = new Float32Array(stars.length);
  for (let i = 0; i < stars.length; i += 3) {
    const z = random() * 2 - 1;
    const angle = random() * TAU;
    const distance = 470 + random() * 270;
    const xy = Math.sqrt(1 - z * z) * distance;
    stars.set([Math.cos(angle) * xy, z * distance, Math.sin(angle) * xy], i);
    const luminance = 0.18 + random() ** 2 * 0.62;
    colors.set([luminance * 0.83, luminance * 0.90, luminance], i);
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute('position', new THREE.BufferAttribute(stars, 3));
  starGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  scene.add(new THREE.Points(starGeometry, new THREE.PointsMaterial({
    size: 1.6, vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false,
  })));

  const rocks = Array.from({ length: 920 }, () => {
    const radius = 41 + random() * 10;
    const rock = orbitalPosition(radius, random() * TAU, 0);
    rock.y = (random() - 0.5) * 2.6;
    return rock;
  });
  const belt = new THREE.Points(new THREE.BufferGeometry().setFromPoints(rocks),
    new THREE.PointsMaterial({ color: 0xa39b8b, size: 0.33, transparent: true, opacity: 0.44, depthWrite: false }));
  scene.add(belt);
  return belt;
}

function flagship(fleet) {
  const ship = new THREE.Group();
  const accent = FLEET_COLORS[fleet.faction];
  const hull = new THREE.MeshStandardMaterial({ color: 0x343740, metalness: 0.54, roughness: 0.49 });
  const armor = new THREE.MeshStandardMaterial({ color: accent, metalness: 0.46, roughness: 0.46 });
  const emitter = new THREE.MeshBasicMaterial({ color: accent });
  function part(geometry, material, [x, y, z], [rx, ry, rz] = [0, 0, 0]) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    ship.add(mesh);
    return mesh;
  }
  const box = (w, h, d, mat, at, rotation) => part(new THREE.BoxGeometry(w, h, d), mat, at, rotation);
  function facet(w, h, d, mat, at, rotation) {
    const mesh = part(new THREE.OctahedronGeometry(1), mat, at, rotation);
    mesh.scale.set(w, h, d);
  }
  function drive(x, y, z) {
    part(new THREE.CylinderGeometry(0.25, 0.34, 0.7, 6), hull, [x, y, z], [Math.PI / 2, 0, 0]);
    box(0.29, 0.27, 0.08, emitter, [x, y, z - 0.38]);
  }

  if (fleet.faction === 'nation') {
    box(1.22, 0.60, 4.7, hull, [0, 0, 0]);
    for (const z of [-1.8, -0.85, 0.1, 1.03]) {
      box(1.8, 0.44, 0.70, armor, [0, 0.13, z]);
      facet(0.28, 0.80, 0.65, hull, [0, 0.41, z - 0.1]);
      box(0.86, 0.065, 0.07, emitter, [0, 0.38, z + 0.25]);
    }
    for (const side of [-1, 1]) {
      box(0.32, 0.32, 3.5, hull, [side * 0.87, 0.04, 2.05]);
      box(0.08, 0.06, 2.85, emitter, [side * 0.87, 0.22, 2.18]);
      drive(side * 0.53, -0.04, -2.6);
    }
  } else if (fleet.faction === 'organization') {
    facet(0.77, 0.98, 3.55, hull, [0, 0, 0.65]);
    facet(0.53, 1.38, 2.1, armor, [0, 0.28, -0.62]);
    facet(0.15, 1.66, 0.80, hull, [0, 0.72, -1.05]);
    for (const side of [-1, 1]) {
      facet(1.35, 0.22, 1.32, hull, [side * 0.94, -0.05, -0.38]);
      facet(0.23, 1.27, 1.95, armor, [side * 1.51, 0.14, -0.83], [0, 0, side * -0.22]);
      facet(0.05, 0.10, 1.43, emitter, [side * 1.51, 0.52, -0.64]);
      drive(side * 0.44, -0.03, -2.08);
    }
    facet(0.055, 0.09, 2.5, emitter, [0, 0.44, 1.21]);
  } else {
    facet(2.05, 0.6, 3.17, hull, [0, 0, 0.44]);
    facet(0.73, 0.58, 2.13, armor, [0, 0.21, 0.63]);
    for (const side of [-1, 1]) {
      facet(1.31, 0.33, 2.78, hull, [side * 1.36, 0.04, -0.2]);
      box(0.74, 0.12, 3.26, armor, [side * 1.19, 0.27, -0.08], [0, side * 0.12, 0]);
      box(0.065, 0.02, 2.65, emitter, [side * 1.20, 0.34, -0.09], [0, side * 0.12, 0]);
      facet(0.26, 0.7, 1.7, armor, [side * 2.55, 0.11, -0.4], [0, 0, side * 0.36]);
      drive(side * 1.16, 0, -2.06);
      drive(side * 0.62, 0, -2.28);
    }
  }
  return ship;
}

export function mountSolarSystem(host, { planets, fleets, onTarget }) {
  if (!host) return null;
  const canvas = document.createElement('canvas');
  // Probe first so a blocked context leaves the accessible target strip usable.
  const context = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'low-power' });
  if (!context) return null;
  const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  canvas.setAttribute('aria-hidden', 'true');
  host.append(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x101216);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 1150);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const events = new AbortController();
  const light = new THREE.PointLight(0xffdba8, 720, 0, 1);
  scene.add(light, new THREE.HemisphereLight(0xbfd4ff, 0x746674, 2.05));
  const belt = addParticles(scene);
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(4.55, 48, 32),
    new THREE.MeshBasicMaterial({ color: 0xffce83, map: planetTexture({
      id: 'sun', palette: ['#d36521', '#ffad45', '#fff1b0'],
    }, 13) }),
  );
  scene.add(sun);
  const corona = new THREE.Sprite(new THREE.SpriteMaterial({
    map: coronaTexture(), color: 0xffb368, blending: THREE.AdditiveBlending,
    transparent: true, depthWrite: false,
  }));
  corona.scale.set(38, 38, 1);
  scene.add(corona);

  const picks = [sun];
  sun.userData.target = { type: 'sun', id: 'sun' };
  const objects = new Map([['sun', sun]]);
  const bodies = planets.map((planet, index) => {
    const group = new THREE.Group();
    const axial = new THREE.Group();
    axial.rotation.z = THREE.MathUtils.degToRad(planet.tiltDeg);
    group.add(axial);
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(planet.planetRadius, 48, 32),
      new THREE.MeshStandardMaterial({ map: planetTexture(planet, index), roughness: 0.92 }));
    axial.add(sphere);
    if (planet.hasRings) {
      const color = planet.id === 'saturn' ? 0xe2c993 : 0x8fb9d6;
      addRing(axial, planet.planetRadius, 1.35, 1.49, color, 0.24);
      addRing(axial, planet.planetRadius, 1.57, planet.id === 'saturn' ? 2.01 : 1.74, color, 0.39);
      addRing(axial, planet.planetRadius, 2.08, 2.12, color, 0.30);
    }
    if (planet.id === 'earth') {
      addRing(axial, planet.planetRadius, 1.29, 1.32, 0xa9eaff, 0.78);
      addRing(axial, planet.planetRadius, 1.23, 1.38, 0x76bcff, 0.11);
    }
    scene.add(group, orbitLine(planet.orbitRadius, 0x9da8bb, 0.26));
    const pick = new THREE.Mesh(
      new THREE.SphereGeometry(Math.max(planet.planetRadius * 1.3, 1.6), 12, 8),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    pick.userData.target = { type: 'planet', id: planet.id };
    group.add(pick);
    picks.push(pick);
    objects.set(planet.id, group);
    return { data: planet, group, spinner: sphere, phase: INITIAL_PHASES[index] ?? index, tilt: 0 };
  });
  for (const fleet of fleets) {
    const group = flagship(fleet);
    const tilt = THREE.MathUtils.degToRad(fleet.orbitInclination);
    const pick = new THREE.Mesh(new THREE.SphereGeometry(3.25, 12, 8), new THREE.MeshBasicMaterial({ visible: false }));
    pick.userData.target = { type: 'fleet', id: fleet.id };
    group.add(pick);
    picks.push(pick);
    objects.set(fleet.id, group);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: corona.material.map, color: FLEET_COLORS[fleet.faction], opacity: 0.33,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    sprite.position.set(0, 0, -2.0);
    sprite.scale.set(8, 8, 1);
    group.add(sprite);
    scene.add(group, orbitLine(fleet.orbitRadius, FLEET_COLORS[fleet.faction], 0.23, tilt));
    bodies.push({ data: fleet, group, phase: fleet.orbitPhase, tilt });
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const center = new THREE.Vector3();
  const origin = new THREE.Vector3();
  const projected = new THREE.Vector3();
  const nextPoint = new THREE.Vector3();
  const goal = new THREE.Spherical(240, 0.88, 0.16);
  const current = goal.clone();
  let overviewDistance = 240;
  let focusId = null;
  let drag = null;
  let paused = reducedMotion.matches;
  let userChosePlayback = false;
  let visible = true;
  let frameId = 0;
  let lastTime = 0;
  let disposed = false;
  let elapsed = 0;

  function updateBodies() {
    for (const { data, group, spinner, phase, tilt } of bodies) {
      const angle = phase + elapsed * data.orbitSpeed * 0.30;
      orbitalPosition(data.orbitRadius, angle, tilt, group.position);
      if (spinner) spinner.rotation.y = phase + elapsed * data.rotationSpeed * 2;
      else group.lookAt(orbitalPosition(data.orbitRadius, angle + 0.035, tilt, nextPoint));
    }
    belt.rotation.y = elapsed * 0.018;
    sun.rotation.y = elapsed * 0.07;
    const pulse = 38 + Math.sin(elapsed * 1.8) * 1.8;
    corona.scale.set(pulse, pulse, 1);
  }

  function requestFrame() {
    if (!disposed && visible && !document.hidden && !frameId) frameId = requestAnimationFrame(draw);
  }

  function draw(time) {
    frameId = 0;
    const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 1 / 60;
    lastTime = time;
    if (!paused) elapsed += dt;
    updateBodies();
    const target = objects.get(focusId)?.position || origin;
    const gain = reducedMotion.matches ? 1 : 1 - Math.exp(-8 * dt);
    current.radius = THREE.MathUtils.lerp(current.radius, goal.radius, gain);
    current.phi = THREE.MathUtils.lerp(current.phi, goal.phi, gain);
    current.theta = THREE.MathUtils.lerp(current.theta, goal.theta, gain);
    center.lerp(target, gain);
    camera.position.setFromSpherical(current).add(center);
    camera.lookAt(center);
    renderer.render(scene, camera);
    const moving = Math.abs(current.radius - goal.radius) > 0.025 ||
      Math.abs(current.phi - goal.phi) > 0.0005 || Math.abs(current.theta - goal.theta) > 0.0005 ||
      center.distanceToSquared(target) > 0.0005;
    if (!paused || moving) requestFrame();
    else lastTime = 0;
  }

  function resize() {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    const previous = overviewDistance;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    overviewDistance = Math.max(185, 113 / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect));
    if (!focusId && (Math.abs(goal.radius - previous) < 1 || !lastTime)) {
      goal.radius = overviewDistance;
      if (!lastTime) current.radius = overviewDistance;
    }
    renderer.setSize(width, height, false);
    requestFrame();
  }

  function describe(event, lock) {
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(picks, false)[0]?.object;
    if (!hit) {
      onTarget(null, null, lock);
      return;
    }
    hit.getWorldPosition(projected).project(camera);
    onTarget(hit.userData.target, {
      x: rect.left + (projected.x + 1) * rect.width / 2,
      y: rect.top + (1 - projected.y) * rect.height / 2,
      pointerX: event.clientX,
      pointerY: event.clientY,
    }, lock);
  }

  const listeners = { signal: events.signal };
  canvas.addEventListener('pointerdown', (event) => {
    if (drag || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
    canvas.setPointerCapture(event.pointerId);
  }, listeners);
  canvas.addEventListener('pointermove', (event) => {
    if (!drag) {
      if (event.pointerType === 'mouse' || event.pointerType === 'pen') describe(event, false);
      return;
    }
    if (drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    if (!drag.moved) onTarget(null, null, false);
    drag.moved = true;
    drag.x = event.clientX;
    drag.y = event.clientY;
    goal.theta -= dx * 0.007;
    goal.phi = THREE.MathUtils.clamp(goal.phi - dy * 0.006, 0.19, Math.PI - 0.21);
    requestFrame();
  }, listeners);
  canvas.addEventListener('pointerup', (event) => {
    if (drag?.id !== event.pointerId) return;
    const moved = drag.moved;
    drag = null;
    if (!moved) describe(event, true);
  }, listeners);
  canvas.addEventListener('lostpointercapture', () => { drag = null; }, listeners);
  canvas.addEventListener('pointerleave', () => { if (!drag) onTarget(null, null, false); }, listeners);
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    const delta = event.deltaY * (event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? 240 : 1);
    goal.radius = THREE.MathUtils.clamp(goal.radius * Math.exp(delta * 0.0013), 9, Math.max(520, overviewDistance));
    requestFrame();
  }, { ...listeners, passive: false });

  const observer = new ResizeObserver(resize);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    lastTime = 0;
    requestFrame();
  });
  observer.observe(host);
  visibility.observe(host);
  reducedMotion.addEventListener('change', () => {
    if (!userChosePlayback || reducedMotion.matches) paused = reducedMotion.matches;
    host.dispatchEvent(new CustomEvent('solar-playback', { detail: { paused } }));
    requestFrame();
  }, listeners);
  document.addEventListener('visibilitychange', () => {
    lastTime = 0;
    requestFrame();
  }, listeners);
  resize();

  return {
    get paused() { return paused; },
    togglePlayback() {
      userChosePlayback = true;
      paused = !paused;
      requestFrame();
      return paused;
    },
    focus(id) {
      if (!objects.has(id)) return;
      focusId = id;
      const planet = planets.find((item) => item.id === id);
      goal.radius = Math.max(15, planet ? planet.planetRadius * 8.5 : id === 'sun' ? 25 : 19);
      requestFrame();
    },
    reset() {
      focusId = null;
      goal.set(overviewDistance, 0.88, 0.16);
      requestFrame();
    },
    dispose() {
      disposed = true;
      events.abort();
      observer.disconnect();
      visibility.disconnect();
      cancelAnimationFrame(frameId);
      const geometries = new Set();
      const materials = new Set();
      const textures = new Set();
      scene.traverse((object) => {
        if (object.geometry) geometries.add(object.geometry);
        if (object.material) materials.add(object.material);
      });
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) {
        if (material.map) textures.add(material.map);
        material.dispose();
      }
      for (const texture of textures) texture.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
