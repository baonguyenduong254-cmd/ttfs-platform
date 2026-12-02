import { FACTIONS, TACTICAL_SECTORS, MISSIONS, CHARACTERS, getFactionById } from '../data/world-data.js';
import { CHAPTERS, getChapterById } from '../data/chapters.js';
import { renderEmblem } from '../data/emblems.js';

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
  commandTab: 'map', // map | missions | characters
  mapLayer: 'surface', // surface | upperSky
  selectedSectorId: 'india-partition',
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

  if (tcEl) tcEl.textContent = `${formatTimecode(state.trailer.elapsedMs)} / 00:30.0`;
  if (fillEl) fillEl.style.width = `${(state.trailer.elapsedMs / TRAILER_DURATION_MS) * 100}%`;
  if (kickerEl && kickerEl.textContent !== beat.kicker) kickerEl.textContent = beat.kicker;
  if (headEl && headEl.textContent !== beat.headline) headEl.textContent = beat.headline;
  if (capEl && capEl.textContent !== beat.caption) capEl.textContent = beat.caption;
  if (vpEl) vpEl.classList.toggle('is-playing', state.trailer.playing);
  if (playBtn) playBtn.textContent = state.trailer.playing ? 'PAUSE' : state.trailer.elapsedMs >= TRAILER_DURATION_MS ? 'PLAY AGAIN' : 'PLAY';
}

function navigate(next, updateHash = true) {
  const prevScene = state.scene;
  if (prevScene === 'trailer' && next.scene !== 'trailer') {
    stopTrailerEngine();
  }
  Object.assign(state, next);

  if (next.factionId) {
    const chars = CHARACTERS[next.factionId] || CHARACTERS.nation;
    if (!chars.some((c) => c.id === state.selectedCharacterId)) {
      state.selectedCharacterId = chars[0].id;
    }
    const matchingSector = TACTICAL_SECTORS.find((s) => s.controller === next.factionId);
    if (matchingSector && prevScene !== 'command') {
      state.selectedSectorId = matchingSector.id;
    }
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
    const tab = ['map', 'missions', 'characters'].includes(parts[2]) ? parts[2] : 'map';
    return { scene: 'command', factionId: f, commandTab: tab };
  }
  if (parts[0] === 'read') {
    const c = getChapterById(parts[1]).id;
    return { scene: 'reader', chapterId: c };
  }
  return { scene: 'entry' };
}

/* ============================================================
   STAGE 1: STARTING SCENE (Equilateral Triangle + Dive CTA)
   ============================================================ */
