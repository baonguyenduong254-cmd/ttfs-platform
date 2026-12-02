import { FACTIONS, TACTICAL_SECTORS, MISSIONS, CHARACTERS, ARSENAL, getFactionById } from '../data/world-data.js';
import { CHAPTERS, getChapterById } from '../data/chapters.js';
import { renderEmblem } from '../data/emblems.js';
import { MAP_VIEWBOX, SPLIT_CUTS, WORLD_MAP_FEATURES, projectLonLat } from '../data/world-map-paths.js';
import { mountThreeHero } from './three-hero.js';
import { initTacticalCursor } from './cursor-fx.js';
import {
  animateEntryScene,
  animateFactionsScene,
  animateFactionSelectPulse,
  animateTrailerBeat,
  animateCommandScene,
  animateReaderScene,
} from './motion-fx.js';

let cleanupThreeHero = null;
const lastMotionView = {
  scene: null,
  factionId: null,
  commandTab: null,
  arsenalFilter: null,
  chapterId: null,
};

function unmountThreeHero() {
  if (cleanupThreeHero) {
    cleanupThreeHero();
    cleanupThreeHero = null;
  }
}

const STORAGE_PROGRESS_KEY = 'ttfs-reading-progress-v1';
const STORAGE_STATIC_KEY = 'ttfs-crt-static-mode';
const TRAILER_DURATION_MS = 30000;

const appEl = document.getElementById('app');
const mainEl = document.getElementById('main-content');
const announcerEl = document.getElementById('scene-announcer');

const state = {
  scene: 'entry', // entry | factions | trailer | command | reader
  factionId: 'nation',
  hoveredFactionId: null,
  commandTab: 'map', // map | arsenal | characters
  arsenalFilter: 'all', // all | ground | air-naval | structures
  mapLayer: 'surface', // surface | upperSky
  selectedSectorId: 'india-partition',
  selectedMissionId: MISSIONS.nation[0].id,
  selectedCharacterId: CHARACTERS.nation[0].id,
  chapterId: CHAPTERS[0].id,
  fontSize: 17,
  crtMode: loadCrtMode(),
  trailer: {
    playing: false,
    elapsedMs: 0,
    timerId: null,
    lastTick: 0,
    audioOn: false,
    audioCtx: null,
    gainNode: null,
  },
};

function loadCrtMode() {
  try {
    return localStorage.getItem(STORAGE_STATIC_KEY) || 'normal';
  } catch {
    return 'normal';
  }
}

function saveCrtMode(mode) {
  state.crtMode = mode;
  try {
    localStorage.setItem(STORAGE_STATIC_KEY, mode);
  } catch {
    // Ignore storage quota errors
  }
  applyCrtBodyClass();
}

function applyCrtBodyClass() {
  document.body.classList.remove('static-off', 'static-subtle');
  if (state.scene === 'reader') {
    if (state.crtMode === 'off' || state.crtMode === 'normal') {
      document.body.classList.add('static-off');
    } else if (state.crtMode === 'subtle') {
      document.body.classList.add('static-subtle');
    }
  } else if (state.crtMode === 'off') {
    document.body.classList.add('static-off');
  }
}

function saveReadingProgress(chapterId) {
  try {
    localStorage.setItem(
      STORAGE_PROGRESS_KEY,
      JSON.stringify({ chapterId, updatedAt: new Date().toISOString() })
    );
  } catch {
    // Ignore storage restrictions
  }
}

function loadReadingProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_PROGRESS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.chapterId || null;
  } catch {
    return null;
  }
}

function applyFactionTheme(factionId) {
  const faction = getFactionById(factionId);
  document.documentElement.style.setProperty('--faction-accent', faction.color);
  document.documentElement.style.setProperty('--faction-dim', `${faction.color}36`);
  appEl.style.setProperty('--faction-accent', faction.color);
  appEl.style.setProperty('--faction-dim', `${faction.color}36`);
}

function announce(text) {
  if (announcerEl) {
    announcerEl.textContent = text;
  }
}

function triggerSyncTear() {
  mainEl.classList.remove('crt-tear-active');
  void mainEl.offsetWidth;
  mainEl.classList.add('crt-tear-active');
}

function stopTrailerAudio() {
  if (state.trailer.audioCtx) {
    try {
      state.trailer.audioCtx.close();
    } catch {
      // Ignore
    }
  }
  state.trailer.audioCtx = null;
  state.trailer.gainNode = null;
  state.trailer.audioOn = false;
}

function toggleTrailerAudio() {
  if (state.trailer.audioOn) {
    stopTrailerAudio();
    render();
    return;
  }
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = state.factionId === 'nation' ? 58 : state.factionId === 'organization' ? 82 : 69;
    gain.gain.value = 0.025;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    state.trailer.audioCtx = ctx;
    state.trailer.gainNode = gain;
    state.trailer.audioOn = true;
    render();
  } catch {
    state.trailer.audioOn = false;
  }
}

function stopTrailerEngine() {
  if (state.trailer.timerId !== null) {
    clearInterval(state.trailer.timerId);
    state.trailer.timerId = null;
  }
  state.trailer.playing = false;
  stopTrailerAudio();
}

function startTrailerEngine(reset = false) {
  stopTrailerEngine();
  if (reset) {
    state.trailer.elapsedMs = 0;
  }
  state.trailer.playing = true;
  state.trailer.lastTick = Date.now();
  state.trailer.timerId = setInterval(() => {
    const now = Date.now();
    const delta = now - state.trailer.lastTick;
    state.trailer.lastTick = now;
    state.trailer.elapsedMs = Math.min(TRAILER_DURATION_MS, state.trailer.elapsedMs + delta);
    updateTrailerDomInPlace();
    if (state.trailer.elapsedMs >= TRAILER_DURATION_MS) {
      stopTrailerEngine();
      updateTrailerDomInPlace();
    }
  }, 100);
}

function formatTimecode(ms) {
  const clamped = Math.max(0, Math.min(TRAILER_DURATION_MS, ms));
  const totalSec = Math.floor(clamped / 1000);
  const tenths = Math.floor((clamped % 1000) / 100);
  const secStr = String(totalSec).padStart(2, '0');
  return `00:${secStr}.${tenths}`;
}

function getActiveTrailerBeat(faction, elapsedMs) {
  const sec = elapsedMs / 1000;
  return (
    faction.trailerBeats.find((b) => sec >= b.startSec && sec < b.endSec) ||
    faction.trailerBeats[faction.trailerBeats.length - 1]
  );
}

