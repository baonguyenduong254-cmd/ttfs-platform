import { FACTIONS, CHARACTERS, getFactionById } from '../data/world-data.js';
import { CITIES, getCityById } from '../data/cities-data.js';
import { SOLAR_PLANETS, SPACE_FLEETS, getPlanetById, getFleetById } from '../data/solar-data.js';
import { CHAPTERS, getChapterById } from '../data/chapters.js';
import { renderEmblem } from '../data/emblems.js';
import { MAP_VIEWBOX, SPLIT_CUTS, WORLD_MAP_FEATURES, projectLonLat } from '../data/world-map-paths.js';
import { mountThreeHero } from './three-hero.js';
import { initTacticalCursor } from './cursor-fx.js';
import { escapeHTML as escape, loadCustomChapters, renderImportDialog, renderMarkdown, wireImportDialog } from './md-importer.js';
import {
  animateEntryScene, animateFactionsScene, animateFactionSelectPulse, animateTrailerBeat,
  animateCommandScene, animateReaderScene, animateTechUnlock, transitionCommand, reducedMotion,
} from './motion-fx.js';

import { renderTechIcon } from '../data/tech-icons.js';
import { getTechTreeForFaction } from '../data/tech-tree-data.js';
import { ARSENAL_CATEGORIES, ARSENAL_DATA, getSpecialUnits, getSpecialConstructions } from '../data/arsenal-data.js';
import { MISSIONS_DATA } from '../data/missions-data.js';
import { HERO_BATTLE_SLIDES } from '../data/hero-gallery.js';
import { FACTION_DOCTRINE_GALLERIES, getFactionGallery } from '../data/faction-gallery.js';
import { SOUNDTRACK_TRACKS } from '../data/soundtrack-data.js';
import { mountSoundtrackPlayer } from './soundtrack-player.js';

const STORAGE_PROGRESS_KEY = 'ttfs-reading-progress-v1';
const STORAGE_STATIC_KEY = 'ttfs-crt-static';
const STORAGE_COMMAND_KEY = 'ttfs-command-progress-v1';
const TRAILER_DURATION_MS = 30000;
const STARTING_V_SOURCE = 120;
const COMMAND_TABS = { map: 'Tactical Map', missions: 'Missions', arsenal: 'Arsenal', characters: 'Characters' };
const ARSENAL_LABELS = {
  infantry: 'Exo-Infantry', artillery: 'Artillery & Walkers', aircraft: 'Aircraft & Aerospace',
  naval: 'Naval Fleet', constructions: 'Constructions',
};
const CATEGORY_IDS = Array.isArray(ARSENAL_CATEGORIES)
  ? ARSENAL_CATEGORIES.map((category) => typeof category === 'string' ? category : category.id)
  : Object.keys(ARSENAL_CATEGORIES);
const appEl = document.getElementById('app');
const mainEl = document.getElementById('main-content');
const announcerEl = document.getElementById('scene-announcer');

let cleanupThreeHero = null;
let solar = null;
let theaterRevision = 0;
let techObserver = null;
let frameObserver = null;
let closeInspectorTimer = 0;
let suppressInspectorFocus = false;
let touchInspection = false;
let inspected = null;
let currentTransition = null;
let navigationRevision = 0;
const lastMotionView = {};
const savedCommand = readStorage(STORAGE_COMMAND_KEY, {});
const factionValues = (callback) => Object.fromEntries(FACTIONS.map(({ id }) => [id, callback(id)]));
const state = {
  scene: 'entry',
  factionId: FACTIONS.some(({ id }) => savedCommand?.factionId === id) ? savedCommand.factionId : 'nation',
  hoveredFactionId: null,
  selectedCardKey: null,
  commandTab: 'map',
  arsenalFilter: 'infantry',
  mapLayer: savedCommand?.mapLayer === 'solar' ? 'solar' : 'surface',
  vSource: factionValues((id) => Number.isFinite(savedCommand?.vSource?.[id]) ? Math.max(0, savedCommand.vSource[id]) : STARTING_V_SOURCE),
  unlockedTechs: factionValues((id) => new Set(Array.isArray(savedCommand?.unlockedTechs?.[id]) ? savedCommand.unlockedTechs[id] : [])),
  harvested: factionValues((id) => new Set(Array.isArray(savedCommand?.harvested?.[id]) ? savedCommand.harvested[id] : [])),
  chapterId: CHAPTERS[0].id,
  fontSize: 17,
  crtMode: loadCrtMode(),
  trailer: {
    playing: false, elapsedMs: 0, timerId: null, lastTick: 0, audioOn: false, audioCtx: null, gainNode: null,
  },
};

function unmountThreeHero() {
  cleanupThreeHero?.();
  cleanupThreeHero = null;
}

function readStorage(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}

function saveCommand() {
  try {
    localStorage.setItem(STORAGE_COMMAND_KEY, JSON.stringify({
      factionId: state.factionId,
      mapLayer: state.mapLayer,
      vSource: state.vSource,
      unlockedTechs: factionValues((id) => [...state.unlockedTechs[id]]),
      harvested: factionValues((id) => [...state.harvested[id]]),
    }));
    return true;
  } catch {
    return false;
  }
}

function chapterLibrary() {
  const canonicalIds = new Set(CHAPTERS.map((chapter) => chapter.id));
  return [...CHAPTERS, ...loadCustomChapters().filter((chapter) => !canonicalIds.has(chapter.id))];
}

function resolveChapter(id) {
  return chapterLibrary().find((chapter) => chapter.id === id) || getChapterById(id);
}