function renderEntryScene() {
  const previewFaction = getFactionById(state.hoveredFactionId || state.factionId);
  const savedChapter = loadReadingProgress();
  const resumeLabel = savedChapter ? 'RESUME NOVEL' : 'READ NOVEL';

  mainEl.innerHTML = `
    <section class="scene-entry" aria-label="The Two Faces Sky Opening">
      <header class="entry-topbar">
        <span class="telemetry-kicker">BẦU TRỜI HAI MẶT · DOKUTAH W.S</span>
        <span class="telemetry-kicker tabular">CH-03 STATIC BAND</span>
      </header>

      <div class="entry-stage-center">
        <div class="triangle-stage" role="group" aria-label="Three Faction Emblems Triangle">
          <svg class="triangle-svg" viewBox="0 0 420 364" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <!-- Calibrated Equilateral Triangle -->
            <polygon points="210,55 67,303 353,303" stroke="rgba(236,238,240,0.42)" stroke-width="1.5" fill="rgba(36,39,44,0.28)" />
            <polygon points="210,104 114,270 306,270" stroke="rgba(236,238,240,0.16)" stroke-width="1" stroke-dasharray="4 4" fill="none" />
            <line x1="210" y1="55" x2="210" y2="210" stroke="rgba(236,238,240,0.18)" stroke-width="1" />
            <line x1="67" y1="303" x2="210" y2="210" stroke="rgba(236,238,240,0.18)" stroke-width="1" />
            <line x1="353" y1="303" x2="210" y2="210" stroke="rgba(236,238,240,0.18)" stroke-width="1" />
            <circle cx="210" cy="210" r="18" stroke="rgba(236,238,240,0.34)" stroke-width="1.2" />
            <line x1="186" y1="210" x2="234" y2="210" stroke="rgba(236,238,240,0.45)" stroke-width="1" />
          </svg>

          ${FACTIONS.map((f) => `
            <button
              type="button"
              class="triangle-vertex-btn ${state.hoveredFactionId === f.id ? 'is-active' : ''}"
              data-faction="${f.id}"
              data-action="inspect-vertex"
              aria-label="${f.name} — ${f.sectorLabel}"
              style="color: ${f.color}"
            >
              ${renderEmblem(f.id)}
              <span class="triangle-vertex-label">${f.shortName}</span>
            </button>
          `).join('')}
        </div>

        <div class="entry-lockup">
          <p class="telemetry-kicker">BẦU TRỜI HAI MẶT // FAR-FUTURE EARTH ARCHIVE</p>
          <h1 class="entry-title">The Two Faces Sky</h1>
          <p class="entry-subtitle">
            Three superpowers. Two faces of one sky. Choose which crest commands the Earth.
          </p>
          <div class="entry-signal-readout" id="entry-signal-readout">
            LOCKED SIGNAL: ${previewFaction.name} (${previewFaction.frequency})
          </div>
        </div>

        <div class="entry-cta-row">
          <button type="button" class="btn btn-primary btn-dive" data-action="enter-factions">
            DIVE INTO THE NEW WORLD ORDER
          </button>
          <button type="button" class="btn btn-ghost" data-action="open-reader" data-chapter="${savedChapter || CHAPTERS[0].id}">
            ${resumeLabel}
          </button>
        </div>
      </div>

      <footer class="telemetry-kicker">
        V0.1 PROTOTYPE · FAR-FUTURE EARTH SAME CONTINUUM AS THROUGH FROST AND MYTH
      </footer>
    </section>
  `;
  announce('The Two Faces Sky starting scene loaded');
}

/* ============================================================
   STAGE 2: CHOOSE YOUR FACTION (Red Alert 3 Vertical Frames)
   ============================================================ */