function updateTrailerDomInPlace() {
  if (state.scene !== 'trailer') return;
  const faction = getFactionById(state.factionId);
  const beat = getActiveTrailerBeat(faction, state.trailer.elapsedMs);
  const tcEl = document.getElementById('trailer-timecode');
  const fillEl = document.getElementById('trailer-progress-fill');
  const kickerEl = document.getElementById('trailer-beat-kicker');
  const headEl = document.getElementById('trailer-beat-headline');
  const capEl = document.getElementById('trailer-beat-caption');
  const vpEl = document.getElementById('trailer-viewport');
  const playBtn = document.getElementById('trailer-play-btn');

  const headChanged = Boolean(headEl && headEl.textContent !== beat.headline);
  if (tcEl) tcEl.textContent = `${formatTimecode(state.trailer.elapsedMs)} / 00:30.0`;
  if (fillEl) fillEl.style.width = `${(state.trailer.elapsedMs / TRAILER_DURATION_MS) * 100}%`;
  if (kickerEl && kickerEl.textContent !== beat.kicker) kickerEl.textContent = beat.kicker;
  if (headChanged) headEl.textContent = beat.headline;
  if (capEl && capEl.textContent !== beat.caption) capEl.textContent = beat.caption;
  if (vpEl) vpEl.classList.toggle('is-playing', state.trailer.playing);
  if (playBtn) playBtn.textContent = state.trailer.playing ? 'PAUSE' : state.trailer.elapsedMs >= TRAILER_DURATION_MS ? 'PLAY AGAIN' : 'PLAY';
  if (headChanged) animateTrailerBeat(mainEl);
}

function syncFactionSelections(factionId, forceSector = false) {
  const chars = CHARACTERS[factionId] || CHARACTERS.nation;
  if (!chars.some((c) => c.id === state.selectedCharacterId)) {
    state.selectedCharacterId = chars[0].id;
  }
  const fMissions = MISSIONS[factionId] || MISSIONS.nation;
  if (!fMissions.some((m) => m.id === state.selectedMissionId)) {
    state.selectedMissionId = fMissions[0].id;
  }
  if (forceSector) {
    const matchingSector = TACTICAL_SECTORS.find((s) => s.controller === factionId);
    if (matchingSector) {
      state.selectedSectorId = matchingSector.id;
    }
  }
}

function navigate(next, updateHash = true) {
  const prevScene = state.scene;
  const prevFaction = state.factionId;
  if (prevScene === 'trailer' && next.scene !== 'trailer') {
    stopTrailerEngine();
  }
  Object.assign(state, next);

  if (next.factionId) {
    syncFactionSelections(next.factionId, prevScene !== 'command' || prevFaction !== next.factionId);
  }

  applyFactionTheme(state.factionId);
  applyCrtBodyClass();

  if (updateHash) {
    let hash = '#entry';
    if (state.scene === 'factions') hash = '#factions';
    else if (state.scene === 'trailer') hash = `#trailer/${state.factionId}`;
    else if (state.scene === 'command') hash = `#command/${state.factionId}/${state.commandTab}`;
    else if (state.scene === 'reader') hash = `#read/${state.chapterId}`;
    if (window.location.hash !== hash) {
      window.location.hash = hash;
    }
  }

  if (state.scene === 'trailer') {
    startTrailerEngine(true);
  }
  if (state.scene === 'reader') {
    saveReadingProgress(state.chapterId);
  }

  render();
  if (prevScene !== state.scene) {
    triggerSyncTear();
    mainEl.focus({ preventScroll: true });
  }
}

function parseHash() {
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw || raw === 'entry') return { scene: 'entry' };
  const parts = raw.split('/');
  if (parts[0] === 'factions') return { scene: 'factions' };
  if (parts[0] === 'trailer') {
    const f = getFactionById(parts[1]).id;
    return { scene: 'trailer', factionId: f };
  }
  if (parts[0] === 'command') {
    const f = getFactionById(parts[1]).id;
    const tab = ['map', 'arsenal', 'characters'].includes(parts[2]) ? parts[2] : 'map';
    return { scene: 'command', factionId: f, commandTab: tab };
  }
  if (parts[0] === 'read') {
    const c = getChapterById(parts[1]).id;
    return { scene: 'reader', chapterId: c };
  }
  return { scene: 'entry' };
}

/* ============================================================
   STAGE 1: STARTING SCENE (Asymmetric AAA Title Screen + 3D Triangle)
   ============================================================ */
function renderEntryScene() {
  mainEl.innerHTML = `
    <section class="scene-entry" aria-label="The Two Faces Sky Opening">
      <!-- Vivid True-Color Glitching Future-Tech Dominion Spire Wallpaper -->
      <div class="entry-wallpaper-stage" aria-hidden="true">
        <div class="entry-wallpaper-base"></div>
        <div class="entry-wallpaper-glitch entry-wallpaper-glitch--a"></div>
        <div class="entry-wallpaper-glitch entry-wallpaper-glitch--b"></div>
        <div class="entry-wallpaper-band"></div>
        <div id="entry-three-host" class="entry-three-host"></div>
        <div class="entry-wallpaper-scrim"></div>
      </div>

      <header class="entry-topbar">
        <span class="telemetry-kicker">THE TWO FACES SKY · BY DOKUTAH W.S</span>
      </header>

      <div class="entry-main-grid">
        <div class="entry-hero-column">
          <div class="entry-hero-card">
            <h1 class="entry-title">The Two Faces Sky</h1>
            <p class="entry-tagline">From the frost of myths, that war begins once more.</p>
            <div class="entry-cta-row">
              <button type="button" class="btn btn-primary btn-dive" data-action="enter-factions">
                DIVE INTO THE NEW WORLD ORDER
              </button>
            </div>
          </div>
        </div>

        <div class="entry-triangle-column">
          <div class="triangle-stage" role="group" aria-label="Three Faction 3D Emblems Triangle">
            <svg class="triangle-svg" viewBox="0 0 420 364" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <polygon points="210,55 67,303 353,303" stroke="rgba(236,238,240,0.62)" stroke-width="1.6" fill="rgba(14,16,20,0.44)" />
              <polygon points="210,104 114,270 306,270" stroke="rgba(236,238,240,0.22)" stroke-width="1" stroke-dasharray="4 4" fill="none" />
              <line x1="210" y1="55" x2="210" y2="210" stroke="rgba(236,238,240,0.28)" stroke-width="1" />
              <line x1="67" y1="303" x2="210" y2="210" stroke="rgba(236,238,240,0.28)" stroke-width="1" />
              <line x1="353" y1="303" x2="210" y2="210" stroke="rgba(236,238,240,0.28)" stroke-width="1" />
              <circle cx="210" cy="210" r="18" stroke="rgba(236,238,240,0.46)" stroke-width="1.2" />
              <line x1="186" y1="210" x2="234" y2="210" stroke="rgba(236,238,240,0.54)" stroke-width="1" />
            </svg>

            ${FACTIONS.map((f) => `
              <button
                type="button"
                class="triangle-vertex-btn ${state.hoveredFactionId === f.id ? 'is-active' : ''}"
                data-faction="${f.id}"
                data-action="inspect-vertex"
                aria-label="${f.name}"
                style="color: ${f.color}"
              >
                ${renderEmblem(f.id)}
                <span class="triangle-vertex-label">${f.shortName}</span>
              </button>
            `).join('')}
          </div>
        </div>
      </div>
    </section>
  `;
  announce('The Two Faces Sky starting scene loaded');
}