function loadCrtMode() {
  try {
    return localStorage.getItem(STORAGE_STATIC_KEY) || localStorage.getItem('ttfs-crt-static-mode') || 'normal';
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


function navigate(next, { updateHash = true, focus, after } = {}) {
  const revision = ++navigationRevision;
  const sceneChanged = Boolean(next.scene && next.scene !== state.scene);
  const tabChanged = next.commandTab && next.commandTab !== state.commandTab;
  const layerChanged = next.mapLayer && next.mapLayer !== state.mapLayer;
  const sameCommand = state.scene === 'command' && (!next.scene || next.scene === 'command');
  const layerOnly = sameCommand && layerChanged && !tabChanged && !next.factionId && !after;
  const transitionType = sameCommand ? (tabChanged ? 'tab' : layerChanged ? 'layer' : null) : null;
  currentTransition?.skipTransition();
  currentTransition = null;

  function update() {
    if (revision !== navigationRevision) return;
    if (state.scene === 'trailer' && sceneChanged) stopTrailerEngine();
    Object.assign(state, next);
    if (next.scene === 'reader') {
      state.chapterId = resolveChapter(state.chapterId).id;
      saveReadingProgress(state.chapterId);
    }
    if (next.factionId || layerChanged || (sceneChanged && state.scene === 'command')) saveCommand();
    applyFactionTheme(state.factionId);
    applyCrtBodyClass();

    if (updateHash) {
      const hash = {
        entry: '#entry', factions: '#factions', trailer: `#trailer/${state.factionId}`,
        command: `#command/${state.factionId}/${state.commandTab}`, reader: `#read/${state.chapterId}`,
      }[state.scene];
      if (location.hash !== hash) history.pushState(null, '', hash);
    }
    if (state.scene === 'trailer' && next.scene === 'trailer') startTrailerEngine(true);

    if (layerOnly) replaceTheater();
    else render({ deferCommandMotion: Boolean(transitionType) });
    if (sceneChanged || tabChanged || (state.scene === 'reader' && next.chapterId)) window.scrollTo(0, 0);
    if (sceneChanged && !reducedMotion()) triggerSyncTear();
  }

  function finish() {
    if (revision !== navigationRevision) return;
    currentTransition = null;
    if (transitionType) animateCommandScene(mainEl, state.commandTab, { layerOnly });
    const focusTarget = focus ? mainEl.querySelector(focus) : sceneChanged ? mainEl : null;
    focusTarget?.focus({ preventScroll: true });
    after?.();
  }

  currentTransition = transitionCommand(mainEl, transitionType, update, finish);
}

function parseHash() {
  const [scene, id, tab] = location.hash.slice(1).split('/');
  if (scene === 'factions') return { scene };
  if (scene === 'trailer') return { scene, factionId: getFactionById(id).id };
  if (scene === 'command') {
    return {
      scene, factionId: getFactionById(id).id,
      commandTab: Object.hasOwn(COMMAND_TABS, tab) ? tab : 'map',
    };
  }
  if (scene === 'read') return { scene: 'reader', chapterId: resolveChapter(id).id };
  return { scene: 'entry' };
}

/* ============================================================
   STAGE 1: STARTING SCENE (Asymmetric AAA Title Screen + 3D Triangle)
   ============================================================ */
function formatSlideNumber(value) {
  return String(value).padStart(2, '0');
}

function renderSlidePips(slides, scene, groupLabel) {
  return `
    <div class="${scene}-slide-pips" role="group" aria-label="${escape(groupLabel)}">
      ${slides.map((slide, index) => `
        <button
          type="button"
          class="${scene}-slide-pip${index === 0 ? ' is-active' : ''}"
          data-action="${scene}-slide"
          data-index="${index}"
          aria-label="Feed ${formatSlideNumber(index + 1)}: ${escape(slide.title)}"
          aria-pressed="${index === 0}"
        ></button>
      `).join('')}
    </div>
  `;
}

function syncEntryVertices() {
  const activeId = state.hoveredFactionId || state.factionId;

  mainEl.querySelectorAll('.triangle-vertex-btn').forEach((vertex) => {
    const active = vertex.dataset.faction === activeId;
    vertex.classList.toggle('is-active', active);
    vertex.setAttribute('aria-pressed', String(active));
  });
}

function createSlideChangeHandler(host, slides, scene, updateHud) {
  const section = host.closest('section');
  const pips = section ? section.querySelectorAll(`.${scene}-slide-pip`) : [];

  return (slide, reportedIndex) => {
    const index = Number.isInteger(reportedIndex)
      ? reportedIndex
      : slides.findIndex((item) => item === slide || item.id === slide?.id);
    const activeSlide = slides[index] ?? slide;
    if (!activeSlide || index < 0) return;

    updateHud(activeSlide, `${formatSlideNumber(index + 1)} / ${formatSlideNumber(slides.length)}`);

    for (const pip of pips) {
      const isCurrent = Number(pip.dataset.index) === index;
      pip.classList.toggle('is-active', isCurrent);
      pip.setAttribute('aria-pressed', String(isCurrent));
    }
  };
}

function renderEntryScene() {
  const slides = HERO_BATTLE_SLIDES;
  const first = slides[0];
  const counter = `01 / ${formatSlideNumber(slides.length)}`;
  const activeFactionId = state.hoveredFactionId || state.factionId;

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
        <span class="entry-signal-badge" id="entry-signal-badge">LIVE FEED · ${counter}</span>
      </header>

      <div class="entry-main-grid">
        <div class="entry-hero-column">
          <div class="entry-hero-lockup">
            <span class="telemetry-kicker">TERRAN BROADCAST ARCHIVE // 3-FACTION CONTINUUM</span>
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

            ${FACTIONS.map((f) => {
              const isActive = activeFactionId === f.id;
              return `
                <button
                  type="button"
                  class="triangle-vertex-btn ${isActive ? 'is-active' : ''}"
                  data-faction="${f.id}"
                  data-action="inspect-vertex"
                  aria-label="${f.name}"
                  aria-pressed="${isActive}"
                  style="color: ${f.color}"
                >
                  ${renderEmblem(f.id)}
                  <span class="triangle-vertex-label">${f.shortName}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </div>

      <div class="entry-broadcast-rail">
        <p class="entry-slide-telemetry" id="entry-slide-telemetry">${counter} · ${escape(first?.terrain ?? '')} · ${escape(first?.viewpoint ?? '')}</p>
        ${renderSlidePips(slides, 'entry', 'Broadcast battlefield feeds')}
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
      <path d="M22 190H34M266 190H278" stroke="currentColor" stroke-width="1.5" stroke-opacity="0.8" />
      <circle cx="150" cy="24" r="2.8" fill="currentColor" />
    </svg>
  `;
}

function renderFactionsScene() {
  const active = getFactionById(state.factionId);
  const slides = getFactionGallery(active.id);
  const first = slides[0];
  const bgStyle = `style="background-image:url(${escape(JSON.stringify(active.portrait))})"`;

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

      <div class="faction-showcase-grid">
        <div class="faction-showcase-stage">
          <div class="entry-wallpaper-base" ${bgStyle} aria-hidden="true"></div>
          <div class="entry-wallpaper-glitch entry-wallpaper-glitch--a" ${bgStyle} aria-hidden="true"></div>
          <div class="entry-wallpaper-glitch entry-wallpaper-glitch--b" ${bgStyle} aria-hidden="true"></div>
          <div id="faction-three-host" class="entry-three-host" aria-hidden="true"></div>
          <div class="faction-showcase-scrim" aria-hidden="true"></div>
          <div class="faction-showcase-hud">
            <span id="faction-slide-category">${escape(first?.category ?? 'Culture')}</span>
            <span id="faction-slide-counter" class="tabular">01 / ${formatSlideNumber(slides.length)}</span>
            <h2 id="faction-slide-title">${escape(first?.title ?? active.name)}</h2>
            ${renderSlidePips(slides, 'faction', `${active.name} doctrine slides`)}
          </div>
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
            <p id="faction-slide-caption">${escape(first?.caption ?? '')}</p>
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


function renderCommandScene() {
  const faction = getFactionById(state.factionId);
  const module = {
    map: renderTacticalMapView,
    missions: renderMissionsView,
    arsenal: renderArsenalView,
    characters: renderCharactersView,
  };
  mainEl.innerHTML = `
    <section class="scene-command" data-ui aria-label="${escape(faction.name)} Command Hub">
      <header class="command-header">
        <div class="command-faction">
          <button type="button" class="command-faction-switch" id="faction-switch" popovertarget="faction-options"
            aria-label="Switch faction. Current faction ${escape(faction.name)}" aria-controls="faction-options">
            <span class="command-faction-emblem" aria-hidden="true">${renderEmblem(faction.id)}</span>
            <span class="command-faction-name">${escape(faction.name)}</span>
            <svg class="command-chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>
          </button>
          <div class="faction-options" id="faction-options" popover aria-label="Choose a faction">
            ${FACTIONS.map((item) => `
              <button type="button" class="faction-option" data-action="switch-faction" data-faction="${item.id}"
                style="--option-color: ${item.color}" aria-pressed="${item.id === faction.id}">
                <span style="color:${item.color}" aria-hidden="true">${renderEmblem(item.id)}</span>${escape(item.name)}
              </button>`).join('')}
          </div>
        </div>
        <nav class="command-tabs" aria-label="Command modules">
          ${Object.entries(COMMAND_TABS).map(([id, label]) => `
            <button type="button" class="command-tab ${id === state.commandTab ? 'is-active' : ''}"
              data-action="switch-tab" data-tab="${id}" ${id === state.commandTab ? 'aria-current="page"' : ''}>${label}</button>`).join('')}
        </nav>
        <div class="command-actions">
          <button type="button" class="btn btn-novel" data-action="open-reader" data-chapter="${escape(state.chapterId)}">READ NOVEL</button>
        </div>
      </header>
      <div class="command-module">${module[state.commandTab](faction)}</div>
    </section>`;
  announce(`${faction.name} · ${COMMAND_TABS[state.commandTab]}`);
  if (state.commandTab === 'map') {
    activateTheater();
    connectTechBoard();
    observeFrames();
  }
}

function buildGraticuleLines() {
  const lines = [];
  for (let lon = -150; lon <= 150; lon += 30) {
    const { x } = projectLonLat(lon, 0);
    lines.push(`<path d="M${x} 0V${MAP_VIEWBOX.height}"/>`);
  }
  for (let lat = -40; lat <= 60; lat += 20) {
    const { y } = projectLonLat(0, lat);
    lines.push(`<path d="M0 ${y}H${MAP_VIEWBOX.width}"/>`);
  }
  return lines.join('');
}

const GRATICULE_SVG = buildGraticuleLines();
const FRAME_LINKS = [
  ['theater', 'THEATER'], ['tech-tree', 'TECH TREE'], ['special-forces', 'SPECIAL FORCES'],
];

function renderTacticalMapView(faction) {
  return `
    <nav class="frame-nav" aria-label="Tactical Map frames">
      ${FRAME_LINKS.map(([id, label], index) => `
        <button type="button" data-action="jump-frame" data-frame="${id}" ${index === 0 ? 'aria-current="location"' : ''}>${label}</button>`).join('')}
    </nav>
    <section id="theater" class="command-frame theater-frame" aria-labelledby="theater-heading">
      ${renderTheater(faction)}
    </section>
    ${renderTechnology(faction)}
    ${renderSpecialForces(faction)}
    <aside class="field-inspector" id="field-inspector" role="region" aria-labelledby="inspector-heading" popover="hint"></aside>`;
}

function renderTheater(faction) {
  return `
    <div class="theater-toolbar">
      <div class="theater-heading">
        <h1 id="theater-heading">${state.mapLayer === 'surface' ? 'Terran Theater' : 'Solar Dominion'}</h1>
        <span>${state.mapLayer === 'surface' ? `${CITIES.length} SIGNATURE CITIES` : `${SOLAR_PLANETS.length} PLANETS / ${SPACE_FLEETS.length} FLEETS`}</span>
      </div>
      <div class="theater-layers" role="group" aria-label="Theater layer">
        ${['surface', 'solar'].map((layer) => `
          <button type="button" class="btn ${state.mapLayer === layer ? 'btn-primary' : 'btn-ghost'}" data-action="set-map-layer"
            data-layer="${layer}" aria-pressed="${state.mapLayer === layer}">${layer === 'surface' ? 'TERRAN THEATER' : 'SOLAR DOMINION'}</button>`).join('')}
      </div>
    </div>
    <div class="theater-display" data-layer="${state.mapLayer}">
      ${state.mapLayer === 'surface' ? renderSurface(faction) : renderSolar()}
    </div>`;
}

function renderSurface(faction) {
  const { width, height } = MAP_VIEWBOX;
  const clip = (id, x, end) => `<clipPath id="${id}"><rect x="${x}" y="0" width="${end - x}" height="${height}"/></clipPath>`;
  return `
    <div class="surface-stage">
      <div class="surface-projection" style="--map-ratio:${width} / ${height}">
        <svg class="surface-atlas" viewBox="0 0 ${width} ${height}" role="img" aria-label="Earth map with faction territories and partition borders">
          <defs>
            ${clip('clip-rus-west', 0, SPLIT_CUTS.uralX)}
            ${clip('clip-rus-east', SPLIT_CUTS.uralX, width)}
            ${clip('clip-ind-west', 0, SPLIT_CUTS.indiaX)}
            ${clip('clip-ind-east', SPLIT_CUTS.indiaX, width)}
          </defs>
          <g class="surface-graticule">${GRATICULE_SVG}</g>
          <g class="surface-countries">
            ${WORLD_MAP_FEATURES.map((feature) => `
              <path class="surface-country region-${feature.faction} ${feature.faction === faction.id ? 'is-own' : ''}" d="${feature.d}"
                ${feature.clipId ? `clip-path="url(#${feature.clipId})"` : ''}/>`).join('')}
          </g>
          <g class="surface-seams">
            <path d="M${SPLIT_CUTS.uralX} ${SPLIT_CUTS.uralTopY}V${SPLIT_CUTS.uralBotY}"/>
            <path d="M${SPLIT_CUTS.indiaX} ${SPLIT_CUTS.indiaTopY}V${SPLIT_CUTS.indiaBotY}"/>
          </g>
        </svg>
        ${CITIES.map((city) => `
          <button type="button" class="city-pin ${canHarvest('city', city) ? 'is-ready' : ''}"
            style="left: ${city.x}%; top: ${city.y}%; --pin-color: ${getFactionById(city.faction).color}"
            data-action="inspect-city" data-city="${city.id}" aria-expanded="false" aria-controls="field-inspector"
            aria-label="${escape(city.name)}${canHarvest('city', city) ? ', V-Source ready' : ''}">
            <span class="city-pin-core" aria-hidden="true"></span><span class="city-pin-label" aria-hidden="true">${escape(city.name)}</span>
          </button>`).join('')}
      </div>
    </div>
    <div class="theater-footer">
      <label for="city-target">City index</label>
      <select class="field-select" id="city-target" data-action="select-city">
        <option value="">Select a signature city</option>
        ${FACTIONS.map((item) => `<optgroup label="${escape(item.name)}">${CITIES.filter((city) => city.faction === item.id)
          .map((city) => `<option value="${city.id}">${escape(city.name)}</option>`).join('')}</optgroup>`).join('')}
      </select>
      <span class="theater-footer-note"><i aria-hidden="true"></i> V-Source available</span>
    </div>`;
}

function renderSolar() {
  return `
    <div class="solar-stage">
      <div class="solar-canvas-host" aria-label="Interactive three-dimensional solar system"></div>
      <p class="solar-notice" role="status">Loading the solar system…</p>
      <div class="solar-controls" aria-label="Solar camera and orbit controls">
        <button type="button" class="btn btn-ghost" data-action="solar-play" disabled>${reducedMotion() ? 'Play Orbits' : 'Pause Orbits'}</button>
        <button type="button" class="btn btn-ghost" data-action="solar-reset" disabled>Reset Camera</button>
      </div>
    </div>
    <div class="solar-targets" role="group" aria-label="Quick Target Selector">
      <span>Quick targets</span>
      ${[{ id: 'sun', name: 'Sun', type: 'sun' },
        ...SOLAR_PLANETS.map((planet) => ({ ...planet, type: 'planet' })),
        ...SPACE_FLEETS.map((fleet) => ({ ...fleet, type: 'fleet' }))].map(({ type, id, name, faction }) => `
          <button type="button" class="solar-target" data-action="solar-target" data-type="${type}" data-target="${id}"
            style="--target-color: ${faction ? getFactionById(faction).color : 'var(--faction-accent)'}"
            aria-expanded="false" aria-controls="field-inspector" aria-label="${escape(name)}">
            ${escape(faction ? getFactionById(faction).shortName + ' Fleet' : name)}
          </button>`).join('')}
    </div>`;
}

function closeTheater() {
  theaterRevision += 1;
  solar?.dispose();
  solar = null;
}

function activateTheater() {
  const host = mainEl.querySelector('.solar-canvas-host');
  if (!host) return;
  const revision = ++theaterRevision;
  const notice = mainEl.querySelector('.solar-notice');
  const play = mainEl.querySelector('[data-action="solar-play"]');
  const reset = mainEl.querySelector('[data-action="solar-reset"]');
  const init = async () => {
    try {
      const { mountSolarSystem } = await import('./solar-three.js');
      if (revision !== theaterRevision || !host.isConnected) return;
      solar = mountSolarSystem(host, {
        planets: SOLAR_PLANETS, fleets: SPACE_FLEETS, onTarget: inspectSolarTarget,
      });
    } catch {
      if (revision !== theaterRevision) return;
    }
    if (!solar) {
      notice.textContent = '3D view unavailable. Use Quick Targets to inspect planets and fleets.';
      return;
    }
    notice.hidden = true;
    play.disabled = false;
    reset.disabled = false;
    play.textContent = solar.paused ? 'Play Orbits' : 'Pause Orbits';
    host.addEventListener('solar-playback', ({ detail }) => {
      play.textContent = detail.paused ? 'Play Orbits' : 'Pause Orbits';
    });
    const active = mainEl.querySelector('.solar-target[aria-expanded="true"]');
    if (active) solar.focus(active.dataset.target);
  };
  requestAnimationFrame(() => { if (revision === theaterRevision) void init(); });
}

function replaceTheater() {
  closeInspector();
  closeTheater();
  mainEl.querySelector('#theater').innerHTML = renderTheater(getFactionById(state.factionId));
  activateTheater();
  announce(state.mapLayer === 'surface' ? 'Terran Theater' : 'Solar Dominion');
}

function jumpToFrame(id, focus = true) {
  const target = document.getElementById(id);
  if (!target) return;
  target.scrollIntoView({ behavior: reducedMotion() ? 'instant' : 'smooth', block: 'start' });
  if (focus) {
    const heading = target.querySelector('h1, h2');
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }
}

function observeFrames() {
  const sections = FRAME_LINKS.map(([id]) => document.getElementById(id));
  frameObserver = new IntersectionObserver(() => {
    const offset = mainEl.querySelector('.frame-nav').getBoundingClientRect().bottom + 36;
    const visible = sections.findLast((section) => section.getBoundingClientRect().top <= offset) || sections[0];
    mainEl.querySelectorAll('.frame-nav button').forEach((button) => {
      if (button.dataset.frame === visible.id) button.setAttribute('aria-current', 'location');
      else button.removeAttribute('aria-current');
    });
  }, { rootMargin: '-18% 0px -60% 0px' });
  for (const section of sections) frameObserver.observe(section);
}

function listValues(items) {
  return Array.isArray(items) ? items : items == null ? [] : [items];
}

function valueLabel(item) {
  if (!item || typeof item !== 'object') return String(item ?? '');
  return [item.label || item.name, item.value ?? item.bonus ?? item.description].filter((value) => value != null).join(' · ');
}

function techTree() {
  return getTechTreeForFaction(state.factionId) || { branches: [], nodes: [] };
}

function techName(value, tree = techTree()) {
  const id = typeof value === 'object' && value ? value.id : value;
  return tree.nodes.find((node) => node.id === id)?.name || valueLabel(value);
}

function techState(node) {
  const unlocked = state.unlockedTechs[state.factionId];
  if (unlocked.has(node.id)) return 'researched';
  if (!listValues(node.requires).every((id) => unlocked.has(id))) return 'locked';
  if (state.vSource[state.factionId] < node.cost) return 'unfunded';
  return 'ready';
}

const TECH_STATUS = { researched: 'Researched', locked: 'Prerequisites required', unfunded: 'Insufficient V-Source', ready: 'Ready to research' };

function techTelemetry(faction, tree = techTree()) {
  const researched = tree.nodes.filter((node) => state.unlockedTechs[faction.id].has(node.id));
  const traits = researched.map((node) => valueLabel(node.trait)).filter(Boolean);
  const ready = [...CITIES.filter((site) => canHarvest('city', site)), ...SOLAR_PLANETS.filter((site) => canHarvest('planet', site))];
  return {
    balance: state.vSource[faction.id].toLocaleString('en-US'),
    count: `${researched.length} / ${tree.nodes.length}`,
    traits,
    collect: ready.reduce((sum, site) => sum + site.vSourceYield, 0),
    hasResearch: researched.length > 0,
  };
}

function traitSummary(traits) {
  return traits.length ? `<ul>${traits.map((trait) => `<li>${escape(trait)}</li>`).join('')}</ul>` :
    '<p>Research a technology to activate its trait.</p>';
}

function renderTechnology(faction) {
  const tree = techTree();
  const data = techTelemetry(faction, tree);
  return `
    <section class="command-frame technology-frame" id="tech-tree" aria-labelledby="tech-heading">
      <div class="frame-heading">
        <h2 id="tech-heading">Technology Tree</h2>
        <p>Research prerequisites to advance through each branch.</p>
      </div>
      <div class="tech-telemetry">
        <dl class="telemetry-values">
          <div><dt>V-SRC</dt><dd class="v-source-balance" data-tech-balance>${data.balance}</dd></div>
          <div><dt>Researched</dt><dd data-tech-count>${data.count}</dd></div>
        </dl>
        <details class="active-traits">
          <summary>Active traits <span data-trait-count>${data.traits.length}</span></summary>
          <div data-active-traits>${traitSummary(data.traits)}</div>
        </details>
        <div class="tech-tools">
          <button type="button" class="btn btn-ghost" data-action="collect-ready" ${data.collect ? '' : 'disabled'}>
            COLLECT ALL READY <span data-collect-total>${data.collect ? `+${data.collect}` : ''}</span>
          </button>
          <button type="button" class="btn btn-ghost" data-action="reset-tree" ${data.hasResearch ? '' : 'disabled'}>+ RESET TREE</button>
        </div>
      </div>
      <div class="tech-board">
        <svg class="tech-connectors" aria-hidden="true"></svg>
        ${tree.branches.length ? '' : '<p class="archive-empty">Technology records are unavailable in this preview.</p>'}
        ${tree.branches.map((branch) => {
          const nodes = tree.nodes.filter((node) => node.branchId === branch.id);
          const tiers = [...new Set(nodes.map(({ tier }) => tier))].sort((a, b) => a - b);
          const slots = [...new Set(nodes.map(({ slot }) => slot))].sort((a, b) => a - b);
          return `<section class="tech-branch" aria-labelledby="branch-${escape(branch.id)}">
            <header><h3 id="branch-${escape(branch.id)}">${escape(branch.name)}</h3><p>${escape(branch.subtitle)}</p></header>
            <div class="tech-grid">
              ${tiers.map((tier, index) => `<span class="tech-tier" style="--tier:${index + 1}" aria-hidden="true">Tier ${tier}</span>`).join('')}
              ${[...nodes].sort((a, b) => a.tier - b.tier || a.slot - b.slot).map((node) => {
                const status = techState(node);
                return `<button type="button" class="tech-node" style="--tier:${tiers.indexOf(node.tier) + 1};--slot:${slots.indexOf(node.slot) + 1}"
                  data-action="research-tech" data-tech="${escape(node.id)}" data-tech-state="${status}"
                  aria-expanded="false" aria-controls="field-inspector" aria-label="${escape(node.name)}, ${TECH_STATUS[status]}">
                  <span class="tech-icon" aria-hidden="true">${renderTechIcon(node.iconId)}</span>
                  <strong>${escape(node.name)}</strong>
                  <span class="tech-cost" data-tech-cost>${status === 'researched' ? 'Researched' : `${node.cost} V-SRC`}</span>
                </button>`;
              }).join('')}
            </div>
          </section>`;
        }).join('')}
      </div>
    </section>`;
}

function connectTechBoard() {
  const board = mainEl.querySelector('.tech-board');
  if (!board) return;
  techObserver = new ResizeObserver(drawTechConnectors);
  techObserver.observe(board);
}

function drawTechConnectors() {
  const board = mainEl.querySelector('.tech-board');
  if (!board) return;
  const svg = board.querySelector('.tech-connectors');
  const rect = board.getBoundingClientRect();
  const vertical = matchMedia('(max-width: 620px)').matches;
  const buttons = new Map([...board.querySelectorAll('[data-tech]')].map((button) => [button.dataset.tech, button]));
  const edges = [];
  for (const node of techTree().nodes) {
    const target = buttons.get(node.id)?.getBoundingClientRect();
    if (!target) continue;
    for (const required of listValues(node.requires)) {
      const source = buttons.get(required)?.getBoundingClientRect();
      if (!source) continue;
      const crossesBranch = buttons.get(required).closest('.tech-branch') !== buttons.get(node.id).closest('.tech-branch');
      const down = vertical || crossesBranch;
      const sx = (down ? source.left + source.width / 2 : source.right) - rect.left;
      const sy = (down ? source.bottom : source.top + source.height / 2) - rect.top;
      const tx = (down ? target.left + target.width / 2 : target.left) - rect.left;
      const ty = (down ? target.top : target.top + target.height / 2) - rect.top;
      const mx = (sx + tx) / 2;
      const my = (sy + ty) / 2;
      const path = down ? `M${sx} ${sy}V${my}H${tx}V${ty}` : `M${sx} ${sy}H${mx}V${ty}H${tx}`;
      const active = state.unlockedTechs[state.factionId].has(required);
      edges.push(`<path class="${active ? 'is-conducting' : ''}" d="${path}"/>`);
    }
  }
  svg.setAttribute('viewBox', `0 0 ${rect.width} ${rect.height}`);
  svg.innerHTML = edges.join('');
}

function refreshResearch() {
  const section = mainEl.querySelector('#tech-tree');
  if (!section) return;
  const faction = getFactionById(state.factionId);
  const tree = techTree();
  const data = techTelemetry(faction, tree);
  section.querySelector('[data-tech-balance]').textContent = data.balance;
  section.querySelector('[data-tech-count]').textContent = data.count;
  section.querySelector('[data-trait-count]').textContent = data.traits.length;
  section.querySelector('[data-active-traits]').innerHTML = traitSummary(data.traits);
  const collect = section.querySelector('[data-action="collect-ready"]');
  collect.disabled = !data.collect;
  collect.querySelector('[data-collect-total]').textContent = data.collect ? `+${data.collect}` : '';
  section.querySelector('[data-action="reset-tree"]').disabled = !data.hasResearch;
  const byId = new Map(tree.nodes.map((node) => [node.id, node]));
  for (const button of section.querySelectorAll('[data-tech]')) {
    const node = byId.get(button.dataset.tech);
    const status = techState(node);
    button.dataset.techState = status;
    button.setAttribute('aria-label', `${node.name}, ${TECH_STATUS[status]}`);
    button.querySelector('[data-tech-cost]').textContent = status === 'researched' ? 'Researched' : `${node.cost} V-SRC`;
  }
  drawTechConnectors();
}

function canHarvest(type, site) {
  return site.vSourceYield > 0 && !state.harvested[state.factionId].has(`${type}:${site.id}`);
}

function harvest(sites) {
  const faction = state.factionId;
  let total = 0;
  for (const [type, site] of sites) {
    if (!site || !canHarvest(type, site)) continue;
    state.harvested[faction].add(`${type}:${site.id}`);
    total += site.vSourceYield;
  }
  if (!total) return;
  state.vSource[faction] += total;
  const saved = saveCommand();
  for (const pin of mainEl.querySelectorAll('.city-pin.is-ready')) {
    const city = getCityById(pin.dataset.city);
    if (canHarvest('city', city)) continue;
    pin.classList.remove('is-ready');
    pin.setAttribute('aria-label', city.name);
  }
  refreshResearch();
  refreshInspector('[data-action="close-inspector"]');
  announce(`Collected ${total} V-SRC. Balance ${state.vSource[faction]}.${saved ? '' : ' Browser storage is unavailable.'}`);
}

function research(node, button) {
  const faction = state.factionId;
  state.unlockedTechs[faction].add(node.id);
  state.vSource[faction] -= node.cost;
  const saved = saveCommand();
  refreshResearch();
  refreshInspector();
  animateTechUnlock(button);
  announce(`Researched ${node.name}. Balance ${state.vSource[faction]} V-SRC.${saved ? '' : ' Browser storage is unavailable.'}`);
}

function resetTree() {
  const faction = state.factionId;
  const researched = techTree().nodes.filter((node) => state.unlockedTechs[faction].has(node.id));
  if (!researched.length) return;
  const refund = researched.reduce((sum, node) => sum + node.cost, 0);
  state.vSource[faction] += refund;
  state.unlockedTechs[faction].clear();
  const saved = saveCommand();
  refreshResearch();
  refreshInspector();
  mainEl.querySelector('.active-traits summary')?.focus({ preventScroll: true });
  announce(`Technology tree reset. Refunded ${refund} V-SRC.${saved ? '' : ' Browser storage is unavailable.'}`);
}

const INSPECTORS = {
  city: getCityById,
  planet: getPlanetById,
  fleet: getFleetById,
  tech: (id) => techTree().nodes.find((node) => node.id === id),
  sun: () => ({ name: 'Sun', summary: 'The central star and reference point for all Solar Dominion orbits.' }),
};

function factionBadge(id) {
  const faction = FACTIONS.find((item) => item.id === id);
  return `<span class="field-badge"${faction ? ` style="--badge-color:${faction.color}"` : ''}>${escape(faction?.name || 'Contested')}</span>`;
}

function media(image, name) {
  return image ? `<img class="field-art" src="${escape(image)}" alt="${escape(name)}" loading="lazy" decoding="async">` : '';
}

function metrics(entries) {
  return `<dl class="field-metrics">${entries.filter(([, value]) => value != null).map(([label, value]) =>
    `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>`;
}

function publicOrder(site) {
  const value = Math.min(100, Math.max(0, Number(site.publicOrder) || 0));
  return `<div class="public-order">
    <span>Public Order</span><strong>${value} / 100 · ${escape(site.publicOrderLabel)}</strong>
    <meter min="0" max="100" value="${value}" aria-label="Public Order">${value}%</meter>
  </div>`;
}

function traitsList(title, entries) {
  if (!entries.length) return '';
  return `<section class="field-traits"><h3>${escape(title)}</h3><ul>${entries.map((entry) => `
    <li>${typeof entry === 'object' && entry ? `<strong>${escape(entry.label || entry.name)}</strong><span>${escape(entry.value ?? entry.bonus ?? entry.description)}</span>` : escape(entry)}</li>`).join('')}</ul></section>`;
}

function chapterButton(id, label) {
  return id ? `<button type="button" class="btn btn-ghost" data-action="open-reader" data-chapter="${escape(id)}">${label}</button>` : '';
}

function harvestButton(type, site) {
  if (!(site.vSourceYield > 0)) return '';
  return canHarvest(type, site)
    ? `<button type="button" class="btn btn-primary" data-action="harvest" data-type="${type}" data-id="${escape(site.id)}">HARVEST +${site.vSourceYield} V-SRC</button>`
    : '<span class="field-badge">V-SOURCE COLLECTED</span>';
}

function inspectorMarkup(type, data) {
  let subtitle = '';
  let badge = '';
  let detail = '';
  let actions = '';
  if (type === 'city') {
    subtitle = `${data.countryRegion} · ${data.coords}`;
    badge = factionBadge(data.faction);
    detail = `${metrics([['Population', data.population], ['GDP Index', data.gdpIndex], ['Defense Rating', data.defenseRating]])}
      ${publicOrder(data)}${traitsList('City traits', listValues(data.traits))}<p>${escape(data.brief)}</p>`;
    actions = harvestButton(type, data) + chapterButton(data.linkedChapterId, 'READ DOSSIER');
  } else if (type === 'planet') {
    subtitle = data.orbitLabel;
    badge = factionBadge(data.controller);
    detail = `${metrics([['Population', data.population]])}${publicOrder(data)}
      ${traitsList('Tech-linked traits', listValues(data.techTraits))}<p>${escape(data.summary)}</p>`;
    actions = harvestButton(type, data);
  } else if (type === 'fleet') {
    subtitle = `${data.flagship} · ${data.shipClass}`;
    badge = factionBadge(data.faction);
    detail = `${metrics([['Commander', data.commander], ['Status', data.status],
      ['Capitals', data.strength.capitals], ['Escorts', data.strength.escorts], ['Strike Wings', data.strength.strikeWings]])}
      ${traitsList('Doctrine', listValues(data.doctrine))}${traitsList('Armament', listValues(data.armament))}
      <p>${escape(data.summary)}</p>`;
  } else if (type === 'tech') {
    const tree = techTree();
    const branch = tree.branches.find((item) => item.id === data.branchId);
    subtitle = `Tier ${data.tier} · ${branch?.name || ''}`;
    badge = `<span class="field-badge">${TECH_STATUS[techState(data)]}</span>`;
    const links = (refs) => listValues(refs).map((value) => techName(value, tree)).join(', ') || 'None';
    detail = `${metrics([['Research cost', `${data.cost} V-SRC`], ['Trait', valueLabel(data.trait)], ['Requires', links(data.requires)], ['Unlocks', links(data.unlocks)]])}
      ${traitsList('Bonuses', listValues(data.bonuses).map(valueLabel))}<p>${escape(data.summary)}</p>`;
  } else {
    detail = `<p>${escape(data.summary)}</p>`;
  }
  return `
    <div class="inspector-art" ${data.image ? '' : 'hidden'}>${media(data.image, data.name)}</div>
    <div class="inspector-copy">
      <header><div><h2 id="inspector-heading">${escape(data.name)}</h2>${subtitle ? `<p>${escape(subtitle)}</p>` : ''}${badge}</div>
        <button type="button" class="inspector-close" data-action="close-inspector" aria-label="Close inspector">
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>
        </button>
      </header>
      ${detail}
      ${actions ? `<div class="inspector-actions">${actions}</div>` : ''}
    </div>`;
}

function inspectorPanel() {
  return document.getElementById('field-inspector');
}

function inspectorOpen(panel) {
  return typeof panel.showPopover === 'function' ? panel.matches(':popover-open') : panel.classList.contains('is-open');
}

function forgetInspector() {
  clearTimeout(closeInspectorTimer);
  inspected?.trigger?.setAttribute('aria-expanded', 'false');
  inspected = null;
}

function closeInspector(restoreFocus = false) {
  const trigger = inspected?.trigger;
  const panel = inspectorPanel();
  forgetInspector();
  suppressInspectorFocus = true;
  if (panel && inspectorOpen(panel)) {
    if (typeof panel.hidePopover === 'function') panel.hidePopover();
    else panel.classList.remove('is-open');
  }
  if (restoreFocus && trigger?.isConnected) trigger.focus({ preventScroll: true });
  suppressInspectorFocus = false;
}

function positionInspector() {
  const panel = inspectorPanel();
  if (!inspected || !panel || !inspectorOpen(panel)) return;
  const rect = inspected.trigger?.getBoundingClientRect();
  const viewportWidth = document.documentElement.clientWidth;
  const { x, y } = inspected.point || (rect ?
    { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } :
    { x: viewportWidth / 2, y: innerHeight / 2 });
  const width = panel.offsetWidth;
  const height = panel.offsetHeight;
  const margin = 12;
  const gap = rect ? Math.min(rect.width / 2 + 10, 65) : 22;
  const clamp = (value, max) => Math.max(margin, Math.min(value, max - margin));
  const compact = matchMedia('(max-width: 620px)').matches;
  const left = compact ? (viewportWidth - width) / 2 :
    x + gap + width + margin <= viewportWidth ? x + gap : x - gap - width;
  const top = compact ? innerHeight - height - margin : y - Math.min(80, height * 0.28);
  panel.style.left = `${clamp(left, viewportWidth - width)}px`;
  panel.style.top = `${clamp(top, innerHeight - height)}px`;
}

function refreshInspector(focusSelector) {
  const panel = inspectorPanel();
  if (!inspected || !panel) return;
  const data = INSPECTORS[inspected.type](inspected.id);
  if (!data) return;
  const hadFocus = panel.contains(document.activeElement);
  const scroll = panel.scrollTop;
  panel.innerHTML = inspectorMarkup(inspected.type, data);
  panel.scrollTop = scroll;
  positionInspector();
  if (hadFocus || focusSelector) panel.querySelector(focusSelector || '.inspector-close')?.focus({ preventScroll: true });
}

function openInspector(type, id, { trigger = null, point = null, lock = false, focus = false } = {}) {
  const panel = inspectorPanel();
  const data = INSPECTORS[type]?.(id);
  if (!panel || !data) return;
  clearTimeout(closeInspectorTimer);
  if (inspected?.lock && !lock) return;
  const native = typeof panel.showPopover === 'function';
  const mode = lock ? 'manual' : 'hint';
  if (native && panel.popover !== mode) {
    // A click must survive the native hint's light-dismiss gesture.
    if (inspectorOpen(panel)) closeInspector();
    panel.popover = mode;
    if (panel.popover !== mode) panel.popover = 'manual';
  }
  const same = inspected?.id === id && inspected?.type === type && inspectorOpen(panel);
  if (inspected?.trigger !== trigger) inspected?.trigger?.setAttribute('aria-expanded', 'false');
  inspected = { type, id, trigger: trigger || (same ? inspected.trigger : null), point, lock };
  inspected.trigger?.setAttribute('aria-expanded', 'true');
  panel.classList.toggle('is-locked', lock);
  if (!same) {
    panel.innerHTML = inspectorMarkup(type, data);
    panel.scrollTop = 0;
  }
  if (!inspectorOpen(panel)) {
    if (native) panel.showPopover();
    else panel.classList.add('is-open');
  }
  positionInspector();
  if (focus) panel.querySelector('.inspector-close')?.focus({ preventScroll: true });
}

function scheduleInspectorClose() {
  clearTimeout(closeInspectorTimer);
  if (inspected?.lock) return;
  closeInspectorTimer = setTimeout(() => {
    const panel = inspectorPanel();
    if (!panel?.matches(':hover, :focus-within') && !inspected?.trigger?.matches(':hover, :focus')) closeInspector();
  }, 210);
}

function inspectSolarTarget(target, point, lock) {
  if (!target) {
    if (lock) closeInspector();
    else scheduleInspectorClose();
    return;
  }
  const trigger = lock ? mainEl.querySelector(`.solar-target[data-target="${CSS.escape(target.id)}"]`) : null;
  if (lock && inspected?.lock && inspected.id === target.id) {
    closeInspector();
    return;
  }
  openInspector(target.type, target.id, { trigger, point, lock });
}

function inspectTrigger(button, lock = false, focus = false) {
  if (button.dataset.city) openInspector('city', button.dataset.city, { trigger: button, lock, focus });
  else if (button.dataset.tech) openInspector('tech', button.dataset.tech, { trigger: button, lock, focus });
  else if (button.dataset.target) openInspector(button.dataset.type, button.dataset.target, { trigger: button, lock, focus });
}

function arsenalFor(faction, category) {
  const records = ARSENAL_DATA[faction.id] || {};
  return Array.isArray(records) ? records.filter((item) => (item.categoryId ?? item.category) === category) : records[category] || [];
}

function statBars(stats) {
  const entries = Array.isArray(stats) ? stats : Object.entries(stats || {}).map(([label, value]) => ({ label, value }));
  return `<div class="asset-stats" aria-label="Combat specifications">${entries.slice(0, 3).map(({ label, value }) => {
    const width = Math.max(0, Math.min(100, Number(value) || 0));
    return `<div class="asset-stat"><span>${escape(label)}</span><meter min="0" max="100" value="${width}" aria-label="${escape(label)}">${width}%</meter>
      <strong>${escape(value)}</strong></div>`;
  }).join('')}</div>`;
}

function renderAssetCard(item, specialRole) {
  const required = listValues(item.requiredTechId ?? item.requiredTech ?? item.techRequired ?? item.requires);
  const special = item.specialType || (item.superweapon || item.isSuperweapon ? 'Superweapon' : '') ||
    specialRole || (item.special || item.isSpecial ? 'Special' : '');
  const tier = item.tierLabel || (typeof item.tier === 'number' ? `Tier ${item.tier}` : item.tier);
  const badge = special || item.badge || tier;
  return `<article class="asset-card ${state.selectedCardKey === `asset:${item.id}` ? 'is-selected' : ''}" data-card-id="asset:${escape(item.id)}">
    <div class="asset-visual">
      ${media(item.image, item.name)}
      <div class="asset-caption">
        <div class="asset-identifiers"><span>${escape(item.code)}</span>${badge ? `<span class="field-badge">${escape(badge)}</span>` : ''}</div>
        <h3>${escape(item.name)}</h3><p>${escape(item.role)}</p>
      </div>
    </div>
    <div class="asset-copy">
      ${statBars(item.stats)}
      <div class="asset-ability"><h4>Tactical ability</h4><p>${escape(valueLabel(item.ability ?? item.tacticalAbility))}</p></div>
      ${required.map((tech) => {
        const id = typeof tech === 'object' ? tech.id : tech;
        const node = techTree().nodes.find((item) => item.id === id);
        const name = node?.name || item.requiredTechLabel || valueLabel(item.requiredTech) || techName(tech);
        return node
          ? `<button type="button" class="asset-tech-link" data-action="jump-tech" data-tech-link="${escape(id)}">Required tech · ${escape(name)}</button>`
          : `<span class="field-badge">Required tech · ${escape(name)}</span>`;
      }).join('')}
      ${required.length ? '' : '<span class="field-badge">Required tech · None</span>'}
    </div>
  </article>`;
}

function renderSpecialForces(faction) {
  return `<section class="command-frame special-frame" id="special-forces" aria-labelledby="special-heading">
    <div class="frame-heading"><h2 id="special-heading">Special Forces</h2><p>${escape(faction.name)} signature units and installations.</p></div>
    ${CATEGORY_IDS.length ? `
      <div class="special-group"><h3>Special Units</h3><div class="command-card-grid">${getSpecialUnits(faction.id).map((item) => renderAssetCard(item, 'Special Unit')).join('')}</div></div>
      <div class="special-group"><h3>Special Constructions</h3><div class="command-card-grid">${getSpecialConstructions(faction.id).map((item) => renderAssetCard(item, 'Special Structure')).join('')}</div></div>` :
      '<p class="archive-empty">Special Forces records are unavailable in this preview.</p>'}
  </section>`;
}

function renderArsenalGrid(faction) {
  return arsenalFor(faction, state.arsenalFilter).map((item) => renderAssetCard(item)).join('');
}

function renderArsenalView(faction) {
  return `<section class="command-frame archive-frame" aria-labelledby="arsenal-heading">
    <div class="frame-heading"><h1 id="arsenal-heading">Arsenal</h1><p>${escape(faction.name)} force dossier</p></div>
    ${CATEGORY_IDS.length ? `<div class="arsenal-toolbar" role="group" aria-label="Arsenal categories">
      ${CATEGORY_IDS.map((category) => `<button type="button" class="btn ${category === state.arsenalFilter ? 'btn-primary' : 'btn-ghost'}"
        data-action="filter-arsenal" data-filter="${category}" aria-pressed="${category === state.arsenalFilter}">
        ${ARSENAL_LABELS[category]} <span class="tabular">${arsenalFor(faction, category).length}</span></button>`).join('')}
    </div>
    <div class="command-card-grid arsenal-grid">${renderArsenalGrid(faction)}</div>` :
      '<p class="archive-empty">Arsenal records are unavailable in this preview.</p>'}
  </section>`;
}

function filterArsenal(category) {
  if (!CATEGORY_IDS.includes(category) || category === state.arsenalFilter) return;
  state.arsenalFilter = category;
  for (const button of mainEl.querySelectorAll('[data-filter]')) {
    const active = button.dataset.filter === category;
    button.classList.toggle('btn-primary', active);
    button.classList.toggle('btn-ghost', !active);
    button.setAttribute('aria-pressed', String(active));
  }
  const faction = getFactionById(state.factionId);
  mainEl.querySelector('.arsenal-grid').innerHTML = renderArsenalGrid(faction);
  animateCommandScene(mainEl, 'arsenal', { filterOnly: true });
  announce(`${ARSENAL_LABELS[category]} · ${arsenalFor(faction, category).length} assets`);
}

function missionStatus(status) {
  return String(status || 'author draft').trim().replace(/[_-]+/g, ' ').toUpperCase();
}

function renderMission(mission) {
  const status = missionStatus(mission.status);
  const location = [mission.locationLabel, mission.coords].filter(Boolean).join(' · ');
  return `<article class="asset-card mission-card ${state.selectedCardKey === `mission:${mission.id}` ? 'is-selected' : ''}" data-card-id="mission:${escape(mission.id)}">
    <div class="asset-visual">
      ${media(mission.image, mission.title)}
      <div class="asset-caption">
        <div class="asset-identifiers"><span>${escape(mission.code)}</span><span class="field-badge" data-status="${escape(status)}">${escape(status)}</span></div>
        <h2>${escape(mission.title)}</h2>
      </div>
    </div>
    <div class="asset-copy">
      <div class="mission-tags"><span>${escape(mission.missionType)}</span><span>${escape(mission.campaignArc)}</span></div>
      ${mission.cityId ? `<button type="button" class="asset-tech-link" data-action="jump-city" data-city="${escape(mission.cityId)}">
        ${escape(location)}</button>` : `<p>${escape(location)}</p>`}
      <div><h3>Objective</h3><p>${escape(mission.objective)}</p></div>
      <div><h3>Brief</h3><p>${escape(mission.brief)}</p></div>
      <div class="mission-roster"><h3>Assigned personnel</h3><ul>
        ${listValues(mission.personnel).map((person) => `<li><strong>${escape(person.callsign)}</strong><span>${escape(person.name)} · ${escape(person.role)}</span></li>`).join('')}
      </ul></div>
      ${chapterButton(mission.chapterId, 'OPEN LINKED CHAPTER')}
    </div>
  </article>`;
}

function renderMissionsView(faction) {
  return `<section class="command-frame archive-frame" aria-labelledby="missions-heading">
    <div class="frame-heading"><h1 id="missions-heading">Mission Operations</h1><p>${escape(faction.name)} campaign records</p></div>
    <aside class="author-planning"><strong>Author planning</strong><p>Mission Operations is ready for author review and campaign expansion.</p></aside>
    ${MISSIONS_DATA[faction.id]?.length ? `<div class="command-card-grid">${MISSIONS_DATA[faction.id].map(renderMission).join('')}</div>` :
      '<p class="archive-empty">No mission records are available for this faction.</p>'}
  </section>`;
}

function renderCharactersView(faction) {
  return `<section class="command-frame archive-frame" aria-labelledby="characters-heading">
    <div class="frame-heading"><h1 id="characters-heading">Characters</h1><p>${escape(faction.name)} personnel archive</p></div>
    <div class="command-card-grid">
      ${(CHARACTERS[faction.id] || []).map((character) => `
        <article class="personnel-card ${state.selectedCardKey === `char:${character.callsign}` ? 'is-selected' : ''}" data-card-id="char:${escape(character.callsign)}">
          <div class="asset-identifiers"><span>${escape(character.callsign)}</span><span class="field-badge">${escape(character.clearance)}</span></div>
          <h2>${escape(character.name)}</h2><p class="personnel-role">${escape(character.role)}</p>
          <p>${escape(character.bio)}</p><blockquote>“${escape(character.quote)}”</blockquote>
        </article>`).join('')}
    </div>
  </section>`;
}

function renderReaderScene() {
  const library = chapterLibrary();
  const chapter = resolveChapter(state.chapterId);
  const index = library.findIndex((item) => item.id === chapter.id);
  const previous = library[index - 1];
  const next = library[index + 1];
  const prose = typeof chapter.markdown === 'string' ? renderMarkdown(chapter.markdown) :
    listValues(chapter.paragraphs).map((paragraph) => `<p>${escape(paragraph)}</p>`).join('');
  mainEl.innerHTML = `
    <section class="scene-reader" aria-label="The Two Faces Sky Reading Room">
      <header class="reader-toolbar">
        <button type="button" class="btn btn-ghost" data-action="return-command">← COMMAND HUB</button>
        <div class="reader-controls">
          <label class="sr-only" for="chapter-select">Select Chapter</label>
          <select id="chapter-select" class="reader-select" data-action="select-chapter">
            ${library.map((item) => `<option value="${escape(item.id)}" ${item.id === chapter.id ? 'selected' : ''}>${escape(item.number)} · ${escape(item.title)}</option>`).join('')}
          </select>
          <button type="button" class="btn btn-ghost" data-action="font-dec" aria-label="Decrease text size">A−</button>
          <button type="button" class="btn btn-ghost" data-action="font-inc" aria-label="Increase text size">A+</button>
          <button type="button" class="btn btn-ghost" data-action="toggle-reader-crt" aria-pressed="${state.crtMode === 'subtle'}">STATIC: ${state.crtMode === 'subtle' ? 'SUBTLE' : 'OFF'}</button>
          <button type="button" class="btn btn-primary" data-action="import-chapter" aria-haspopup="dialog">IMPORT .MD</button>
        </div>
      </header>
      <article class="reader-article" style="--reader-font-size:${state.fontSize}px">
        <div class="reader-article-inner">
          <span class="telemetry-kicker">${escape(chapter.number)} · ${escape(chapter.readingMinutes)} MIN READ</span>
          <h1 class="reader-chapter-title" tabindex="-1">${escape(chapter.title)}</h1>
          ${chapter.subtitle ? `<p class="reader-chapter-meta">${escape(chapter.subtitle)}</p>` : ''}
          <div class="reader-prose">${prose}</div>
          <p class="reader-colophon">Reading progress and imported chapters are stored in this browser.</p>
          <nav class="reader-footer-nav" aria-label="Chapter navigation">
            ${previous ? chapterButton(previous.id, '← ' + escape(previous.number)) : '<span></span>'}
            ${next ? chapterButton(next.id, 'NEXT · ' + escape(next.number) + ' →') :
              '<button type="button" class="btn btn-ghost" data-action="return-command">RETURN TO COMMAND HUB</button>'}
          </nav>
        </div>
      </article>
      ${renderImportDialog()}
    </section>`;
  const dialog = mainEl.querySelector('#chapter-import');
  wireImportDialog(dialog, CHAPTERS, (id, deleted) => {
    if (id || deleted === state.chapterId) {
      if (dialog.open) dialog.close();
      navigate({ scene: 'reader', chapterId: id || CHAPTERS[0].id }, { focus: '.reader-chapter-title' });
      return true;
    }
    const option = mainEl.querySelector(`#chapter-select option[value="${CSS.escape(deleted)}"]`);
    option?.remove();
    // Rebuild chapter navigation so deletion never leaves a stale previous/next link.
    const remaining = chapterLibrary();
    const current = remaining.findIndex((item) => item.id === state.chapterId);
    mainEl.querySelector('.reader-footer-nav').innerHTML =
      (remaining[current - 1] ? chapterButton(remaining[current - 1].id, '← ' + escape(remaining[current - 1].number)) : '<span></span>') +
      (remaining[current + 1] ? chapterButton(remaining[current + 1].id, 'NEXT · ' + escape(remaining[current + 1].number) + ' →') :
        '<button type="button" class="btn btn-ghost" data-action="return-command">RETURN TO COMMAND HUB</button>');
    return false;
  });
  announce(`Reading ${chapter.number} · ${chapter.title}`);
}

function render({ deferCommandMotion = false } = {}) {
  unmountThreeHero();
  closeInspector();
  closeTheater();
  techObserver?.disconnect();
  frameObserver?.disconnect();

  const sceneChanged = lastMotionView.scene !== state.scene;
  const factionChanged = lastMotionView.factionId !== state.factionId;
  const tabChanged = lastMotionView.commandTab !== state.commandTab;
  if (state.scene === 'entry') {
    renderEntryScene();
    const host = document.getElementById('entry-three-host');
    const slideTelemetry = document.getElementById('entry-slide-telemetry');
    const signalBadge = document.getElementById('entry-signal-badge');
    const active = getFactionById(state.hoveredFactionId || state.factionId);
    if (host) {
      cleanupThreeHero = mountThreeHero(host, {
        slides: HERO_BATTLE_SLIDES,
        textureUrl: './assets/entry-wallpaper.jpg',
        accentHex: active.color,
        onSlideChange: createSlideChangeHandler(host, HERO_BATTLE_SLIDES, 'entry', (slide, counter) => {
          if (slideTelemetry) {
            slideTelemetry.textContent = `${counter} · ${slide.terrain ?? ''} · ${slide.viewpoint ?? ''}`;
          }
          if (signalBadge) {
            signalBadge.textContent = `LIVE FEED · ${counter}`;
          }
        }),
      });
    }
    if (sceneChanged) animateEntryScene(mainEl);
  } else if (state.scene === 'factions') {
    renderFactionsScene();
    const host = document.getElementById('faction-three-host');
    const active = getFactionById(state.factionId);
    const slides = getFactionGallery(state.factionId);
    const categoryEl = document.getElementById('faction-slide-category');
    const counterEl = document.getElementById('faction-slide-counter');
    const titleEl = document.getElementById('faction-slide-title');
    const captionEl = document.getElementById('faction-slide-caption');
    if (host) {
      cleanupThreeHero = mountThreeHero(host, {
        slides,
        textureUrl: active.portrait,
        accentHex: active.color,
        intervalMs: 5500,
        onSlideChange: createSlideChangeHandler(host, slides, 'faction', (slide, counter) => {
          if (categoryEl) categoryEl.textContent = slide.category ?? 'Culture';
          if (counterEl) counterEl.textContent = counter;
          if (titleEl) titleEl.textContent = slide.title ?? active.name;
          if (captionEl) captionEl.textContent = slide.caption ?? '';
        }),
      });
    }
    if (sceneChanged) animateFactionsScene(mainEl);
    else if (factionChanged) animateFactionSelectPulse(mainEl);
  } else if (state.scene === 'trailer') {
    renderTrailerScene();
    if (sceneChanged || factionChanged) animateTrailerBeat(mainEl);
  } else if (state.scene === 'command') {
    renderCommandScene();
    if (!deferCommandMotion && (sceneChanged || tabChanged || factionChanged)) animateCommandScene(mainEl, state.commandTab);
    const panel = inspectorPanel();
    panel?.addEventListener('beforetoggle', (event) => {
      if (event.newState === 'closed') forgetInspector();
    });
    mainEl.querySelector('#faction-options').addEventListener('beforetoggle', (event) => {
      if (event.newState === 'open') positionFactionPopover();
    });
  } else if (state.scene === 'reader') {
    renderReaderScene();
    if (sceneChanged || lastMotionView.chapterId !== state.chapterId) animateReaderScene(mainEl);
  }
  Object.assign(lastMotionView, {
    scene: state.scene, factionId: state.factionId, commandTab: state.commandTab, chapterId: state.chapterId,
  });
}

function positionFactionPopover() {
  const trigger = document.getElementById('faction-switch');
  if (!trigger) return;
  const panel = document.getElementById('faction-options');
  const rect = trigger.getBoundingClientRect();
  panel.style.left = `${Math.max(12, Math.min(rect.left, innerWidth - 252))}px`;
  panel.style.top = `${rect.bottom + 7}px`;
}

function focusCity(id) {
  const button = mainEl.querySelector(`.city-pin[data-city="${CSS.escape(id)}"]`);
  if (!button) return;
  jumpToFrame('theater', false);
  button.focus({ preventScroll: true });
  inspectTrigger(button, true);
}

function focusTech(id) {
  const button = mainEl.querySelector(`.tech-node[data-tech="${CSS.escape(id)}"]`);
  if (!button) return;
  button.scrollIntoView({ behavior: 'instant', block: 'center' });
  button.focus({ preventScroll: true });
  inspectTrigger(button, true);
}

function selectCommandCard(event) {
  const target = event.target;
  if (!(target instanceof Element) || target.closest('a, button, select, input, textarea, label')) return;

  const card = target.closest('[data-card-id]');
  if (!card || !mainEl.contains(card)) return;

  const key = card.dataset.cardId;
  state.selectedCardKey = state.selectedCardKey === key ? null : key;

  mainEl.querySelectorAll('[data-card-id]').forEach((item) => {
    item.classList.toggle('is-selected', item.dataset.cardId === state.selectedCardKey);
  });
}

mainEl.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) {
    selectCommandCard(event);
    return;
  }
  const data = button.dataset;
  switch (data.action) {
    case 'inspect-vertex':
      state.hoveredFactionId = data.faction;
      state.factionId = data.faction;
      applyFactionTheme(data.faction);
      cleanupThreeHero?.setAccent?.(getFactionById(data.faction).color);
      syncEntryVertices();
      break;
    case 'entry-slide':
    case 'faction-slide':
      cleanupThreeHero?.goToSlide?.(Number(data.index));
      break;
    case 'enter-factions':
      navigate({ scene: 'factions' });
      break;
    case 'back-entry':
      navigate({ scene: 'entry' });
      break;
    case 'select-faction':
      state.factionId = data.faction;
      applyFactionTheme(state.factionId);
      render();
      mainEl.querySelector(`.faction-pillar[data-faction="${data.faction}"]`)?.focus({ preventScroll: true });
      break;
    case 'launch-trailer':
      navigate({ scene: 'trailer', factionId: state.factionId });
      break;
    case 'skip-trailer':
      navigate({ scene: 'command', factionId: state.factionId, commandTab: 'map' });
      break;
    case 'trailer-toggle-play':
      if (state.trailer.playing) stopTrailerEngine();
      else startTrailerEngine(state.trailer.elapsedMs >= TRAILER_DURATION_MS);
      updateTrailerDomInPlace();
      break;
    case 'trailer-replay':
      startTrailerEngine(true);
      updateTrailerDomInPlace();
      break;
    case 'trailer-audio':
      toggleTrailerAudio();
      break;
    case 'switch-tab':
      if (data.tab !== state.commandTab) navigate({ commandTab: data.tab }, { focus: `[data-tab="${data.tab}"]` });
      break;
    case 'switch-faction':
      if (data.faction === state.factionId) {
        mainEl.querySelector('#faction-options').hidePopover();
        mainEl.querySelector('#faction-switch').focus({ preventScroll: true });
      } else navigate({ factionId: data.faction }, { focus: '#faction-switch' });
      break;
    case 'set-map-layer':
      if (data.layer !== state.mapLayer) navigate({ mapLayer: data.layer }, { focus: `[data-layer="${data.layer}"][data-action="set-map-layer"]` });
      break;
    case 'jump-frame':
      closeInspector();
      jumpToFrame(data.frame);
      break;
    case 'inspect-city':
    case 'solar-target':
      if (inspected?.lock && inspected.trigger === button) {
        closeInspector();
      } else {
        if (data.target) solar?.focus(data.target);
        inspectTrigger(button, true, event.detail === 0);
      }
      break;
    case 'close-inspector':
      closeInspector(true);
      break;
    case 'solar-play':
      if (solar) button.textContent = solar.togglePlayback() ? 'Play Orbits' : 'Pause Orbits';
      break;
    case 'solar-reset':
      closeInspector();
      solar?.reset();
      break;
    case 'harvest':
      harvest([[data.type, INSPECTORS[data.type]?.(data.id)]]);
      break;
    case 'collect-ready':
      harvest([...CITIES.map((city) => ['city', city]), ...SOLAR_PLANETS.map((planet) => ['planet', planet])]);
      if (button.disabled) mainEl.querySelector('.active-traits summary')?.focus({ preventScroll: true });
      break;
    case 'reset-tree':
      resetTree();
      break;
    case 'research-tech': {
      const node = INSPECTORS.tech(data.tech);
      if (!node) break;
      const ready = techState(node) === 'ready';
      inspectTrigger(button, true, event.detail === 0 && !ready);
      if (ready) research(node, button);
      break;
    }
    case 'jump-tech':
      if (state.commandTab === 'map') focusTech(data.techLink);
      else navigate({ commandTab: 'map' }, { after: () => focusTech(data.techLink) });
      break;
    case 'jump-city':
      navigate({ commandTab: 'map', mapLayer: 'surface' }, { after: () => focusCity(data.city) });
      break;
    case 'filter-arsenal':
      filterArsenal(data.filter);
      break;
    case 'open-reader':
      navigate({ scene: 'reader', chapterId: data.chapter || state.chapterId }, { focus: '.reader-chapter-title' });
      break;
    case 'return-command':
      navigate({ scene: 'command' });
      break;
    case 'font-dec':
    case 'font-inc':
      state.fontSize = Math.min(22, Math.max(15, state.fontSize + (data.action === 'font-inc' ? 1 : -1)));
      mainEl.querySelector('.reader-article').style.setProperty('--reader-font-size', `${state.fontSize}px`);
      announce(`Reading text size ${state.fontSize} pixels`);
      break;
    case 'toggle-reader-crt':
      saveCrtMode(state.crtMode === 'subtle' ? 'off' : 'subtle');
      button.textContent = `STATIC: ${state.crtMode.toUpperCase()}`;
      button.setAttribute('aria-pressed', String(state.crtMode === 'subtle'));
      break;
    case 'import-chapter':
      mainEl.querySelector('#chapter-import').showModal();
      break;
  }
});

const INSPECTABLE = '.city-pin, .tech-node, .solar-target';
mainEl.addEventListener('pointerover', (event) => {
  if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
  const button = event.target.closest('.city-pin, .tech-node');
  if (event.target.closest('#field-inspector')) clearTimeout(closeInspectorTimer);
  if (button && !button.contains(event.relatedTarget)) inspectTrigger(button);
});
mainEl.addEventListener('pointerout', (event) => {
  const element = event.target.closest('.city-pin, .tech-node, #field-inspector');
  if (element && !element.contains(event.relatedTarget)) scheduleInspectorClose();
});
mainEl.addEventListener('focusin', (event) => {
  const button = event.target.closest(INSPECTABLE);
  if (button && !suppressInspectorFocus && !touchInspection) inspectTrigger(button);
  else if (event.target.closest('#field-inspector')) clearTimeout(closeInspectorTimer);
});
mainEl.addEventListener('focusout', (event) => {
  if (event.target.closest(INSPECTABLE + ', #field-inspector')) scheduleInspectorClose();
});
mainEl.addEventListener('error', (event) => {
  if (!event.target.matches?.('img.field-art')) return;
  event.target.classList.add('is-missing');
  if (event.target.closest('#field-inspector')) positionInspector();
}, true);
mainEl.addEventListener('change', (event) => {
  const field = event.target;
  if (field.dataset.action === 'select-chapter') {
    navigate({ scene: 'reader', chapterId: field.value }, { focus: '.reader-chapter-title' });
  }
  if (field.dataset.action === 'select-city' && field.value) {
    const id = field.value;
    field.value = '';
    if (getCityById(id)) openInspector('city', id, { trigger: field, lock: true, focus: true });
  }
});
document.addEventListener('pointerdown', (event) => {
  // Mobile browsers focus before synthesizing click. Leave the tap target uncovered.
  touchInspection = event.pointerType === 'touch';
  if (!inspected?.lock) return;
  if (event.target.closest('#field-inspector, .solar-canvas-host') || inspected.trigger?.contains(event.target)) return;
  closeInspector();
}, { capture: true });
document.addEventListener('keydown', (event) => {
  touchInspection = false;
  if (event.key === 'Escape' && inspected) {
    event.preventDefault();
    closeInspector(true);
  }
});
window.addEventListener('resize', () => {
  positionInspector();
  positionFactionPopover();
});
window.addEventListener('scroll', () => {
  if (!inspected) return;
  const panel = inspectorPanel();
  if (panel?.matches(':hover, :focus-within') || inspected.lock) return;
  closeInspector();
}, { passive: true });
window.addEventListener('hashchange', () => navigate(parseHash(), { updateHash: false }));
document.querySelector('.skip-link').addEventListener('click', (event) => {
  event.preventDefault();
  mainEl.focus();
});

state.chapterId = resolveChapter(loadReadingProgress()).id;
initTacticalCursor();
const soundtrackRoot = document.createElement('div');
soundtrackRoot.id = 'soundtrack-root';
appEl.append(soundtrackRoot);
mountSoundtrackPlayer(soundtrackRoot, SOUNDTRACK_TRACKS);
navigate(parseHash(), { updateHash: false });
