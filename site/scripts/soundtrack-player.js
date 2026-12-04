let nextDockId = 0;

function formatTime(seconds) {
  const total = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const minutes = String(Math.floor(total / 60)).padStart(2, '0');
  return `${minutes}:${String(total % 60).padStart(2, '0')}`;
}

export function mountSoundtrackPlayer(containerEl, tracks) {
  const audio = new Audio();
  audio.preload = 'metadata';
  audio.autoplay = false;
  audio.defaultMuted = true;
  audio.muted = true;

  const id = `ttfs-soundtrack-${++nextDockId}`;
  const dock = document.createElement('section');
  dock.className = 'soundtrack-dock';
  dock.setAttribute('aria-label', 'Broadcast soundtrack');
  dock.innerHTML = `
    <div class="soundtrack-bar">
      <p class="soundtrack-now" data-part="now">Soundtrack</p>
      <div class="soundtrack-controls">
        <button type="button" data-part="previous" aria-label="Previous track">Prev</button>
        <button type="button" data-part="play" aria-label="Play soundtrack">Play</button>
        <button type="button" data-part="next" aria-label="Next track">Next</button>
        <button type="button" data-part="tracks" aria-label="Track selector"
          aria-expanded="false" aria-controls="${id}-tracks">Tracks</button>
        <button type="button" data-part="mute" aria-label="Unmute soundtrack">Unmute</button>
        <button type="button" data-part="lyrics" aria-label="Track lyrics"
          aria-expanded="false" aria-controls="${id}-lyrics">Lyrics</button>
      </div>
      <div class="soundtrack-timeline">
        <input type="range" min="0" max="0" step="0.1" value="0"
          data-part="seek" aria-label="Seek soundtrack" disabled>
        <span data-part="time" aria-hidden="true">00:00 / 00:00</span>
      </div>
    </div>
    <div class="soundtrack-drawer" id="${id}-tracks" hidden>
      <ol class="soundtrack-track-list"></ol>
    </div>
    <div class="soundtrack-lyrics" id="${id}-lyrics" hidden>
      <p class="soundtrack-lyrics-title" data-part="title"></p>
      <p class="soundtrack-lyrics-meta" data-part="meta"></p>
      <div class="soundtrack-lyrics-text" data-part="text"></div>
    </div>
    <p class="soundtrack-status" data-part="status" role="status"></p>`;

  const part = (name) => dock.querySelector(`[data-part="${name}"]`);
  const play = part('play');
  const mute = part('mute');
  const seek = part('seek');
  const status = part('status');
  const listeners = new AbortController();
  const on = (target, event, handler) => {
    target.addEventListener(event, handler, { signal: listeners.signal });
  };

  let index = 0;
  let playbackRequested = false;
  let playable = false;
  let requestId = 0;
  let userMuted = false;

  function syncPlay() {
    const action = playbackRequested ? 'Pause' : 'Play';
    play.textContent = action;
    play.setAttribute('aria-label', `${action} soundtrack`);
  }

  function syncMute() {
    const action = audio.muted ? 'Unmute' : 'Mute';
    mute.textContent = action;
    mute.setAttribute('aria-label', `${action} soundtrack`);
    mute.title = audio.muted ? 'Soundtrack is muted' : 'Soundtrack is audible';
  }

  function syncTime() {
    const duration = playable && Number.isFinite(audio.duration) ? audio.duration : 0;
    const elapsed = duration > 0 ? Math.min(audio.currentTime, duration) : 0;
    const timecode = `${formatTime(elapsed)} / ${formatTime(duration)}`;
    seek.disabled = duration <= 0;
    seek.max = String(duration);
    seek.value = String(elapsed);
    seek.setAttribute('aria-valuetext', timecode);
    part('time').textContent = timecode;
  }

  function stopPlayback() {
    requestId += 1;
    playbackRequested = false;
    audio.pause();
    syncPlay();
  }

  function showUnavailable() {
    stopPlayback();
    playable = false;
    status.textContent = 'This track is unavailable.';
    syncTime();
  }

  async function startPlayback() {
    if (!playable) return;
    const currentRequest = ++requestId;
    playbackRequested = true;
    if (!userMuted && audio.muted) {
      audio.muted = false;
      syncMute();
    }
    status.textContent = '';
    syncPlay();

    try {
      await audio.play();
    } catch {
      if (currentRequest !== requestId) return;
      if (audio.error) {
        showUnavailable();
      } else {
        stopPlayback();
        status.textContent = 'Playback could not start.';
      }
    }
  }

  const list = dock.querySelector('.soundtrack-track-list');
  const trackButtons = tracks.map((track, position) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    const number = String(position + 1).padStart(2, '0');
    button.type = 'button';
    button.textContent = `Track ${number} · ${track.title}`;
    on(button, 'click', () => selectTrack(position));
    item.append(button);
    list.append(item);
    return button;
  });

  function selectTrack(position) {
    const resume = playbackRequested;
    stopPlayback();
    index = (position + tracks.length) % tracks.length;
    const track = tracks[index];
    const number = String(index + 1).padStart(2, '0');
    part('now').textContent = `${number} · ${track.title}`;
    part('title').textContent = track.title;
    part('meta').textContent = [track.arc, track.vocalStyle].filter(Boolean).join(' · ');
    part('text').textContent = Array.isArray(track.lyrics)
      ? track.lyrics.join('\n')
      : (track.lyrics ?? '');

    trackButtons.forEach((button, buttonPosition) => {
      if (buttonPosition === index) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });

    status.textContent = '';
    const source = track.src || track.url;
    playable = typeof source === 'string' && source.trim().length > 0;
    play.disabled = !playable;

    if (playable) {
      audio.src = source;
      audio.load();
      syncTime();
      if (resume) void startPlayback();
    } else {
      audio.removeAttribute('src');
      audio.load();
      showUnavailable();
    }
  }

  const panels = [
    ['tracks', dock.querySelector('.soundtrack-drawer')],
    ['lyrics', dock.querySelector('.soundtrack-lyrics')],
  ];

  function wirePanel(name, panel) {
    const toggle = part(name);
    on(toggle, 'click', () => {
      const opening = panel.hidden;
      if (opening) {
        for (const [otherName, otherPanel] of panels) {
          if (otherPanel === panel) continue;
          otherPanel.hidden = true;
          part(otherName).setAttribute('aria-expanded', 'false');
        }
      }
      panel.hidden = !opening;
      toggle.setAttribute('aria-expanded', String(opening));
    });
    on(panel, 'keydown', (event) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      panel.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
      toggle.focus();
    });
  }

  for (const [name, panel] of panels) {
    wirePanel(name, panel);
  }
  on(play, 'click', () => {
    if (playbackRequested) stopPlayback();
    else void startPlayback();
  });
  on(part('previous'), 'click', () => selectTrack(index - 1));
  on(part('next'), 'click', () => selectTrack(index + 1));
  on(mute, 'click', () => {
    audio.muted = !audio.muted;
    userMuted = audio.muted;
    syncMute();
  });
  on(seek, 'input', () => {
    if (!seek.disabled) audio.currentTime = seek.valueAsNumber;
    syncTime();
  });
  on(audio, 'ended', () => {
    if (playbackRequested) selectTrack(index + 1);
  });
  on(audio, 'error', () => {
    if (!audio.error) return;
    play.disabled = true;
    showUnavailable();
  });
  for (const event of ['loadedmetadata', 'durationchange', 'timeupdate', 'emptied']) {
    on(audio, event, syncTime);
  }

  syncPlay();
  syncMute();
  if (tracks.length) {
    selectTrack(0);
    part('previous').disabled = tracks.length < 2;
    part('next').disabled = tracks.length < 2;
  } else {
    dock.querySelectorAll('button').forEach((button) => { button.disabled = true; });
    status.textContent = 'No soundtrack tracks available.';
    syncTime();
  }
  containerEl.append(dock);

  return () => {
    listeners.abort();
    requestId += 1;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    dock.remove();
  };
}