/* ============================================================
   STAGE 2: CHOOSE YOUR FACTION (Red Alert 3 Vertical Frames)
   ============================================================ */
function renderFactionPillarHud(factionId) {
  if (factionId === 'nation') {
    return `
      <svg class="faction-pillar-hud" viewBox="0 0 300 400" preserveAspectRatio="none" fill="none" aria-hidden="true">
        <path d="M12 34V12H36M288 34V12H264M12 366V388H36M288 366V388H264" stroke="currentColor" stroke-width="2" />
        <path d="M22 22H44V44M278 22H256V44" stroke="currentColor" stroke-width="1" stroke-opacity="0.7" />
        <path d="M96 14L150 28L204 14" stroke="currentColor" stroke-width="2" />
        <path d="M120 22H180" stroke="currentColor" stroke-width="1" stroke-dasharray="6 4" stroke-opacity="0.75" />
      </svg>
    `;
  }
  if (factionId === 'organization') {
    return `
      <svg class="faction-pillar-hud" viewBox="0 0 300 400" preserveAspectRatio="none" fill="none" aria-hidden="true">
        <path d="M10 38V18L18 10H42M290 38V18L282 10H258M10 362V382L18 390H42M290 362V382L282 390H258" stroke="currentColor" stroke-width="2.2" />
        <line x1="18" y1="68" x2="18" y2="332" stroke="currentColor" stroke-width="1.2" stroke-opacity="0.55" />
        <line x1="282" y1="68" x2="282" y2="332" stroke="currentColor" stroke-width="1.2" stroke-opacity="0.55" />
        <path d="M116 12H184M132 18H168" stroke="currentColor" stroke-width="2" />
      </svg>
    `;
  }
  return `
    <svg class="faction-pillar-hud" viewBox="0 0 300 400" preserveAspectRatio="none" fill="none" aria-hidden="true">
      <path d="M12 32V12H42M288 32V12H258M12 368V388H42M288 368V388H258" stroke="currentColor" stroke-width="2" />
      <path d="M56 14H244" stroke="currentColor" stroke-width="1.6" stroke-dasharray="10 6" />
      <path d="M72 22L82 14M92 22L102 14M228 22L218 14M208 22L198 14" stroke="currentColor" stroke-width="1.6" stroke-opacity="0.85" />
      <!-- Subtle B-2 Spirit flying-wing radar silhouette & Aegis lock telemetry -->
      <path d="M150 56L218 82L186 88L168 81L150 90L132 81L114 88L82 82Z" stroke="currentColor" stroke-width="1.35" stroke-opacity="0.68" fill="currentColor" fill-opacity="0.06" />
      <path d="M150 42V50M150 96V104M126 72H134M166 72H174" stroke="currentColor" stroke-width="1.2" stroke-opacity="0.72" />
      <path d="M22 190H34M266 190H278" stroke="currentColor" stroke-width="1.5" stroke-opacity="0.8" />
      <circle cx="150" cy="24" r="2.8" fill="currentColor" />
    </svg>
  `;
}

function renderFactionsScene() {
  const active = getFactionById(state.factionId);

  mainEl.innerHTML = `
    <section class="scene-factions" aria-label="Choose Your Faction">
      <header class="section-header">
        <div>
          <span class="telemetry-kicker">FROM THE GROUND TO THE DIVIDED SKY · FROM HORIZON TO ZENITH</span>
          <h1 class="section-title">Choose Your Faction</h1>
        </div>
      </header>

      <div class="faction-columns" role="radiogroup" aria-label="Available Factions">
        ${FACTIONS.map((f) => {
          const isSelected = f.id === active.id;
          return `
            <button
              type="button"
              role="radio"
              aria-checked="${isSelected}"
              class="faction-pillar ${isSelected ? 'is-selected' : ''}"
              style="--pillar-color: ${f.color}"
              data-action="select-faction"
              data-faction="${f.id}"
            >
              <img
                class="faction-pillar-art"
                src="${f.portrait}"
                alt="${f.portraitAlt}"
                loading="eager"
              />
              <div class="faction-pillar-scrim" aria-hidden="true"></div>
              ${renderFactionPillarHud(f.id)}
              <div class="faction-pillar-content">
                <div class="faction-pillar-emblem" style="color: ${f.color}">
                  ${renderEmblem(f.id)}
                </div>
                <h2 class="faction-pillar-name">${f.name}</h2>
              </div>
            </button>
          `;
        }).join('')}
      </div>

      <div class="faction-briefing-bar" style="border-left: 4px solid ${active.color}">
        <div class="briefing-copy">
          <h2>${active.name}</h2>
          <p>${active.summary}</p>
          <div class="briefing-meta-grid briefing-meta-grid--2col">
            <div>
              <span class="briefing-metric-label">Doctrine</span>
              <span class="briefing-metric-val">${active.doctrine}</span>
            </div>
            <div>
              <span class="briefing-metric-label">Primary Force</span>
              <span class="briefing-metric-val">${active.strength}</span>
            </div>
          </div>
        </div>

        <div class="briefing-actions">
          <button type="button" class="btn btn-ghost" data-action="back-entry">
            BACK
          </button>
          <button type="button" class="btn btn-primary" data-action="launch-trailer">
            SELECT FACTION
          </button>
        </div>
      </div>
    </section>
  `;
  announce(`Choose your faction. Currently selected: ${active.name}`);
}

/* ============================================================
   STAGE 3: 30-SECOND FACTION TRAILER
   ============================================================ */