function renderFactionsScene() {
  const active = getFactionById(state.factionId);

  mainEl.innerHTML = `
    <section class="scene-factions" aria-label="Choose Your Faction">
      <header class="section-header">
        <div>
          <span class="telemetry-kicker">BROADCAST SELECTOR // BẦU TRỜI HAI MẶT</span>
          <h1 class="section-title">Choose Your Faction</h1>
        </div>
        <button type="button" class="btn btn-ghost" data-action="open-reader" data-chapter="${state.chapterId}">
          ĐỌC TRUYỆN · READ NOVEL
        </button>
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
              <div class="faction-pillar-content">
                <div class="faction-pillar-emblem" style="color: ${f.color}">
                  ${renderEmblem(f.id)}
                </div>
                <span class="faction-pillar-tag">${f.code}</span>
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
          <div class="briefing-meta-grid">
            <div>
              <span class="briefing-metric-label">Territory</span>
              <span class="briefing-metric-val">${active.sectorLabel}</span>
            </div>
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
            CONTINUE · 30S TRAILER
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
   STAGE 4: COMMAND HUB (Tactical Map, Missions, Characters)
   ============================================================ */
function renderCommandScene() {
  const faction = getFactionById(state.factionId);

  mainEl.innerHTML = `
    <section class="scene-command" aria-label="${faction.name} Command Hub">
      <header class="command-header">
        <div class="command-faction-id">
          <div class="command-faction-emblem" style="color: ${faction.color}">
            ${renderEmblem(faction.id)}
          </div>
          <div>
            <span class="telemetry-kicker">${faction.code}</span>
            <div style="font-family: var(--font-display); font-weight: 700; font-size: 1.05rem;">
              ${faction.name}
            </div>
          </div>
        </div>

        <nav class="command-tabs" aria-label="Command Modules">
          <button type="button" class="command-tab ${state.commandTab === 'map' ? 'is-active' : ''}" data-action="switch-tab" data-tab="map">
            Tactical Map
          </button>
          <button type="button" class="command-tab ${state.commandTab === 'missions' ? 'is-active' : ''}" data-action="switch-tab" data-tab="missions">
            Missions
          </button>
          <button type="button" class="command-tab ${state.commandTab === 'characters' ? 'is-active' : ''}" data-action="switch-tab" data-tab="characters">
            Characters
          </button>
        </nav>

        <div class="command-actions">
          <button type="button" class="btn btn-ghost" data-action="enter-factions">
            SWITCH FACTION
          </button>
          <button type="button" class="btn btn-ghost" data-action="launch-trailer">
            30S TRAILER
          </button>
          <button type="button" class="btn btn-novel" data-action="open-reader" data-chapter="${state.chapterId}">
            ĐỌC TRUYỆN · READ NOVEL
          </button>
        </div>
      </header>

      ${state.commandTab === 'map' ? renderTacticalMapView() : ''}
      ${state.commandTab === 'missions' ? renderMissionsView(faction) : ''}
      ${state.commandTab === 'characters' ? renderCharactersView(faction) : ''}
    </section>
  `;
  announce(`${faction.name} ${state.commandTab} module`);
}

function renderTacticalMapView() {
  const sector = TACTICAL_SECTORS.find((s) => s.id === state.selectedSectorId) || TACTICAL_SECTORS[0];
  const layerData = sector[state.mapLayer];
  const controllerFaction = getFactionById(sector.controller);
  const activeFaction = getFactionById(state.factionId);

  return `
    <div class="tactical-layout">
      <div class="map-frame">
        <div class="map-toolbar">
          <div>
            <span class="telemetry-kicker">EARTH GEOPOLITICAL MAP // THE TWO FACES SKY</span>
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

        <div class="map-canvas" data-layer="${state.mapLayer}">
          <img
            class="map-plate"
            src="./assets/earth-tactical-map.jpg"
            alt="Geopolitical world map showing N.A.T.I.O.N, ORGANIZATION, and UNITED territories"
          />

          <!-- Precision SVG Geopolitical Territory Zones & Ural / Mid-India Partition Borders -->
          <svg class="map-orbital-overlay map-territory-layer" viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true">
            <!-- UNITED (Amber-Gold): Full Americas (North, Central, South America + Greenland) -->
            <path
              class="territory-zone ${activeFaction.id === 'united' ? 'is-highlighted' : ''}"
              d="M0,45 L712,45 L712,185 L680,260 L680,460 L655,785 L380,785 L220,560 L0,330 Z"
              fill="#e5ad45"
              fill-opacity="${activeFaction.id === 'united' ? '0.38' : '0.20'}"
              stroke="#e5ad45"
              stroke-opacity="0.45"
              stroke-width="1.5"
            />

            <!-- ORGANIZATION (Indigo-Violet): Full Europe + European Russia (West of Urals) + Middle East + West 1/2 India + Full Africa -->
            <path
              class="territory-zone ${activeFaction.id === 'organization' ? 'is-highlighted' : ''}"
              d="M720,65 L976,65 L968,262 L1038,312 L1096,338 L1098,448 L1035,458 L975,730 L692,730 L692,265 L720,185 Z"
              fill="#7366ff"
              fill-opacity="${activeFaction.id === 'organization' ? '0.42' : '0.22'}"
              stroke="#7366ff"
              stroke-opacity="0.55"
              stroke-width="1.5"
            />

            <!-- N.A.T.I.O.N (Crimson Red): Asian Russia (East of Urals) + Asia + East 1/2 India + Australia -->
            <path
              class="territory-zone ${activeFaction.id === 'nation' ? 'is-highlighted' : ''}"
              d="M976,65 L1600,65 L1600,795 L1245,795 L1215,540 L1098,448 L1096,338 L1038,312 L968,262 Z"
              fill="#e03a3e"
              fill-opacity="${activeFaction.id === 'nation' ? '0.42' : '0.22'}"
              stroke="#e03a3e"
              stroke-opacity="0.55"
              stroke-width="1.5"
            />

            <!-- Ural Mountains & Mid-India Partition Demarcation Line (ORGANIZATION vs N.A.T.I.O.N) -->
            <polyline
              class="territory-frontline"
              points="976,68 968,262 1038,312 1096,338 1098,448"
              fill="none"
              stroke="#eceef0"
              stroke-width="3"
              stroke-dasharray="9 6"
            />

            <!-- Upper Sky-Ring Equatorial Band -->
            <line
              x1="0"
              y1="450"
              x2="1600"
              y2="450"
              stroke="${state.mapLayer === 'upperSky' ? 'rgba(115,102,255,0.75)' : 'rgba(236,238,240,0.22)'}"
              stroke-width="${state.mapLayer === 'upperSky' ? '3' : '1.2'}"
              stroke-dasharray="12 6"
            />
          </svg>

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
                <span class="map-pin-core"></span>
                <span class="map-pin-tag ${sec.y > 66 ? 'map-pin-tag--above' : ''}">${sec.name}</span>
              </button>
            `;
          }).join('')}
        </div>

        <div class="map-legend" role="group" aria-label="Faction Territory Legend">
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
              <span class="legend-chip-text">
                <span class="legend-chip-title" style="color: ${f.color}">${f.name}</span>
                <span class="legend-chip-desc">${f.sectorLabel}</span>
              </span>
            </button>
          `).join('')}
        </div>
      </div>

      <aside class="sector-dossier" aria-label="Selected Sector Telemetry">
        <span class="telemetry-kicker" style="color: ${controllerFaction.color}">
          ${state.mapLayer === 'surface' ? 'FACE 01 // SURFACE TELEMETRY' : 'FACE 02 // UPPER SKY TELEMETRY'}
        </span>
        <h2>${sector.name}</h2>
        <dl class="dossier-kv">
          <div>
            <dt>Coordinates</dt>
            <dd class="tabular">${sector.coords}</dd>
          </div>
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
        <p class="telemetry-kicker" style="color: ${controllerFaction.color}">
          BLOC TERRITORY: ${controllerFaction.territorySummary}
        </p>
        <div class="card-actions">
          <button type="button" class="btn btn-accent" data-action="switch-tab" data-tab="missions">
            VIEW FACTION MISSIONS
          </button>
          <button type="button" class="btn btn-novel" data-action="open-reader" data-chapter="${sector.id === 'india-partition' ? 'ch-01' : 'prologue'}">
            READ LINKED STORY
          </button>
        </div>
      </aside>
    </div>
  `;
}

function renderMissionsView(faction) {
  const list = MISSIONS[faction.id] || [];
  return `
    <div class="cards-grid-3">
      ${list
        .map((m) => {
          const sec = TACTICAL_SECTORS.find((s) => s.id === m.sectorId);
          return `
            <article class="tactical-card">
              <div>
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;">
                  <span class="telemetry-kicker tabular">${m.code}</span>
                  <span class="status-pill">${m.status}</span>
                </div>
                <h2 class="card-title">${m.title}</h2>
                <p class="card-copy" style="margin-top:8px;"><strong>Objective:</strong> ${m.objective}</p>
                <p class="card-copy" style="margin-top:8px;">${m.brief}</p>
              </div>
              <div class="card-actions">
                ${
                  sec
                    ? `<button type="button" class="btn btn-ghost" data-action="inspect-sector-from-mission" data-sector="${sec.id}">
                        MAP: ${sec.name}
                      </button>`
                    : ''
                }
                <button type="button" class="btn btn-accent" data-action="open-reader" data-chapter="${m.chapterId}">
                  READ CHAPTER
                </button>
              </div>
            </article>
          `;
        })
        .join('')}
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
  if (state.scene === 'entry') renderEntryScene();
  else if (state.scene === 'factions') renderFactionsScene();
  else if (state.scene === 'trailer') renderTrailerScene();
  else if (state.scene === 'command') renderCommandScene();
  else if (state.scene === 'reader') renderReaderScene();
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
    const f = getFactionById(fId);
    const readout = document.getElementById('entry-signal-readout');
    if (readout) {
      readout.textContent = `LOCKED SIGNAL: ${f.name} (${f.frequency})`;
    }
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
  } else if (action === 'set-map-layer') {
    state.mapLayer = btn.dataset.layer;
    render();
  } else if (action === 'select-sector') {
    state.selectedSectorId = btn.dataset.sector;
    render();
  } else if (action === 'focus-faction-territory') {
    const fId = btn.dataset.faction;
    const primarySector = TACTICAL_SECTORS.find((s) => s.controller === fId);
    if (primarySector) state.selectedSectorId = primarySector.id;
    navigate({ scene: 'command', factionId: fId, commandTab: 'map' });
  } else if (action === 'inspect-sector-from-mission') {
    state.selectedSectorId = btn.dataset.sector;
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
const initial = parseHash();
navigate(initial, false);
