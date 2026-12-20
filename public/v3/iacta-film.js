/**
 * Iacta — single film strip with video frame thumbnails + player.
 */
(function () {
  const SESSION = {
    label: 'Iacta — Session 001',
    url: 'https://pub-b5d02547e7f94e618d7618c248575706.r2.dev/t.MP4',
  };

  const FRAME_W = 148;
  const FRAME_H = 108;
  const FRAME_COUNT = 7;
  const SPROCKET_COUNT = 30;
  const THUMB_W = FRAME_W * 2;
  const THUMB_H = FRAME_H * 2;

  /** Seconds sampled into frame-00 … frame-06 */
  const FRAME_TIMES_SEC = [1, 10, 20, 40, 47, 49, 50];

  const FRAME_PATHS = FRAME_TIMES_SEC.map(
    (_, i) => `assets/iacta-session-001/frame-${String(i).padStart(2, '0')}.jpg`
  );

  const STRIP_CONFIG = { angle: -2.4, speed: 0.38, dir: 'right' };

  const stage = document.getElementById('iacta-stage');
  const shutter = document.getElementById('iacta-shutter');
  const playerRoot = document.getElementById('iacta-player');
  const playerBackdrop = playerRoot?.querySelector('.iacta-player-backdrop');
  const playerClose = playerRoot?.querySelector('.iacta-player-close');
  const playerTitle = document.getElementById('iacta-player-title');
  const playerVideo = document.getElementById('iacta-player-video');

  const strips = [];
  let frameThumbs = [];

  function buildSprocketRow() {
    const row = document.createElement('div');
    row.className = 'iacta-sprockets sprocket-row';
    row.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < SPROCKET_COUNT; i++) {
      const hole = document.createElement('span');
      hole.className = 'iacta-sprocket-hole sp';
      row.appendChild(hole);
    }
    return row;
  }

  function buildFilmBody() {
    const body = document.createElement('div');
    body.className = 'iacta-film-body';

    body.appendChild(buildSprocketRow());

    const frames = document.createElement('div');
    frames.className = 'iacta-frames';
    for (let i = 0; i < FRAME_COUNT; i++) {
      const frame = document.createElement('div');
      frame.className = 'iacta-frame';
      const thumbSrc = frameThumbs[i % frameThumbs.length];
      if (thumbSrc) {
        frame.classList.add('has-thumb');
        const img = document.createElement('img');
        img.className = 'iacta-frame-thumb';
        img.src = thumbSrc;
        img.alt = '';
        img.decoding = 'async';
        img.loading = 'lazy';
        frame.appendChild(img);
      }
      const num = document.createElement('span');
      num.className = 'iacta-frame-num';
      num.textContent = String(i + 1).padStart(3, '0');
      frame.appendChild(num);
      frames.appendChild(frame);
    }
    body.appendChild(frames);

    body.appendChild(buildSprocketRow());
    return body;
  }

  function fillTrack(track) {
    track.innerHTML = '';
    const unit = buildFilmBody();
    track.appendChild(unit);
    const unitW = unit.offsetWidth || FRAME_W * FRAME_COUNT;
    const need = Math.max(window.innerWidth * 3, unitW * 2);
    let total = unitW;
    while (total < need) {
      track.appendChild(buildFilmBody());
      total += unitW;
    }
    return unitW;
  }

  function applyWrapTransform(strip) {
    strip.wrap.style.transform = `rotate(${strip.config.angle}deg)`;
  }

  function createStrip() {
    const config = STRIP_CONFIG;

    const wrap = document.createElement('div');
    wrap.className = 'iacta-strip-wrap strip-wrapper';
    wrap.setAttribute('role', 'button');
    wrap.setAttribute('tabindex', '0');
    wrap.setAttribute('aria-label', SESSION.label);

    const hoverLabel = document.createElement('div');
    hoverLabel.className = 'iacta-strip-hover-label';
    hoverLabel.textContent = SESSION.label;

    const viewport = document.createElement('div');
    viewport.className = 'iacta-strip-viewport';

    const track = document.createElement('div');
    track.className = 'iacta-film-track';
    viewport.appendChild(track);
    wrap.appendChild(hoverLabel);
    wrap.appendChild(viewport);
    stage.appendChild(wrap);

    const strip = {
      wrap,
      track,
      config,
      x: 0,
      stripWidth: 0,
    };

    strip.stripWidth = fillTrack(track);
    if (config.dir === 'left') strip.x = -strip.stripWidth;

    applyWrapTransform(strip);
    strips.push(strip);

    wrap.addEventListener('click', openPlayer);
    wrap.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openPlayer();
      }
    });
  }

  function flashShutter() {
    if (!shutter) return Promise.resolve();
    shutter.classList.add('is-active');
    return new Promise((resolve) => {
      window.setTimeout(() => {
        shutter.classList.remove('is-active');
        resolve();
      }, 80);
    });
  }

  function openPlayer() {
    flashShutter().then(() => {
      if (!playerRoot || !playerTitle || !playerVideo) return;
      playerTitle.textContent = SESSION.label;
      playerVideo.src = SESSION.url;
      playerVideo.currentTime = 0;
      playerRoot.hidden = false;
      playerRoot.setAttribute('aria-hidden', 'false');
      document.body.classList.add('iacta-player-open');
      playerVideo.play().catch(() => {});
    });
  }

  function closePlayer() {
    if (!playerRoot || !playerVideo) return;
    playerVideo.pause();
    playerVideo.removeAttribute('src');
    playerVideo.load();
    playerRoot.hidden = true;
    playerRoot.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('iacta-player-open');
  }

  if (playerClose) playerClose.addEventListener('click', closePlayer);
  if (playerBackdrop) playerBackdrop.addEventListener('click', closePlayer);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('iacta-player-open')) {
      closePlayer();
    }
  });

  function tickStrip(strip) {
    const { config, track } = strip;
    if (config.dir === 'right') {
      strip.x -= config.speed;
      if (strip.x <= -strip.stripWidth) strip.x = 0;
    } else {
      strip.x += config.speed;
      if (strip.x >= 0) strip.x -= strip.stripWidth;
    }
    track.style.transform = `translate3d(${strip.x}px, 0, 0)`;
  }

  function animate() {
    for (let i = 0; i < strips.length; i++) tickStrip(strips[i]);
    requestAnimationFrame(animate);
  }

  function rebuildTracks() {
    for (let i = 0; i < strips.length; i++) {
      const s = strips[i];
      const prevRatio = s.stripWidth ? s.x / s.stripWidth : 0;
      s.stripWidth = fillTrack(s.track);
      if (s.config.dir === 'left') {
        s.x = -s.stripWidth * (1 - (Math.abs(prevRatio) % 1));
      } else {
        s.x = 0;
      }
    }
  }

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(rebuildTracks, 120);
  });

  function seekVideo(video, time) {
    return new Promise((resolve) => {
      if (!Number.isFinite(video.duration) || video.duration <= 0) {
        resolve();
        return;
      }
      const target = Math.max(0, Math.min(time, video.duration - 0.04));
      if (Math.abs(video.currentTime - target) < 0.02) {
        resolve();
        return;
      }
      const onSeeked = () => {
        video.removeEventListener('seeked', onSeeked);
        resolve();
      };
      video.addEventListener('seeked', onSeeked);
      video.currentTime = target;
    });
  }

  async function extractFrameThumbnails(video) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return [];

    canvas.width = THUMB_W;
    canvas.height = THUMB_H;

    const duration = video.duration;
    if (!Number.isFinite(duration) || duration <= 0) return [];

    const urls = [];
    const margin = duration * 0.04;
    const span = Math.max(0, duration - margin * 2);
    const times =
      Array.isArray(FRAME_TIMES_SEC) && FRAME_TIMES_SEC.length === FRAME_COUNT
        ? FRAME_TIMES_SEC
        : Array.from({ length: FRAME_COUNT }, (_, i) =>
            margin + (span * i) / Math.max(1, FRAME_COUNT - 1)
          );

    for (let i = 0; i < FRAME_COUNT; i++) {
      await seekVideo(video, times[i]);
      ctx.drawImage(video, 0, 0, THUMB_W, THUMB_H);
      try {
        urls.push(canvas.toDataURL('image/jpeg', 0.84));
      } catch (e) {
        /* canvas tainted — CORS blocked */
        break;
      }
    }
    return urls;
  }

  function loadProbeVideo() {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.preload = 'auto';
      video.crossOrigin = 'anonymous';
      video.setAttribute('playsinline', '');
      video.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
      document.body.appendChild(video);

      const cleanup = () => {
        video.removeAttribute('src');
        video.load();
        video.remove();
      };

      video.addEventListener(
        'loadeddata',
        () => resolve(video),
        { once: true }
      );
      video.addEventListener(
        'error',
        () => {
          cleanup();
          reject(new Error('video load failed'));
        },
        { once: true }
      );

      video.src = SESSION.url;
      video.load();
    });
  }

  async function boot() {
    if (!stage) return;

    frameThumbs = [...FRAME_PATHS];

    try {
      const probe = await loadProbeVideo();
      const extracted = await extractFrameThumbnails(probe);
      if (extracted.length >= FRAME_COUNT) frameThumbs = extracted;
      probe.remove();
    } catch (e) {
      /* static JPEGs from assets/ */
    }

    createStrip();
    requestAnimationFrame(animate);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