function renderTrailerScene() {
  const faction = getFactionById(state.factionId);
  const beat = getActiveTrailerBeat(faction, state.trailer.elapsedMs);
  const pct = (state.trailer.elapsedMs / TRAILER_DURATION_MS) * 100;

  mainEl.innerHTML = `
    <section class="scene-trailer" aria-label="${faction.name} 30-Second Briefing Trailer">
      <header class="section-header">
        <div>
          <span class="telemetry-kicker">${faction.frequency}</span>
          <h1 class="section-title">${faction.name} — 30s Transmission</h1>
        </div>
        <button type="button" class="btn btn-primary" data-action="skip-trailer">
          SKIP TRAILER →
        </button>
      </header>

      <div id="trailer-viewport" class="trailer-viewport ${state.trailer.playing ? 'is-playing' : ''}">
        <img class="trailer-bg-art" src="${faction.portrait}" alt="${faction.portraitAlt}" />
        <div class="trailer-scrim" aria-hidden="true"></div>

        <div class="trailer-hud-top">
          <span class="trailer-rec-pill">
            <span class="trailer-rec-dot" aria-hidden="true"></span>
            FACTION BRIEFING FEED
          </span>
          <span id="trailer-timecode" class="tabular">${formatTimecode(state.trailer.elapsedMs)} / 00:30.0</span>
        </div>

        <div class="trailer-beat-center">
          <div class="trailer-beat-emblem" style="color: ${faction.color}">
            ${renderEmblem(faction.id)}
          </div>
          <div id="trailer-beat-kicker" class="trailer-beat-kicker">${beat.kicker}</div>
          <h2 id="trailer-beat-headline" class="trailer-beat-headline">${beat.headline}</h2>
          <p id="trailer-beat-caption" class="trailer-beat-caption">${beat.caption}</p>
        </div>

        <div class="trailer-hud-bottom">
          <div class="trailer-progress-track" aria-hidden="true">
            <div id="trailer-progress-fill" class="trailer-progress-fill" style="width: ${pct}%"></div>
          </div>
          <div class="trailer-controls">
            <div class="trailer-controls-left">
              <button type="button" id="trailer-play-btn" class="btn" data-action="trailer-toggle-play">
                ${state.trailer.playing ? 'PAUSE' : 'PLAY'}
              </button>
              <button type="button" class="btn btn-ghost" data-action="trailer-replay">
                REPLAY 00:00
              </button>
              <button type="button" class="btn btn-ghost" data-action="trailer-audio">
                SIGNAL DRONE: ${state.trailer.audioOn ? 'ON' : 'OFF'}
              </button>
            </div>
            <button type="button" class="btn btn-accent" data-action="skip-trailer">
              ENTER TACTICAL COMMAND →
            </button>
          </div>
        </div>
      </div>
    </section>
  `;
  announce(`${faction.name} 30 second briefing trailer playing`);
}

/* ============================================================
   STAGE 4: COMMAND HUB (Full-Width War Room Map + Bottom Deck)
   ============================================================ */
function renderCommandScene() {
  const faction = getFactionById(state.factionId);

  mainEl.innerHTML = `
    <section class="scene-command" aria-label="${faction.name} Command Hub">
      <header class="command-header">
        <button
          type="button"
          class="command-faction-switch"
          data-action="cycle-faction"
          title="Click emblem to switch faction"
          aria-label="Switch faction. Current: ${faction.name}"
        >
          <span class="command-faction-emblem" style="color: ${faction.color}">
            ${renderEmblem(faction.id)}
          </span>
          <span class="command-faction-name" style="color: ${faction.color}">${faction.name}</span>
          <span class="command-cycle-hint" aria-hidden="true">⇄</span>
        </button>

        <nav class="command-tabs" aria-label="Command Modules">
          <button type="button" class="command-tab ${state.commandTab === 'map' ? 'is-active' : ''}" data-action="switch-tab" data-tab="map">
            Tactical Map
          </button>
          <button type="button" class="command-tab ${state.commandTab === 'arsenal' ? 'is-active' : ''}" data-action="switch-tab" data-tab="arsenal">
            Arsenal
          </button>
          <button type="button" class="command-tab ${state.commandTab === 'characters' ? 'is-active' : ''}" data-action="switch-tab" data-tab="characters">
            Characters
          </button>
        </nav>

        <div class="command-actions">
          <button type="button" class="btn btn-novel" data-action="open-reader" data-chapter="${state.chapterId}">
            READ NOVEL
          </button>
        </div>
      </header>

      ${state.commandTab === 'map' ? renderTacticalMapView() : ''}
      ${state.commandTab === 'arsenal' ? renderArsenalView(faction) : ''}
      ${state.commandTab === 'characters' ? renderCharactersView(faction) : ''}
    </section>
  `;
  announce(`${faction.name} ${state.commandTab} module`);
}

function buildGraticuleLines() {
  const lines = [];
  for (let lon = -150; lon <= 150; lon += 30) {
    const p = projectLonLat(lon, 0);
    lines.push(`<line x1="${p.x}" y1="0" x2="${p.x}" y2="${MAP_VIEWBOX.height}" />`);
  }
  for (let lat = -40; lat <= 60; lat += 20) {
    const p = projectLonLat(0, lat);
    lines.push(`<line x1="0" y1="${p.y}" x2="${MAP_VIEWBOX.width}" y2="${p.y}" />`);
  }
  return lines.join('');
}

// Strategic War Room tactical arcs connecting key sectors (RA3 Uprising / COD style)
const TACTICAL_ARCS = [
  { from: 'siberian-east', to: 'india-partition', faction: 'nation', lift: 70 },
  { from: 'australis-rim', to: 'india-partition', faction: 'nation', lift: 65 },
  { from: 'euro-ural', to: 'mena-africa', faction: 'organization', lift: 45 },
  { from: 'mena-africa', to: 'india-partition', faction: 'organization', lift: 65 },
  { from: 'americas-north', to: 'americas-south', faction: 'united', lift: 60 },
  { from: 'euro-ural', to: 'siberian-east', faction: 'conflict', lift: 75 },
];

function buildVectorArcsSvg(activeFactionId) {
  const byId = new Map(TACTICAL_SECTORS.map((s) => [s.id, s]));
  return TACTICAL_ARCS.map((arc) => {
    const a = byId.get(arc.from);
    const b = byId.get(arc.to);
    if (!a || !b) return '';
    const p1 = projectLonLat(a.lon, a.lat);
    const p2 = projectLonLat(b.lon, b.lat);
    const mx = ((p1.x + p2.x) / 2).toFixed(1);
    const my = (Math.min(p1.y, p2.y) - arc.lift).toFixed(1);
    const isActive = arc.faction === activeFactionId || arc.faction === 'conflict';
    const cls = `map-vector-arc is-${arc.faction} ${isActive ? 'is-active' : ''}`;
    return `<path class="${cls}" d="M${p1.x},${p1.y} Q${mx},${my} ${p2.x},${p2.y}" />`;
  }).join('');
}

const GRATICULE_SVG = buildGraticuleLines();
const EQUATOR_Y = projectLonLat(0, 0).y;

