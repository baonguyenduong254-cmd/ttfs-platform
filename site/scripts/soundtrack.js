import { SOUNDTRACK_SERIES, SOUNDTRACK_TRACKS, getTrackById } from '../data/soundtrack.js';

const STORAGE_KEY = 'ttfs-soundtrack-v1';

function loadSavedAudioState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { trackId: SOUNDTRACK_TRACKS[0].id, volume: 45, muted: false };
    const parsed = JSON.parse(raw);
    return {
      trackId: getTrackById(parsed.trackId).id,
      volume:
        typeof parsed.volume === 'number'
          ? Math.max(0, Math.min(100, Math.round(parsed.volume)))
          : 45,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return { trackId: SOUNDTRACK_TRACKS[0].id, volume: 45, muted: false };
  }
}

function saveAudioState(state) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        trackId: state.trackId,
        volume: state.volume,
        muted: state.muted,
      })
    );
  } catch {
    // Ignore storage restriction
  }
}

export function initSoundtrackDeck() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { pause() {}, play() {}, selectTrack() {}, destroy() {} };
  }

  const saved = loadSavedAudioState();
  const state = {
    trackId: saved.trackId,
    volume: saved.volume,
    muted: saved.muted,
    filter: 'all', // all | mental-omega | ra3-uprising
    playing: false,
    drawerOpen: false,
    hasStream: false,
    status: 'STANDBY', // STANDBY | BUFFERING | LIVE STREAM | LOCAL AUDIO | STREAM BLOCKED
    localUrls: {}, // trackId -> { url, fileName }
  };

  const existing = document.getElementById('ttfs-audio-deck');
  if (existing) existing.remove();

  const deck = document.createElement('aside');
  deck.id = 'ttfs-audio-deck';
  deck.className = 'ttfs-audio-deck';
  deck.setAttribute('role', 'region');
  deck.setAttribute('aria-label', 'Broadcast Soundtrack Deck');

  const getFilteredTracks = () =>
    state.filter === 'all'
      ? SOUNDTRACK_TRACKS
      : SOUNDTRACK_TRACKS.filter((t) => t.series === state.filter);

  const filterRowHtml = () =>
    SOUNDTRACK_SERIES.map((s) => {
      const count =
        s.id === 'all'
          ? SOUNDTRACK_TRACKS.length
          : SOUNDTRACK_TRACKS.filter((t) => t.series === s.id).length;
      const active = state.filter === s.id;
      return `
        <button
          type="button"
          class="audio-filter-btn ${active ? 'is-active' : ''}"
          data-audio-action="filter-series"
          data-series="${s.id}"
          aria-pressed="${active}"
        >
          ${s.label} <span class="tabular">(${count})</span>
        </button>
      `;
    }).join('');

  const trackRowsHtml = () =>
    getFilteredTracks()
      .map((t) => {
        const isSelected = t.id === state.trackId;
        const localInfo = state.localUrls[t.id];
        const sourceLabel = localInfo ? `LOCAL: ${localInfo.fileName}` : t.album;
        return `
          <div class="audio-track-row ${isSelected ? 'is-active' : ''}" data-track-row="${t.id}">
            <button
              type="button"
              class="audio-track-btn ${isSelected ? 'is-active' : ''}"
              data-audio-action="select-track"
              data-track="${t.id}"
              aria-pressed="${isSelected}"
            >
              <span class="audio-track-ch tabular">${t.channel}</span>
              <span class="audio-series-tag">${t.seriesTag}</span>
              <span class="audio-track-meta">
                <span class="audio-track-title">${t.title}</span>
                <span class="audio-track-sub">${t.artist} · ${sourceLabel}</span>
              </span>
              <span class="audio-track-led ${isSelected && state.playing ? 'is-live' : ''}" aria-hidden="true"></span>
            </button>
            <a
              class="audio-yt-link"
              href="${t.youtubeUrl}"
              target="_blank"
              rel="noopener noreferrer"
              title="Open official track on YouTube"
              aria-label="Open ${t.title} on YouTube"
            >
              ↗ YT
            </a>
          </div>
        `;
      })
      .join('');

  deck.innerHTML = `
    <audio id="ttfs-local-audio" preload="none" hidden></audio>
    <input id="ttfs-local-file-input" type="file" accept="audio/*" hidden />

    <div class="audio-pill">
      <button
        type="button"
        class="audio-pill-btn audio-play-btn"
        data-audio-action="toggle-play"
        aria-label="Play or pause theme soundtrack"
        aria-pressed="false"
      >
        <span class="audio-play-glyph" data-audio-play-glyph aria-hidden="true">▶</span>
      </button>

      <button
        type="button"
        class="audio-readout-btn"
        data-audio-action="toggle-drawer"
        aria-expanded="false"
        aria-label="Open soundtrack selector"
      >
        <span class="audio-eq" aria-hidden="true">
          <span></span><span></span><span></span><span></span>
        </span>
        <span class="audio-readout-text" data-audio-readout></span>
        <span class="audio-chevron" aria-hidden="true">▼</span>
      </button>

      <button
        type="button"
        class="audio-pill-btn audio-next-btn"
        data-audio-action="next-track"
        aria-label="Next theme track"
        title="Next theme track"
      >
        ⏭
      </button>
    </div>

    <div id="ttfs-yt-mount" class="audio-monitor-shell"></div>

    <div class="audio-drawer" hidden>
      <div class="audio-drawer-head">
        <span class="audio-drawer-kicker">BROADCAST AUDIO // MO &amp; RA3</span>
        <div class="audio-drawer-head-right">
          <span class="audio-status-badge" data-audio-status>${state.status}</span>
          <button
            type="button"
            class="audio-icon-btn"
            data-audio-action="toggle-drawer"
            aria-label="Close soundtrack deck"
          >
            ×
          </button>
        </div>
      </div>

      <div class="audio-filter-row" role="group" aria-label="Filter Soundtrack Series">
        ${filterRowHtml()}
      </div>

      <div class="audio-track-list" role="group" aria-label="Theme Tracks">
        ${trackRowsHtml()}
      </div>

      <div class="audio-volume-row">
        <button
          type="button"
          class="audio-mute-btn"
          data-audio-action="toggle-mute"
          aria-pressed="${state.muted}"
        >
          ${state.muted ? 'MUTED' : 'VOL'}
        </button>
        <input
          type="range"
          min="0"
          max="100"
          value="${state.volume}"
          class="audio-volume-slider"
          data-audio-action="volume"
          aria-label="Soundtrack Volume"
        />
        <span class="audio-volume-pct tabular" data-audio-vol>${state.muted ? 0 : state.volume}%</span>
      </div>

      <div class="audio-local-row">
        <button type="button" class="audio-local-btn" data-audio-action="load-local">
          LOAD LOCAL AUDIO FILE
        </button>
        <span class="audio-local-hint">Stream or override active channel locally</span>
      </div>
    </div>
  `;

  document.body.appendChild(deck);

  const drawerEl = deck.querySelector('.audio-drawer');
  const filterRowEl = deck.querySelector('.audio-filter-row');
  const trackListEl = deck.querySelector('.audio-track-list');
  const statusEl = deck.querySelector('[data-audio-status]');
  const readoutEl = deck.querySelector('[data-audio-readout]');
  const playBtn = deck.querySelector('.audio-play-btn');
  const playGlyphEl = deck.querySelector('[data-audio-play-glyph]');
  const readoutBtn = deck.querySelector('.audio-readout-btn');
  const muteBtn = deck.querySelector('.audio-mute-btn');
  const sliderEl = deck.querySelector('.audio-volume-slider');
  const volPctEl = deck.querySelector('[data-audio-vol]');
  const localInputEl = deck.querySelector('#ttfs-local-file-input');
  const localAudioEl = deck.querySelector('#ttfs-local-audio');
  const ytMountEl = deck.querySelector('#ttfs-yt-mount');

  let ytIframe = null;
  let ytLoaded = false;
  let ytVideoId = null;
  let handshakeTimer = null;
  let destroyed = false;

  const updateUi = () => {
    const active = getTrackById(state.trackId);
    deck.classList.toggle('is-playing', state.playing);
    deck.classList.toggle('is-drawer-open', state.drawerOpen);
    deck.classList.toggle('has-stream', state.hasStream);
    if (ytMountEl) ytMountEl.classList.toggle('has-stream', state.hasStream);

    if (drawerEl) drawerEl.hidden = !state.drawerOpen;
    if (readoutBtn) readoutBtn.setAttribute('aria-expanded', String(state.drawerOpen));
    if (playBtn) playBtn.setAttribute('aria-pressed', String(state.playing));
    if (playGlyphEl) playGlyphEl.textContent = state.playing ? '❚❚' : '▶';
    if (readoutEl) readoutEl.textContent = `${active.channel} · ${active.shortTitle}`;
    if (statusEl) statusEl.textContent = state.status;
    if (muteBtn) {
      muteBtn.textContent = state.muted ? 'MUTED' : 'VOL';
      muteBtn.setAttribute('aria-pressed', String(state.muted));
    }
    if (sliderEl) sliderEl.value = String(state.volume);
    if (volPctEl) volPctEl.textContent = `${state.muted ? 0 : state.volume}%`;
    if (filterRowEl) filterRowEl.innerHTML = filterRowHtml();
    if (trackListEl) trackListEl.innerHTML = trackRowsHtml();
  };

  const postYtRaw = (payload) => {
    if (!ytIframe || !ytIframe.contentWindow) return;
    try {
      ytIframe.contentWindow.postMessage(JSON.stringify(payload), '*');
    } catch {
      // Ignore cross-origin posting before frame navigation completes
    }
  };

  const postYtCommand = (func, args = []) => {
    postYtRaw({ event: 'command', func, args });
  };

  const applyVolumeToEngines = () => {
    const vol = state.muted ? 0 : state.volume;
    localAudioEl.volume = vol / 100;
    localAudioEl.muted = state.muted;
    if (ytIframe && ytLoaded) {
      postYtCommand('setVolume', [vol]);
      postYtCommand(state.muted ? 'mute' : 'unMute');
    }
  };

  const clearYoutubeIframe = () => {
    if (handshakeTimer) {
      window.clearTimeout(handshakeTimer);
      handshakeTimer = null;
    }
    ytIframe = null;
    ytLoaded = false;
    ytVideoId = null;
    state.hasStream = false;
    if (ytMountEl) {
      ytMountEl.innerHTML = '';
      ytMountEl.classList.remove('has-stream');
    }
  };

  const mountYoutubeEmbedSync = (track) => {
    if (handshakeTimer) {
      window.clearTimeout(handshakeTimer);
      handshakeTimer = null;
    }

    const frame = document.createElement('iframe');
    frame.className = 'audio-yt-iframe';
    frame.title = `${track.title} — ${track.artist}`;
    frame.setAttribute(
      'allow',
      'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
    );
    frame.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.setAttribute('allowfullscreen', '');
    frame.src =
      `https://www.youtube.com/embed/${track.youtubeId}` +
      `?autoplay=1&enablejsapi=1&playsinline=1&rel=0&modestbranding=1` +
      `&origin=${encodeURIComponent(window.location.origin)}`;

    frame.addEventListener('load', () => {
      if (destroyed || ytIframe !== frame) return;
      ytLoaded = true;
      postYtRaw({ event: 'listening', id: 1, channel: 'widget' });
      applyVolumeToEngines();
      window.setTimeout(() => {
        if (destroyed || ytIframe !== frame) return;
        postYtRaw({ event: 'listening', id: 1, channel: 'widget' });
        applyVolumeToEngines();
      }, 450);
    });

    ytMountEl.innerHTML = '';
    ytMountEl.appendChild(frame);
    ytIframe = frame;
    ytLoaded = false;
    ytVideoId = track.youtubeId;
    state.hasStream = true;
    state.playing = true;
    state.status = 'LIVE STREAM';

    // Keep fallback safety check if frame fails to load
    handshakeTimer = window.setTimeout(() => {
      if (!destroyed && ytIframe === frame && state.playing) {
        applyVolumeToEngines();
      }
    }, 1200);
  };

  const stopLocalAudio = () => {
    localAudioEl.pause();
    localAudioEl.removeAttribute('src');
    localAudioEl.load();
  };

  const pauseAll = () => {
    state.playing = false;
    state.status = 'STANDBY';
    localAudioEl.pause();
    if (ytIframe && ytLoaded) {
      postYtCommand('pauseVideo');
    } else if (ytIframe) {
      clearYoutubeIframe();
    }
    updateUi();
  };

  const playActiveTrackSync = (forceReload = false) => {
    const track = getTrackById(state.trackId);
    const localInfo = state.localUrls[track.id];
    const resolvedLocalSrc = localInfo?.url || track.localSrc;

    if (resolvedLocalSrc) {
      clearYoutubeIframe();
      if (localAudioEl.src !== resolvedLocalSrc) {
        localAudioEl.src = resolvedLocalSrc;
      }
      applyVolumeToEngines();
      const playPromise = localAudioEl.play();
      state.playing = true;
      state.status = 'LOCAL AUDIO';
      updateUi();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          state.playing = false;
          state.status = 'STREAM BLOCKED';
          updateUi();
        });
      }
      return;
    }

    stopLocalAudio();
    if (!forceReload && ytIframe && ytLoaded && ytVideoId === track.youtubeId) {
      state.hasStream = true;
      state.playing = true;
      state.status = 'LIVE STREAM';
      postYtCommand('playVideo');
      applyVolumeToEngines();
      updateUi();
      return;
    }

    // Create/navigate embed synchronously on user gesture so autoplay with sound works reliably
    mountYoutubeEmbedSync(track);
    updateUi();
  };

  const selectTrack = (trackId, autoPlay = true) => {
    const next = getTrackById(trackId);
    const sameTrack = state.trackId === next.id;
    state.trackId = next.id;
    saveAudioState(state);
    if (autoPlay) {
      playActiveTrackSync(!sameTrack);
    } else {
      updateUi();
    }
  };

  const cycleNextTrack = (forcePlay = true) => {
    const list = getFilteredTracks();
    const pool = list.length ? list : SOUNDTRACK_TRACKS;
    const idx = pool.findIndex((t) => t.id === state.trackId);
    const next = pool[(idx + 1) % pool.length];
    selectTrack(next.id, forcePlay);
  };

  const onYtMessage = (event) => {
    if (destroyed || !ytIframe || typeof event.data !== 'string') return;
    if (!String(event.origin || '').includes('youtube.com')) return;
    let payload;
    try {
      payload = JSON.parse(event.data);
    } catch {
      return;
    }
    if (!payload) return;

    if (payload.event === 'onError') {
      state.playing = false;
      state.status = 'STREAM BLOCKED';
      updateUi();
      return;
    }

    const playerState =
      payload.event === 'infoDelivery' && typeof payload.info?.playerState === 'number'
        ? payload.info.playerState
        : payload.event === 'onStateChange' && typeof payload.info === 'number'
          ? payload.info
          : null;

    if (playerState === 1) {
      state.playing = true;
      state.status = 'LIVE STREAM';
      updateUi();
    } else if (playerState === 3) {
      state.playing = true;
      state.status = 'BUFFERING';
      updateUi();
    } else if (playerState === 2) {
      state.playing = false;
      state.status = 'STANDBY';
      updateUi();
    } else if (playerState === 0) {
      cycleNextTrack(true);
    }
  };

  window.addEventListener('message', onYtMessage);

  localAudioEl.addEventListener('ended', () => {
    cycleNextTrack(true);
  });

  localInputEl.addEventListener('change', () => {
    const file = localInputEl.files?.[0];
    if (!file) return;
    const active = getTrackById(state.trackId);
    const prev = state.localUrls[active.id];
    if (prev?.url) {
      URL.revokeObjectURL(prev.url);
    }
    const url = URL.createObjectURL(file);
    state.localUrls[active.id] = { url, fileName: file.name };
    localInputEl.value = '';
    playActiveTrackSync(true);
  });

  deck.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-audio-action]');
    if (!btn) return;
    const action = btn.dataset.audioAction;

    if (action === 'toggle-play') {
      if (state.playing) {
        pauseAll();
      } else {
        playActiveTrackSync(false);
      }
    } else if (action === 'toggle-drawer') {
      state.drawerOpen = !state.drawerOpen;
      updateUi();
    } else if (action === 'filter-series') {
      const series = btn.dataset.series;
      if (SOUNDTRACK_SERIES.some((s) => s.id === series)) {
        state.filter = series;
        updateUi();
      }
    } else if (action === 'select-track') {
      selectTrack(btn.dataset.track, true);
    } else if (action === 'next-track') {
      cycleNextTrack(true);
    } else if (action === 'toggle-mute') {
      state.muted = !state.muted;
      saveAudioState(state);
      applyVolumeToEngines();
      updateUi();
    } else if (action === 'load-local') {
      localInputEl.click();
    }
  });

  deck.addEventListener('input', (e) => {
    const slider = e.target.closest('[data-audio-action="volume"]');
    if (!slider) return;
    state.volume = Math.max(0, Math.min(100, Number(slider.value) || 0));
    if (state.volume > 0 && state.muted) {
      state.muted = false;
    }
    saveAudioState(state);
    applyVolumeToEngines();
    updateUi();
  });

  const onExternalPause = () => {
    if (state.playing) pauseAll();
  };
  window.addEventListener('ttfs-audio-pause', onExternalPause);

  updateUi();

  return {
    pause: pauseAll,
    play: () => playActiveTrackSync(false),
    selectTrack,
    destroy: () => {
      destroyed = true;
      window.removeEventListener('message', onYtMessage);
      window.removeEventListener('ttfs-audio-pause', onExternalPause);
      pauseAll();
      clearYoutubeIframe();
      Object.values(state.localUrls).forEach((entry) => {
        if (entry?.url) URL.revokeObjectURL(entry.url);
      });
      if (deck.parentNode) {
        deck.parentNode.removeChild(deck);
      }
    },
  };
}
