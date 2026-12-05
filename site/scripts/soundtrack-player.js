// site/scripts/soundtrack-player.js

const GESTURE_EVENTS = ['pointerdown', 'keydown', 'click', 'touchstart'];

let playerCount = 0;

function formatTime(seconds) {
  const total = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const minutes = String(Math.floor(total / 60)).padStart(2, '0');
  return `${minutes}:${String(total % 60).padStart(2, '0')}`;
}

export function mountSoundtrackPlayer(containerEl, tracks) {
  const playlist = tracks.map((track) => (
    typeof track === 'string' ? { src: track } : track
  ));
  const id = `soundtrack-${++playerCount}`;
  const listeners = new AbortController();
  const dock = document.createElement('div');
  const audio = document.createElement('audio');

  let index = -1;
  let playbackRequested = false;
  let playbackAttempt = 0;
  let gestureListenersAttached = false;
  let gestureRetryPending = false;
  let disposed = false;

  audio.preload = 'auto';
  audio.autoplay = true;
  audio.defaultMuted = false;
  audio.muted = false;
  audio.volume = 1;

  dock.className = 'soundtrack-dock';
  dock.innerHTML = `
    <button type="button" class="soundtrack-fab" data-part="toggle" aria-expanded="false" aria-controls="${id}-panel" aria-label="Toggle soundtrack player">
      <span class="soundtrack-eq" aria-hidden="true"><span></span><span></span><span></span></span>
      <span class="soundtrack-fab-badge" data-part="badge">01</span>
    </button>
    <div class="soundtrack-panel" id="${id}-panel" hidden>
      <div class="soundtrack-panel-head">
        <span data-part="now">Soundtrack</span>
        <button type="button" data-part="close" aria-label="Minimize soundtrack player">×</button>
      </div>
      <div class="soundtrack-controls">
        <button type="button" data-part="previous" aria-label="Previous track">Prev</button>
        <button type="button" data-part="play">Play</button>
        <button type="button" data-part="next" aria-label="Next track">Next</button>
        <button type="button" data-part="tracks" aria-expanded="false" aria-controls="${id}-tracks">Tracks</button>
        <button type="button" data-part="lyrics" aria-expanded="false" aria-controls="${id}-lyrics">Lyrics</button>
      </div>
      <div class="soundtrack-timeline">
        <input type="range" data-part="seek" aria-label="Seek soundtrack" min="0" max="0" value="0" step="any" disabled>
        <span data-part="time">00:00 / 00:00</span>
      </div>
      <div class="soundtrack-drawer" id="${id}-tracks" hidden>
        <ol class="soundtrack-track-list"></ol>
      </div>
      <div class="soundtrack-lyrics" id="${id}-lyrics" hidden></div>
      <div class="soundtrack-status" data-part="status" role="status"></div>
    </div>
  `;

  const part = (name) => dock.querySelector(`[data-part="${name}"]`);
  const panel = dock.querySelector('.soundtrack-panel');
  const drawer = dock.querySelector('.soundtrack-drawer');
  const trackList = dock.querySelector('.soundtrack-track-list');
  const lyricsPanel = dock.querySelector('.soundtrack-lyrics');
  const toggle = part('toggle');
  const play = part('play');
  const tracksButton = part('tracks');
  const lyricsButton = part('lyrics');
  const seek = part('seek');
  const time = part('time');
  const status = part('status');

  function on(target, event, handler) {
    target.addEventListener(event, handler, { signal: listeners.signal });
  }

  function trackTitle(track, trackIndex) {
    const number = String(trackIndex + 1).padStart(2, '0');
    return `${number} · ${track.title || `Track ${number}`}`;
  }

  const trackButtons = playlist.map((track, trackIndex) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.trackIndex = String(trackIndex);
    button.textContent = trackTitle(track, trackIndex);
    item.append(button);
    trackList.append(item);
    return button;
  });

  function syncPlayback() {
    toggle.classList.toggle('is-playing', playbackRequested || !audio.paused);
    play.textContent = audio.paused ? 'Play' : 'Pause';
  }

  function syncTimeline() {
    const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
    const current = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;

    seek.disabled = duration <= 0;
    seek.max = String(duration);
    seek.value = String(Math.min(current, duration));
    seek.setAttribute('aria-valuetext', `${formatTime(current)} / ${formatTime(duration)}`);
    time.textContent = `${formatTime(current)} / ${formatTime(duration)}`;
  }

  function setSection(section) {
    drawer.hidden = section !== 'tracks';
    lyricsPanel.hidden = section !== 'lyrics';
    tracksButton.setAttribute('aria-expanded', String(!drawer.hidden));
    lyricsButton.setAttribute('aria-expanded', String(!lyricsPanel.hidden));
  }

  function setPanel(open, restoreFocus = false) {
    panel.hidden = !open;
    dock.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));

    if (!open) {
      setSection(null);
      if (restoreFocus) toggle.focus();
    }
  }

  function clearGestureRetry() {
    if (!gestureListenersAttached) return;

    for (const event of GESTURE_EVENTS) {
      window.removeEventListener(event, retryOnGesture, true);
    }
    gestureListenersAttached = false;
  }

  function retryOnGesture(event) {
    if (disposed || !playbackRequested || gestureRetryPending) return;

    const onPlaybackButton = event.composedPath().includes(play);
    const activatesButton = event.type !== 'keydown' || event.key === 'Enter' || event.key === ' ';
    if (onPlaybackButton && activatesButton) return;

    gestureRetryPending = true;
    void startPlayback().finally(() => {
      gestureRetryPending = false;
    });
  }

  function registerGestureRetry() {
    if (gestureListenersAttached) return;

    for (const event of GESTURE_EVENTS) {
      window.addEventListener(event, retryOnGesture, {
        capture: true,
        signal: listeners.signal,
      });
    }
    gestureListenersAttached = true;
  }

  function stopPlayback() {
    playbackAttempt += 1;
    playbackRequested = false;
    clearGestureRetry();
    audio.autoplay = false;
    audio.pause();
    syncPlayback();
  }

  function showPlaybackError() {
    stopPlayback();
    status.textContent = 'This track could not be played.';
  }

  async function startPlayback() {
    if (disposed || index < 0) {
      syncPlayback();
      return;
    }

    const attempt = ++playbackAttempt;
    playbackRequested = true;
    audio.autoplay = true;
    audio.muted = false;
    if (audio.volume < 0.05) audio.volume = 1;
    status.textContent = '';
    syncPlayback();

    try {
      await audio.play();
    } catch {
      if (disposed || attempt !== playbackAttempt) return;

      if (audio.error) {
        showPlaybackError();
      } else {
        registerGestureRetry();
        syncPlayback();
      }
      return;
    }

    if (disposed || attempt !== playbackAttempt) return;

    clearGestureRetry();
    syncPlayback();
  }

  function selectTrack(trackIndex) {
    if (!playlist.length) return;

    const selectedIndex = ((trackIndex % playlist.length) + playlist.length) % playlist.length;
    const track = playlist[selectedIndex];
    const number = String(selectedIndex + 1).padStart(2, '0');
    const lyrics = Array.isArray(track.lyrics) ? track.lyrics.join('\n') : track.lyrics;

    index = selectedIndex;
    playbackAttempt += 1;
    part('badge').textContent = number;
    part('now').textContent = trackTitle(track, selectedIndex);
    lyricsPanel.textContent = lyrics || 'Lyrics are unavailable for this track.';
    status.textContent = '';

    trackButtons.forEach((button, buttonIndex) => {
      if (buttonIndex === selectedIndex) {
        button.setAttribute('aria-current', 'true');
      } else {
        button.removeAttribute('aria-current');
      }
    });

    const source = track.src || track.url || track.audio;
    if (source) {
      audio.src = source;
    } else {
      audio.removeAttribute('src');
      audio.load();
      showPlaybackError();
    }

    syncTimeline();
    syncPlayback();
  }

  function changeTrack(trackIndex) {
    const resumePlayback = playbackRequested || !audio.paused;
    selectTrack(trackIndex);
    if (resumePlayback && playbackRequested) void startPlayback();
  }

  on(toggle, 'click', () => setPanel(panel.hidden));
  on(part('close'), 'click', () => setPanel(false, true));
  on(part('previous'), 'click', () => changeTrack(index - 1));
  on(part('next'), 'click', () => changeTrack(index + 1));

  on(play, 'click', () => {
    if (audio.paused) {
      void startPlayback();
    } else {
      stopPlayback();
    }
  });

  on(tracksButton, 'click', () => setSection(drawer.hidden ? 'tracks' : null));
  on(lyricsButton, 'click', () => setSection(lyricsPanel.hidden ? 'lyrics' : null));

  on(drawer, 'click', (event) => {
    const button = event.target.closest('button[data-track-index]');
    if (!button || !drawer.contains(button)) return;

    selectTrack(Number(button.dataset.trackIndex));
    if (playlist[index]?.src || playlist[index]?.url || playlist[index]?.audio) {
      void startPlayback();
    }
  });

  on(document, 'click', (event) => {
    if (!panel.hidden && !event.composedPath().includes(dock)) {
      setPanel(false, panel.contains(document.activeElement));
    }
  });

  on(document, 'keydown', (event) => {
    if (event.key !== 'Escape' || event.defaultPrevented || panel.hidden) return;

    event.preventDefault();
    if (!drawer.hidden) {
      setSection(null);
      tracksButton.focus();
    } else if (!lyricsPanel.hidden) {
      setSection(null);
      lyricsButton.focus();
    } else {
      setPanel(false, true);
    }
  });

  on(seek, 'input', () => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      audio.currentTime = Number(seek.value);
      syncTimeline();
    }
  });

  on(audio, 'volumechange', () => {
    if (audio.muted) audio.muted = false;
    if (audio.volume < 0.05) audio.volume = 1;
  });

  on(audio, 'play', syncPlayback);
  on(audio, 'playing', () => {
    clearGestureRetry();
    syncPlayback();
  });
  on(audio, 'pause', syncPlayback);
  on(audio, 'ended', () => {
    syncPlayback();
    selectTrack(index + 1);
    if (playbackRequested) void startPlayback();
  });

  on(audio, 'loadedmetadata', syncTimeline);
  on(audio, 'durationchange', syncTimeline);
  on(audio, 'timeupdate', syncTimeline);
  on(audio, 'emptied', syncTimeline);
  on(audio, 'error', () => {
    if (audio.error) showPlaybackError();
  });

  if (!playlist.length) {
    for (const name of ['previous', 'play', 'next', 'tracks', 'lyrics']) {
      part(name).disabled = true;
    }
    status.textContent = 'No soundtrack tracks are available.';
  }

  containerEl.append(dock);
  selectTrack(0);
  void startPlayback();

  return function cleanup() {
    if (disposed) return;

    disposed = true;
    listeners.abort();
    stopPlayback();
    audio.removeAttribute('src');
    audio.load();
    dock.remove();
  };
}