function renderTacticalMapView() {
  const sector = TACTICAL_SECTORS.find((s) => s.id === state.selectedSectorId) || TACTICAL_SECTORS[0];
  const layerData = sector[state.mapLayer];
  const controllerFaction = getFactionById(sector.controller);
  const activeFaction = getFactionById(state.factionId);
  const factionMissions = MISSIONS[activeFaction.id] || [];
  const activeMission = factionMissions.find((m) => m.id === state.selectedMissionId) || factionMissions[0];
  const missionSector = TACTICAL_SECTORS.find((s) => s.id === activeMission?.sectorId);

  return `
    <div class="tactical-layout tactical-layout--warroom">
      <!-- FULL-WIDTH VECTOR WAR ROOM MAP -->
      <div class="map-frame">
        <div class="map-toolbar">
          <div class="map-uplink-status">
            <span class="hud-led hud-led--blink" aria-hidden="true"></span>
            <span class="telemetry-kicker">SAT-UPLINK // LIVE THEATER TRACKING</span>
          </div>
          <div class="layer-toggle-group" role="group" aria-label="Sky Layer Toggle">
            <button
              type="button"
              class="btn ${state.mapLayer === 'surface' ? 'btn-primary' : 'btn-ghost'}"
              data-action="set-map-layer"
              data-layer="surface"
            >
              SURFACE THEATER
            </button>
            <button
              type="button"
              class="btn ${state.mapLayer === 'upperSky' ? 'btn-primary' : 'btn-ghost'}"
              data-action="set-map-layer"
              data-layer="upperSky"
            >
              UPPER SKY-RING
            </button>
          </div>
        </div>

        <div class="map-canvas map-canvas--vector" data-layer="${state.mapLayer}">
          <svg
            class="ttfs-vector-map"
            viewBox="0 0 ${MAP_VIEWBOX.width} ${MAP_VIEWBOX.height}"
            preserveAspectRatio="xMidYMid meet"
            role="img"
            aria-label="Vector geopolitical map of Earth showing N.A.T.I.O.N, O.R.G.A.N.I.Z.A.T.I.O.N, and U.N.I.T.E.D territories"
          >
            <defs>
              <radialGradient id="ttfs-ocean-grad" cx="50%" cy="44%" r="68%">
                <stop offset="0%" stop-color="#191c21" />
                <stop offset="65%" stop-color="#121418" />
                <stop offset="100%" stop-color="#0b0c0f" />
              </radialGradient>

              <linearGradient id="ttfs-fill-nation" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#8b262c" />
                <stop offset="100%" stop-color="#5a181d" />
              </linearGradient>

              <linearGradient id="ttfs-fill-organization" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#4e43a8" />
                <stop offset="100%" stop-color="#2e276b" />
              </linearGradient>

              <linearGradient id="ttfs-fill-united" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#9e762c" />
                <stop offset="100%" stop-color="#664b1a" />
              </linearGradient>

              <clipPath id="clip-rus-west">
                <rect x="120" y="0" width="${(SPLIT_CUTS.uralX - 120).toFixed(1)}" height="${MAP_VIEWBOX.height}" />
              </clipPath>
              <clipPath id="clip-rus-east">
                <rect x="0" y="0" width="120" height="${MAP_VIEWBOX.height}" />
                <rect x="${SPLIT_CUTS.uralX}" y="0" width="${(MAP_VIEWBOX.width - SPLIT_CUTS.uralX).toFixed(1)}" height="${MAP_VIEWBOX.height}" />
              </clipPath>
              <clipPath id="clip-ind-west">
                <rect x="0" y="0" width="${SPLIT_CUTS.indiaX}" height="${MAP_VIEWBOX.height}" />
              </clipPath>
              <clipPath id="clip-ind-east">
                <rect x="${SPLIT_CUTS.indiaX}" y="0" width="${(MAP_VIEWBOX.width - SPLIT_CUTS.indiaX).toFixed(1)}" height="${MAP_VIEWBOX.height}" />
              </clipPath>
            </defs>

            <rect width="${MAP_VIEWBOX.width}" height="${MAP_VIEWBOX.height}" fill="url(#ttfs-ocean-grad)" />

            <g class="map-graticule" stroke="rgba(236, 238, 240, 0.06)" stroke-width="1">
              ${GRATICULE_SVG}
            </g>

            <g class="map-countries-layer">
              ${WORLD_MAP_FEATURES.map((feat) => {
                const isOwn = feat.faction === activeFaction.id;
                const clipAttr = feat.clipId ? `clip-path="url(#${feat.clipId})"` : '';
                return `<path
                  class="map-country is-${feat.faction} ${isOwn ? 'is-own' : ''}"
                  d="${feat.d}"
                  ${clipAttr}
                  data-action="focus-faction-territory"
                  data-faction="${feat.faction}"
                ><title>${feat.name}</title></path>`;
              }).join('')}
            </g>

            <!-- Strategic Animated Vector Strike & Supply Arcs -->
            <g class="map-vector-arcs" pointer-events="none">
              ${buildVectorArcsSvg(activeFaction.id)}
            </g>

            <!-- Blinking / Marching Partition Seams: 60.0E Urals & 78.5E Mid-India -->
            <g class="map-partition-seams" pointer-events="none">
              <line
                class="partition-seam-pulse"
                x1="${SPLIT_CUTS.uralX}"
                y1="${SPLIT_CUTS.uralTopY}"
                x2="${SPLIT_CUTS.uralX}"
                y2="${SPLIT_CUTS.uralBotY}"
                stroke="#eceef0"
                stroke-width="2.6"
                stroke-dasharray="7 5"
              />
              <line
                class="partition-seam-pulse"
                x1="${SPLIT_CUTS.indiaX}"
                y1="${SPLIT_CUTS.indiaTopY}"
                x2="${SPLIT_CUTS.indiaX}"
                y2="${SPLIT_CUTS.indiaBotY}"
                stroke="#eceef0"
                stroke-width="2.6"
                stroke-dasharray="7 5"
              />
              <line
                x1="0"
                y1="${EQUATOR_Y}"
                x2="${MAP_VIEWBOX.width}"
                y2="${EQUATOR_Y}"
                stroke="${state.mapLayer === 'upperSky' ? 'rgba(115,102,255,0.78)' : 'rgba(236,238,240,0.18)'}"
                stroke-width="${state.mapLayer === 'upperSky' ? '2.6' : '1'}"
                stroke-dasharray="10 6"
              />
            </g>
          </svg>

          <!-- Sweeping Satellite Recon Beam -->
          <div class="map-radar-sweep" aria-hidden="true"></div>

          <!-- Call of Duty / RA3 Uprising Corner HUD Reticle Brackets -->
          <div class="hud-corner hud-corner--tl" aria-hidden="true"><span>SAT-04 // RECON</span></div>
          <div class="hud-corner hud-corner--tr" aria-hidden="true"><span>LOCK: ${sector.coords}</span></div>
          <div class="hud-corner hud-corner--bl" aria-hidden="true"><span>ORBITAL LAYER: ${state.mapLayer === 'surface' ? '01' : '02'}</span></div>
          <div class="hud-corner hud-corner--br" aria-hidden="true"><span>LIVE TELEMETRY</span></div>

          ${TACTICAL_SECTORS.map((sec) => {
            const secFaction = getFactionById(sec.controller);
            const isSel = sec.id === sector.id;
            return `
              <button
                type="button"
                class="map-pin ${isSel ? 'is-selected' : ''}"
                style="left: ${sec.x}%; top: ${sec.y}%; --pin-color: ${secFaction.color}"
                data-action="select-sector"
                data-sector="${sec.id}"
                aria-label="Inspect ${sec.name}"
              >
                <span class="map-pin-pulse" aria-hidden="true"></span>
                ${isSel ? '<span class="map-pin-reticle" aria-hidden="true"></span>' : ''}
                <span class="map-pin-core"></span>
                <span class="map-pin-tag ${sec.y > 66 ? 'map-pin-tag--above' : ''}">${sec.name}</span>
              </button>
            `;
          }).join('')}
        </div>

        <div class="map-legend" role="group" aria-label="Faction Filter">
          ${FACTIONS.map((f) => `
            <button
              type="button"
              class="legend-chip ${activeFaction.id === f.id ? 'is-active' : ''}"
              style="--chip-color: ${f.color}"
              data-action="focus-faction-territory"
              data-faction="${f.id}"
            >
              <span class="legend-chip-icon" style="color: ${f.color}">
                ${renderEmblem(f.id)}
              </span>
              <span class="legend-chip-title" style="color: ${f.color}">${f.name}</span>
            </button>
          `).join('')}
        </div>
      </div>

      <!-- UNIFIED BOTTOM MISSION & SECTOR COMMAND DECK (RA3 Uprising / COD War Room) -->
      <section class="command-bottom-deck" aria-label="Sector Telemetry and Active Missions">
        <div class="deck-panel deck-panel--telemetry" id="sector-telemetry">
          <div class="deck-panel-head">
            <span class="telemetry-kicker" style="color: ${controllerFaction.color}">
              <span class="hud-led hud-led--blink" style="--led-color: ${controllerFaction.color}" aria-hidden="true"></span>
              ${state.mapLayer === 'surface' ? 'FACE 01 // SURFACE TELEMETRY' : 'FACE 02 // UPPER SKY TELEMETRY'}
            </span>
            <span class="telemetry-kicker tabular">${sector.coords}</span>
          </div>

          <h2 class="deck-sector-title">
            ${sector.name}<span class="hud-cursor" aria-hidden="true"></span>
          </h2>

          <dl class="dossier-kv">
            <div>
              <dt>Controlling Bloc</dt>
              <dd style="color: ${controllerFaction.color}">${controllerFaction.name}</dd>
            </div>
            <div>
              <dt>Altitude Band</dt>
              <dd>${layerData.altitude}</dd>
            </div>
            <div>
              <dt>Sector Status</dt>
              <dd>${layerData.status}</dd>
            </div>
          </dl>

          <p class="card-copy">${layerData.brief}</p>

          <div class="card-actions">
            <button type="button" class="btn btn-novel" data-action="open-reader" data-chapter="${sector.id === 'india-partition' ? 'ch-01' : 'prologue'}">
              READ LINKED STORY
            </button>
          </div>
        </div>

        <div class="deck-panel deck-panel--missions" id="mission-deck">
          <div class="deck-panel-head">
            <span class="telemetry-kicker" style="color: ${activeFaction.color}">
              <span class="hud-led hud-led--blink" style="--led-color: ${activeFaction.color}" aria-hidden="true"></span>
              CAMPAIGN MISSIONS // ${activeFaction.name}
            </span>
            <span class="telemetry-kicker tabular">${factionMissions.length} ACTIVE FILES</span>
          </div>

          <div class="mission-selector-list" role="radiogroup" aria-label="${activeFaction.name} Operations">
            ${factionMissions
              .map((m) => {
                const isSel = activeMission && m.id === activeMission.id;
                const statusClass = m.status.toLowerCase();
                return `
                  <button
                    type="button"
                    role="radio"
                    aria-checked="${isSel}"
                    class="mission-row ${isSel ? 'is-selected' : ''}"
                    data-action="select-mission"
                    data-mission="${m.id}"
                  >
                    <span class="mission-row-code tabular">${m.code}</span>
                    <span class="mission-row-title">${m.title}</span>
                    <span class="mission-status-badge is-${statusClass}">
                      <span class="hud-led ${m.status === 'ACTIVE' ? 'hud-led--blink' : ''}" aria-hidden="true"></span>
                      ${m.status}
                    </span>
                  </button>
                `;
              })
              .join('')}
          </div>

          ${
            activeMission
              ? `
                <div class="mission-brief-box">
                  <div class="mission-brief-meta">
                    <span class="telemetry-kicker tabular">${activeMission.code} // TARGET: ${missionSector ? missionSector.name : 'THEATER'}</span>
                  </div>
                  <p class="mission-objective"><strong>Objective:</strong> ${activeMission.objective}</p>
                  <p class="card-copy">${activeMission.brief}</p>
                  <div class="card-actions">
                    <button type="button" class="btn btn-accent" data-action="open-reader" data-chapter="${activeMission.chapterId}">
                      OPEN MISSION CHAPTER
                    </button>
                  </div>
                </div>
              `
              : ''
          }
        </div>
      </section>
    </div>
  `;
}

function renderArsenalGlyph(glyph) {
  if (glyph === 'armor') {
    return `<svg viewBox="0 0 48 32" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="6" y="16" width="36" height="10" rx="3"/><path d="M12 16 L16 9 H30 L34 16 M30 12 H46"/></svg>`;
  }
  if (glyph === 'infantry') {
    return `<svg viewBox="0 0 48 32" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="24" cy="8" r="4"/><path d="M14 28 L18 15 H30 L34 28 M24 15 V28 M18 20 L38 14"/></svg>`;
  }
  if (glyph === 'air') {
    return `<svg viewBox="0 0 48 32" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M24 4 L42 22 L28 19 L24 28 L20 19 L6 22 Z"/></svg>`;
  }
  if (glyph === 'naval') {
    return `<svg viewBox="0 0 48 32" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 20 H44 L38 28 H10 Z M16 20 V11 H32 V20 M24 11 V5"/></svg>`;
  }
  return `<svg viewBox="0 0 48 32" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M8 28 V14 L16 8 H32 L40 14 V28 H8 Z M18 28 V18 H30 V28 M24 8 V3"/></svg>`;
}

const ARSENAL_FILTERS = [
  { id: 'all', label: 'All Assets' },
  { id: 'ground', label: 'Ground Units' },
  { id: 'air-naval', label: 'Air & Naval' },
  { id: 'structures', label: 'Structures' },
];

const ARSENAL_CATEGORY_LABEL = {
  ground: 'GROUND UNIT',
  'air-naval': 'AIR & NAVAL',
  structures: 'STRUCTURE',
};

function renderArsenalView(faction) {
  const allItems = ARSENAL[faction.id] || [];
  const filtered =
    state.arsenalFilter === 'all'
      ? allItems
      : allItems.filter((item) => item.category === state.arsenalFilter);

  return `
    <div class="arsenal-shell">
      <div class="arsenal-toolbar" role="group" aria-label="Arsenal Category Filter">
        <div class="arsenal-filter-row">
          ${ARSENAL_FILTERS.map((flt) => {
            const count =
              flt.id === 'all'
                ? allItems.length
                : allItems.filter((i) => i.category === flt.id).length;
            const active = state.arsenalFilter === flt.id;
            return `
              <button
                type="button"
                class="btn ${active ? 'btn-primary' : 'btn-ghost'}"
                data-action="filter-arsenal"
                data-filter="${flt.id}"
              >
                ${flt.label} <span class="tabular">(${count})</span>
              </button>
            `;
          }).join('')}
        </div>
        <span class="telemetry-kicker" style="color: ${faction.color}">
          FORCE DOSSIER // ${faction.name}
        </span>
      </div>

      <div class="cards-grid-3">
        ${filtered
          .map(
            (item) => `
              <article class="tactical-card arsenal-card">
                <div class="arsenal-card-top">
                  <div class="arsenal-card-meta">
                    <span class="telemetry-kicker tabular">${item.code}</span>
                    <span class="status-pill">${ARSENAL_CATEGORY_LABEL[item.category] || 'ASSET'}</span>
                  </div>
                  <div class="arsenal-header-row">
                    <div class="arsenal-glyph" style="color: ${faction.color}">
                      ${renderArsenalGlyph(item.glyph)}
                    </div>
                    <div>
                      <h2 class="card-title">${item.name}</h2>
                      <p class="arsenal-role">${item.role}</p>
                    </div>
                  </div>
                  <p class="card-copy">${item.summary}</p>
                </div>

                <div class="arsenal-card-bottom">
                  <div class="arsenal-stats" aria-label="Combat Specifications">
                    ${item.stats
                      .map(
                        (st) => `
                          <div class="arsenal-stat-row">
                            <span class="arsenal-stat-label">${st.label}</span>
                            <div class="stat-bar-track" aria-hidden="true">
                              <div class="stat-bar-fill" style="width: ${st.value}%; background: ${faction.color}"></div>
                            </div>
                            <span class="arsenal-stat-val tabular">${st.value}</span>
                          </div>
                        `
                      )
                      .join('')}
                  </div>
                  <div class="arsenal-ability">
                    ${item.ability}
                  </div>
                </div>
              </article>
            `
          )
          .join('')}
      </div>
    </div>
  `;
}

function renderCharactersView(faction) {
  const list = CHARACTERS[faction.id] || [];
  return `
    <div class="cards-grid-3">
      ${list
        .map((ch) => {
          const isSel = ch.id === state.selectedCharacterId;
          return `
            <article class="tactical-card ${isSel ? 'is-selected' : ''}">
              <div>
                <span class="telemetry-kicker" style="color: ${faction.color}">${ch.callsign}</span>
                <h2 class="card-title" style="margin-top:4px;">${ch.name}</h2>
                <p class="card-copy" style="margin-top:4px;">${ch.role}</p>
                <p class="telemetry-kicker" style="margin-top:8px;">CLEARANCE: ${ch.clearance}</p>
                <p class="card-copy" style="margin-top:10px;">${ch.bio}</p>
              </div>
              <blockquote class="character-quote">“${ch.quote}”</blockquote>
            </article>
          `;
        })
        .join('')}
    </div>
  `;
}

/* ============================================================
   STAGE 5: READING ROOM (Novel Reader)
   ============================================================ */
function renderReaderScene() {
  const chapter = getChapterById(state.chapterId);
  const idx = CHAPTERS.findIndex((c) => c.id === chapter.id);
  const prevChapter = idx > 0 ? CHAPTERS[idx - 1] : null;
  const nextChapter = idx < CHAPTERS.length - 1 ? CHAPTERS[idx + 1] : null;

  mainEl.innerHTML = `
    <section class="scene-reader" aria-label="The Two Faces Sky Reading Room">
      <header class="reader-toolbar">
        <button type="button" class="btn btn-ghost" data-action="return-command">
          ← COMMAND HUB
        </button>

        <div class="reader-controls">
          <label class="sr-only" for="chapter-select">Select Chapter</label>
          <select id="chapter-select" class="reader-select" data-action="select-chapter">
            ${CHAPTERS.map(
              (c) => `<option value="${c.id}" ${c.id === chapter.id ? 'selected' : ''}>${c.number}: ${c.title}</option>`
            ).join('')}
          </select>

          <button type="button" class="btn btn-ghost" data-action="font-dec" aria-label="Decrease text size">
            A-
          </button>
          <button type="button" class="btn btn-ghost" data-action="font-inc" aria-label="Increase text size">
            A+
          </button>
          <button type="button" class="btn btn-ghost" data-action="toggle-reader-crt">
            STATIC: ${state.crtMode === 'subtle' ? 'SUBTLE' : 'OFF'}
          </button>
        </div>
      </header>

      <article class="reader-article" style="--reader-font-size: ${state.fontSize}px">
        <div class="reader-article-inner">
          <span class="telemetry-kicker">${chapter.number} · ${chapter.readingMinutes} MIN READ</span>
          <h1 class="reader-chapter-title">${chapter.title}</h1>
          <p class="reader-chapter-meta">${chapter.subtitle}</p>

          <div class="reader-prose">
            ${chapter.paragraphs.map((p) => `<p>${p}</p>`).join('')}
          </div>

          <div class="reader-colophon">
            [V0.1 Preview Manuscript — editable in <code>site/data/chapters.js</code>. Reading progress is stored locally in this browser.]
          </div>

          <nav class="reader-footer-nav" aria-label="Chapter Navigation">
            ${
              prevChapter
                ? `<button type="button" class="btn btn-ghost" data-action="open-reader" data-chapter="${prevChapter.id}">
                    ← ${prevChapter.number}
                  </button>`
                : '<span></span>'
            }
            ${
              nextChapter
                ? `<button type="button" class="btn btn-primary" data-action="open-reader" data-chapter="${nextChapter.id}">
                    NEXT: ${nextChapter.number} →
                  </button>`
                : `<button type="button" class="btn btn-accent" data-action="return-command">
                    RETURN TO TACTICAL HUB
                  </button>`
            }
          </nav>
        </div>
      </article>
    </section>
  `;
  announce(`Reading ${chapter.number}: ${chapter.title}`);
}

function render() {
  unmountThreeHero();

  const sceneChanged = lastMotionView.scene !== state.scene;
  const factionChanged = lastMotionView.factionId !== state.factionId;
  const tabChanged = lastMotionView.commandTab !== state.commandTab;
  const filterChanged = lastMotionView.arsenalFilter !== state.arsenalFilter;
  const chapterChanged = lastMotionView.chapterId !== state.chapterId;

  if (state.scene === 'entry') {
    renderEntryScene();
    const threeHost = document.getElementById('entry-three-host');
    const activeFaction = getFactionById(state.hoveredFactionId || state.factionId);
    if (threeHost) {
      cleanupThreeHero = mountThreeHero(threeHost, {
        textureUrl: './assets/entry-wallpaper.jpg',
        accentHex: activeFaction.color,
      });
    }
    if (sceneChanged) {
      animateEntryScene(mainEl);
    }
  } else if (state.scene === 'factions') {
    renderFactionsScene();
    if (sceneChanged) {
      animateFactionsScene(mainEl);
    } else if (factionChanged) {
      animateFactionSelectPulse(mainEl);
    }
  } else if (state.scene === 'trailer') {
    renderTrailerScene();
    if (sceneChanged || factionChanged) {
      animateTrailerBeat(mainEl);
    }
  } else if (state.scene === 'command') {
    renderCommandScene();
    if (sceneChanged || tabChanged || factionChanged) {
      animateCommandScene(mainEl, state.commandTab);
    } else if (state.commandTab === 'arsenal' && filterChanged) {
      animateCommandScene(mainEl, 'arsenal', { filterOnly: true });
    }
  } else if (state.scene === 'reader') {
    renderReaderScene();
    if (sceneChanged || chapterChanged) {
      animateReaderScene(mainEl);
    }
  }

  lastMotionView.scene = state.scene;
  lastMotionView.factionId = state.factionId;
  lastMotionView.commandTab = state.commandTab;
  lastMotionView.arsenalFilter = state.arsenalFilter;
  lastMotionView.chapterId = state.chapterId;
}

/* ============================================================
   DELEGATED EVENTS
   ============================================================ */
mainEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;

  if (action === 'inspect-vertex') {
    const fId = btn.dataset.faction;
    state.hoveredFactionId = fId;
    state.factionId = fId;
    applyFactionTheme(fId);
    cleanupThreeHero?.setAccent?.(getFactionById(fId).color);
    document.querySelectorAll('.triangle-vertex-btn').forEach((el) => {
      el.classList.toggle('is-active', el.dataset.faction === fId);
    });
  } else if (action === 'enter-factions') {
    navigate({ scene: 'factions' });
  } else if (action === 'back-entry') {
    navigate({ scene: 'entry' });
  } else if (action === 'select-faction') {
    const fId = btn.dataset.faction;
    state.factionId = fId;
    applyFactionTheme(fId);
    render();
  } else if (action === 'launch-trailer') {
    navigate({ scene: 'trailer', factionId: state.factionId });
  } else if (action === 'skip-trailer') {
    navigate({ scene: 'command', factionId: state.factionId, commandTab: 'map' });
  } else if (action === 'trailer-toggle-play') {
    if (state.trailer.playing) {
      stopTrailerEngine();
      updateTrailerDomInPlace();
    } else {
      const shouldReset = state.trailer.elapsedMs >= TRAILER_DURATION_MS;
      startTrailerEngine(shouldReset);
      updateTrailerDomInPlace();
    }
  } else if (action === 'trailer-replay') {
    startTrailerEngine(true);
    updateTrailerDomInPlace();
  } else if (action === 'trailer-audio') {
    toggleTrailerAudio();
  } else if (action === 'switch-tab') {
    navigate({ scene: 'command', factionId: state.factionId, commandTab: btn.dataset.tab });
  } else if (action === 'cycle-faction') {
    const order = FACTIONS.map((f) => f.id);
    const nextId = order[(order.indexOf(state.factionId) + 1) % order.length];
    syncFactionSelections(nextId, true);
    navigate({ scene: 'command', factionId: nextId, commandTab: state.commandTab });
    triggerSyncTear();
  } else if (action === 'filter-arsenal') {
    state.arsenalFilter = btn.dataset.filter;
    render();
  } else if (action === 'set-map-layer') {
    state.mapLayer = btn.dataset.layer;
    render();
  } else if (action === 'select-sector') {
    state.selectedSectorId = btn.dataset.sector;
    render();
  } else if (action === 'select-mission') {
    const mId = btn.dataset.mission;
    const fMissions = MISSIONS[state.factionId] || [];
    const found = fMissions.find((m) => m.id === mId);
    if (found) {
      state.selectedMissionId = found.id;
      state.selectedSectorId = found.sectorId;
      render();
    }
  } else if (action === 'focus-faction-territory') {
    const fId = btn.dataset.faction;
    syncFactionSelections(fId, true);
    navigate({ scene: 'command', factionId: fId, commandTab: 'map' });
  } else if (action === 'inspect-sector-from-mission') {
    state.selectedSectorId = btn.dataset.sector;
    if (btn.dataset.mission) state.selectedMissionId = btn.dataset.mission;
    navigate({ scene: 'command', factionId: state.factionId, commandTab: 'map' });
  } else if (action === 'open-reader') {
    const ch = btn.dataset.chapter || state.chapterId;
    navigate({ scene: 'reader', chapterId: ch });
  } else if (action === 'return-command') {
    navigate({ scene: 'command', factionId: state.factionId, commandTab: state.commandTab || 'map' });
  } else if (action === 'font-dec') {
    state.fontSize = Math.max(15, state.fontSize - 1);
    render();
  } else if (action === 'font-inc') {
    state.fontSize = Math.min(22, state.fontSize + 1);
    render();
  } else if (action === 'toggle-reader-crt') {
    saveCrtMode(state.crtMode === 'subtle' ? 'off' : 'subtle');
    render();
  }
});

mainEl.addEventListener('change', (e) => {
  const sel = e.target.closest('[data-action="select-chapter"]');
  if (sel) {
    navigate({ scene: 'reader', chapterId: sel.value });
  }
});

window.addEventListener('hashchange', () => {
  const parsed = parseHash();
  navigate(parsed, false);
});

// Boot
initTacticalCursor();
const initial = parseHash();
navigate(initial, false);
