/**
 * Header particle logo (p5 instance mode — не конфликтует с глобальным скетчем на index).
 * Разметка: <div class="header-particle-mount" data-particle-logo></div> внутри .header-brand.
 */
(function mountParticleLogoHeader() {
  if (window.MetanoiaMobile && window.MetanoiaMobile.isSimple()) return;

  const hosts = document.querySelectorAll('[data-particle-logo]');
  if (!hosts.length || typeof p5 === 'undefined') return;

  const navSyncCallbacks = [];

  const IMAGE_FILES = [
    'images-2-3ce790ba-6bdb-495b-9746-04b7c3e51860.png',
    'F-Runic_letter_dagaz-8980d702-fe9a-4a29-a45f-06f8c05da6eb.png',
    'st_small_507x507-pad_600x600_f8f8f8-01d5e9c0-f7a3-4d13-ac5c-2e90af29df53.png',
    'christian-fish-3-0bee3461-be75-4e94-82d9-32fb141540e2.png',
    'images-3-af723c38-123a-44ad-8960-9bafa42a4128.png',
    'Ying_yang_sign.jpg-ccb5fd13-d033-4083-9f85-8cad6dbd8b8b.png',
    'depositphotos_381815336-stock-illustration-scales-icon-scales-justice-vector-ee83d389-bb96-4d82-93e2-5db961daf4c3.png',
    'black-stars-illustration-white-background-flag-europe-european-vector-illustration_790651-265.jpg-4bce2057-0645-4516-bd53-7d2089f6b0b3.png',
    '923555pw600-73046f43-481d-4220-a2ed-a4dd8c4fba36.png',
  ];

  const IMG_BASE = 'logo-particle/';
  const NAV_ORBIT_FONT = '300 25px Helvetica Neue, Helvetica, Arial, sans-serif';
  const NAV_ORBIT_LETTER_SPACING = '0.04em';
  const NAV_ORBIT_RH = 96;
  const CANVAS_H = 72;
  const BLEED_PAD_X = 140;
  const BLEED_PAD_Y = 56;
  const SHAPE_RADIUS = (56 * 248) / 560;

  let LOGO_N = 800;
  let HOLD_FRAMES = 90;
  let TRANS_FRAMES = 36;
  let TARGET_FPS = 120;
  const FRAME_BASE_MS = 1000 / 60;
  let ATTR_MORPH = 0.034;
  let DAMP_MORPH = 0.88;
  let NAV_MORPH_SPEED = 0.16;
  let ATTR_NAV_TEXT = 0.058;
  let DAMP_HOVER = 0.84;
  let ATTR_NAV_ORBIT = 0.11;
  let DAMP_NAV_ORBIT = 0.74;
  let ATTR_NAV_CENTERED = 0.17;
  let DAMP_NAV_CENTERED = 0.7;
  let SCATTER_SPEED_BASE = 32;
  let SCATTER_SPEED_MULT = 2.75;
  let NAV_FOLLOW_MIN = 0.2;
  let NAV_FOLLOW_MAX = 0.78;
  let NAV_HIGHLIGHT_MORPH = 0.55;
  let LOGO_PARTICLE_SIZE = 1.25;

  function applyLogoModuleSettings() {
    const s = window.MetanoiaParticleSettings;
    if (!s) return;
    const lg = s.getSection('logo');
    const perf = s.getSection('performance');
    LOGO_N = lg.particleCount;
    HOLD_FRAMES = lg.holdFrames;
    TRANS_FRAMES = lg.transFrames;
    NAV_MORPH_SPEED = lg.navMorphSpeed;
    ATTR_MORPH = lg.attrMorph;
    DAMP_MORPH = lg.dampMorph;
    DAMP_HOVER = lg.dampHover;
    ATTR_NAV_TEXT = lg.attrNavText;
    ATTR_NAV_ORBIT = lg.attrNavOrbit;
    DAMP_NAV_ORBIT = lg.dampNavOrbit;
    ATTR_NAV_CENTERED = lg.attrNavCentered;
    DAMP_NAV_CENTERED = lg.dampNavCentered;
    SCATTER_SPEED_BASE = lg.scatterSpeedBase;
    SCATTER_SPEED_MULT = lg.scatterSpeedMult;
    NAV_FOLLOW_MIN = lg.navFollowMin;
    NAV_FOLLOW_MAX = lg.navFollowMax;
    NAV_HIGHLIGHT_MORPH = lg.navHighlightMorph;
    LOGO_PARTICLE_SIZE = lg.particleSize;
    TARGET_FPS = perf.targetFps;
  }

  applyLogoModuleSettings();
  document.addEventListener('metanoia:particlesettings', applyLogoModuleSettings);

  function hexToRgb(hex) {
    let h = (hex || '').trim();
    if (!h) return [222, 218, 212];
    if (h[0] === '#') h = h.slice(1);
    if (h.length === 3) {
      h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    }
    const m = /^([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(h);
    return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [222, 218, 212];
  }

  function themeRgb() {
    return hexToRgb(getComputedStyle(document.documentElement).getPropertyValue('--text').trim());
  }

  function prepareImageForSampling(img) {
    const maxW = 400;
    if (img.width > maxW) img.resize(maxW, 0);
  }

  function sampleForeground(p, img, opts) {
    opts = opts || {};
    const cropYMax = opts.cropYMax != null ? opts.cropYMax : 1;
    const radiusScale = opts.radiusScale != null ? opts.radiusScale : 1;
    const targetRadius = opts.targetRadius != null ? opts.targetRadius : SHAPE_RADIUS;
    img.loadPixels();
    const w = img.width;
    const h = Math.max(1, Math.floor(img.height * cropYMax));
    const step = w * h > 700000 ? 2 : 1;
    const px = img.pixels;
    function brightAt(x, y) {
      const i = 4 * (x + y * w);
      return (px[i] + px[i + 1] + px[i + 2]) / 3;
    }
    let sum = 0;
    let n = 0;
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        sum += brightAt(x, y);
        n++;
      }
    }
    const meanBright = n ? sum / n : 128;
    const fgDark = meanBright >= 128;
    const pts = [];
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const b = brightAt(x, y);
        if (fgDark ? b < 128 : b > 128) {
          pts.push(p.createVector(x - w / 2, y - h / 2));
        }
      }
    }
    if (pts.length === 0) {
      for (let k = 0; k < 120; k++) {
        pts.push(p.createVector(p.random(-16, 16), p.random(-16, 16)));
      }
    }
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const q of pts) {
      minX = Math.min(minX, q.x);
      maxX = Math.max(maxX, q.x);
      minY = Math.min(minY, q.y);
      maxY = Math.max(maxY, q.y);
    }
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    for (const q of pts) {
      q.x -= cx;
      q.y -= cy;
    }
    minX = Infinity;
    maxX = -Infinity;
    minY = Infinity;
    maxY = -Infinity;
    for (const q of pts) {
      minX = Math.min(minX, q.x);
      maxX = Math.max(maxX, q.x);
      minY = Math.min(minY, q.y);
      maxY = Math.max(maxY, q.y);
    }
    const bw = Math.max(1e-4, maxX - minX);
    const bh = Math.max(1e-4, maxY - minY);
    const halfSpan = Math.max(bw, bh) / 2;
    const s = (targetRadius / halfSpan) * radiusScale;
    for (const q of pts) {
      q.mult(s);
    }
    return pts;
  }

  function pickTargets(p, pool, count) {
    const out = [];
    if (pool.length >= count) {
      const idx = [];
      for (let i = 0; i < pool.length; i++) idx.push(i);
      for (let i = idx.length - 1; i > 0; i--) {
        const j = Math.floor(p.random(i + 1));
        const t = idx[i];
        idx[i] = idx[j];
        idx[j] = t;
      }
      for (let i = 0; i < count; i++) {
        out.push(pool[idx[i]].copy());
      }
    } else {
      for (let i = 0; i < count; i++) {
        out.push(pool[Math.floor(p.random(pool.length))].copy());
      }
    }
    return out;
  }

  function isOrbitNavMount(mountEl) {
    return !!(mountEl && mountEl.closest && mountEl.closest('#orbital-follow'));
  }

  function indexMorphProgress() {
    if (!document.body || !document.body.classList.contains('index-page')) return 0;
    const v = getComputedStyle(document.documentElement).getPropertyValue('--index-morph');
    return parseFloat(v) || 0;
  }

  /** 0 = orbit, 1 = header (Iacta-style). Matches orbital travel window. */
  function indexHeaderBlend() {
    const m = indexMorphProgress();
    if (m <= 0.03) return 0;
    if (m >= 0.97) return 1;
    return (m - 0.03) / 0.94;
  }

  function indexNavHoverAllowed() {
    const b = indexHeaderBlend();
    return b < 0.06 || b > 0.94;
  }

  function indexHeaderNavRest() {
    return document.querySelector('body.index-page header .header-brand-rest');
  }

  function measureIndexCenteredNavPx(orbitMountEl) {
    const rest = indexHeaderNavRest();
    const follow = orbitMountEl.closest('#orbital-follow');
    if (!rest || !follow) return null;
    const links = rest.querySelectorAll('nav a');
    if (!links.length) return null;
    const fr = follow.getBoundingClientRect();
    const fcx = fr.left + fr.width / 2;
    const fcy = fr.top + fr.height / 2;
    let L = Infinity;
    let T = Infinity;
    let R = -Infinity;
    let B = -Infinity;
    for (const a of links) {
      const r = a.getBoundingClientRect();
      L = Math.min(L, r.left);
      T = Math.min(T, r.top);
      R = Math.max(R, r.right);
      B = Math.max(B, r.bottom);
    }
    const w = R - L;
    const h = B - T;
    if (w < 2 || h < 2) return null;
    return {
      cx: (L + R) / 2 - fcx,
      cy: (T + B) / 2 - fcy,
      w,
      h,
    };
  }

  function navRestForMount(mountEl) {
    return (
      mountEl.closest('.header-brand-rest') ||
      (isOrbitNavMount(mountEl) ? indexHeaderNavRest() : null)
    );
  }

  /** Header nav — logo centered, symmetric expansion (iacta / sonus / anima / index header mount). */
  function isCenteredHeaderNav(mountEl) {
    if (isOrbitNavMount(mountEl)) return false;
    return !!mountEl.closest('header[data-particle-nav="true"]');
  }

  /**
   * Горизонтальный сэмпл тёмных пикселей с offscreen canvas (index orbit nav).
   * sx — от левого края строки, sy — от вертикального центра канваса.
   */
  function sampleOrbitNavForParticles(p, caption) {
    const RH = 96;
    const g = document.createElement('canvas');
    g.width = 2048;
    g.height = RH;
    let gc = g.getContext('2d');
    if (!gc) return { items: [], totalTextWidth: 0, wordSpans: [] };
    gc.fillStyle = '#ffffff';
    gc.fillRect(0, 0, g.width, g.height);
    gc.fillStyle = '#000000';
    gc.font = NAV_ORBIT_FONT;
    gc.textBaseline = 'middle';
    gc.textAlign = 'left';
    try {
      gc.letterSpacing = NAV_ORBIT_LETTER_SPACING;
    } catch (e) {
      /* старые движки */
    }
    const totalTextWidth = gc.measureText(caption).width;
    const RW = Math.ceil(Math.min(2048, Math.max(320, totalTextWidth + 24)));
    g.width = RW;
    g.height = RH;
    gc = g.getContext('2d');
    if (!gc) return { items: [], totalTextWidth: 0, wordSpans: [] };
    gc.fillStyle = '#ffffff';
    gc.fillRect(0, 0, RW, RH);
    gc.fillStyle = '#000000';
    gc.font = NAV_ORBIT_FONT;
    gc.textBaseline = 'middle';
    gc.textAlign = 'left';
    try {
      gc.letterSpacing = NAV_ORBIT_LETTER_SPACING;
    } catch (e) {
      /* старые движки */
    }
    gc.fillText(caption, 0, RH / 2);

    const wordSpans = measureOrbitWordSpans(gc, caption, orbitNavWords());
    const img = gc.getImageData(0, 0, RW, RH);
    const data = img.data;
    const raw = [];
    const step = 1;
    for (let y = 0; y < RH; y += step) {
      for (let x = 0; x < RW; x += step) {
        const i = (y * RW + x) * 4;
        const br = (data[i] + data[i + 1] + data[i + 2]) / 3;
        if (br < 128) {
          const zone = zoneForOrbitSampleX(x, wordSpans);
          raw.push({ sx: x, sy: y - RH / 2, zone });
        }
      }
    }
    if (raw.length === 0) {
      for (let k = 0; k < 120; k++) {
        raw.push({
          sx: p.random(0, Math.max(80, totalTextWidth)),
          sy: p.random(-18, 18),
          zone: Math.floor(p.random(3)),
        });
      }
    }
    return { items: raw, totalTextWidth, wordSpans };
  }

  function fallbackNavWordItems(p, spaced, words) {
    const navWords = words && words.length === 3 ? words : orbitNavWords();
    const items = [];
    let xOff = 0;
    const gap = 28;
    for (let wi = 0; wi < navWords.length; wi++) {
      const ws = sampleOrbitNavForParticles(p, navWords[wi]);
      const wW = ws.totalTextWidth || 80;
      for (let j = 0; j < ws.items.length; j++) {
        items.push({
          sx: spaced ? xOff + ws.items[j].sx : ws.items[j].sx,
          sy: ws.items[j].sy,
          zone: wi,
        });
      }
      if (spaced) xOff += wW + gap;
    }
    return items;
  }

  const ORBIT_NAV_HREFS = ['iacta.html', 'sonus.html', 'anima.html'];
  const ORBIT_NAV_WORDS_FALLBACK = ['IACTA', 'SONUS', 'ANIMA'];

  function orbitNavWords() {
    const i18n = window.MetanoiaI18n;
    if (i18n && typeof i18n.navWords === 'function') {
      const words = i18n.navWords();
      if (words && words.length === 3) return words;
    }
    return ORBIT_NAV_WORDS_FALLBACK.slice();
  }

  function measureOrbitWordSpans(gc, caption, words) {
    const navWords = words && words.length === 3 ? words : orbitNavWords();
    const spans = [];
    let cursor = 0;
    for (let wi = 0; wi < navWords.length; wi++) {
      const word = navWords[wi];
      const idx = caption.indexOf(word, cursor);
      if (idx < 0) continue;
      const prefix = caption.slice(0, idx);
      const start = gc.measureText(prefix).width;
      const end = gc.measureText(prefix + word).width;
      spans.push({ start, end, zone: wi });
      cursor = idx + word.length;
    }
    if (spans.length < 3) {
      const tw = Math.max(1, gc.measureText(caption).width);
      const third = tw / 3;
      return [
        { start: 0, end: third, zone: 0 },
        { start: third, end: third * 2, zone: 1 },
        { start: third * 2, end: tw, zone: 2 },
      ];
    }
    return spans;
  }

  function zoneForOrbitSampleX(x, wordSpans) {
    for (let i = 0; i < wordSpans.length; i++) {
      const sp = wordSpans[i];
      if (x >= sp.start && x < sp.end) return sp.zone;
    }
    return 255;
  }

  function measureNavWordSpansFromLinks(gc, mountEl, caption) {
    const words = navWordsFromMount(mountEl);
    return measureOrbitWordSpans(
      gc,
      caption,
      words.length === 3 ? words : orbitNavWords()
    );
  }

  /**
   * Сэмпл нав-текста с зонами слов (anima / iacta / sonus).
   */
  function sampleNavTextPoolZoned(p, mountEl) {
    const rest = navRestForMount(mountEl);
    const caption = navCaptionForRaster(mountEl);
    const gw = 760;
    const gh = NAV_ORBIT_RH;

    const mg = document.createElement('canvas');
    mg.width = gw;
    mg.height = gh;
    const mgc = mg.getContext('2d');
    if (!mgc) return { items: [], hrefs: [] };
    applyOrbitNavCanvasFont(mgc);
    mgc.textBaseline = 'middle';
    mgc.textAlign = 'left';
    mgc.fillText(caption, 0, gh / 2);
    const wordSpans = measureNavWordSpansFromLinks(mgc, mountEl, caption);
    const tw = mgc.measureText(caption).width;
    const offsetX = (gw - tw) / 2;

    const g = p.createGraphics(gw, gh);
    g.pixelDensity(1);
    g.background(255);
    const ctx = g.drawingContext;
    if (ctx && typeof ctx.fillText === 'function') {
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000000';
      applyOrbitNavCanvasFont(ctx);
      ctx.fillText(caption, gw / 2, gh / 2);
    }

    g.loadPixels();
    const px = g.pixels;
    const raw = [];
    const step = gw * gh > 500000 ? 2 : 1;
    function brightAt(x, y) {
      const i = 4 * (x + y * gw);
      return (px[i] + px[i + 1] + px[i + 2]) / 3;
    }
    for (let y = 0; y < gh; y += step) {
      for (let x = 0; x < gw; x += step) {
        if (brightAt(x, y) < 128) {
          raw.push({
            sx: x - gw / 2,
            sy: y - gh / 2,
            zone: zoneForOrbitSampleX(x - offsetX, wordSpans),
          });
        }
      }
    }
    if (raw.length === 0) {
      for (let k = 0; k < 80; k++) {
        raw.push({
          sx: p.random(-120, 120),
          sy: p.random(-16, 16),
          zone: Math.floor(p.random(3)),
        });
      }
    }
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const q of raw) {
      minX = Math.min(minX, q.sx);
      maxX = Math.max(maxX, q.sx);
      minY = Math.min(minY, q.sy);
      maxY = Math.max(maxY, q.sy);
    }
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    for (const q of raw) {
      q.sx -= cx;
      q.sy -= cy;
    }
    g.remove();

    const hrefs = rest
      ? [...rest.querySelectorAll('nav a')].map((a) => a.getAttribute('href') || '')
      : ORBIT_NAV_HREFS.slice();
    return { items: raw, hrefs };
  }

  function pickOrbitSamples(p, items, count) {
    const out = [];
    if (items.length >= count) {
      const idx = [];
      for (let i = 0; i < items.length; i++) idx.push(i);
      for (let i = idx.length - 1; i > 0; i--) {
        const j = Math.floor(p.random(i + 1));
        const t = idx[i];
        idx[i] = idx[j];
        idx[j] = t;
      }
      for (let i = 0; i < count; i++) out.push(items[idx[i]]);
    } else {
      for (let i = 0; i < count; i++) {
        out.push(items[Math.floor(p.random(items.length))]);
      }
    }
    return out;
  }

  /** Прямоугольник кластера ссылок в координатах от левого верхнего угла mount (CSS px). */
  function measureNavClusterMountPx(mountEl) {
    const rest = mountEl.closest('.header-brand-rest');
    if (!rest) return null;
    const links = rest.querySelectorAll('nav a');
    if (!links.length) return null;
    const mr = mountEl.getBoundingClientRect();
    let L = Infinity;
    let T = Infinity;
    let R = -Infinity;
    let B = -Infinity;
    for (const a of links) {
      const r = a.getBoundingClientRect();
      L = Math.min(L, r.left);
      T = Math.min(T, r.top);
      R = Math.max(R, r.right);
      B = Math.max(B, r.bottom);
    }
    const w = R - L;
    const h = B - T;
    if (w < 2 || h < 2) return null;
    return {
      cx: (L + R) / 2 - mr.left,
      cy: (T + B) / 2 - mr.top,
      w,
      h,
    };
  }

  function navWordsFromMount(mountEl) {
    const rest = navRestForMount(mountEl);
    if (!rest) return orbitNavWords();
    const links = [...rest.querySelectorAll('nav a')];
    if (links.length !== 3) return orbitNavWords();
    return links
      .map((a) => {
        let text = (a.textContent || '').trim();
        if (!text) return '';
        const st = getComputedStyle(a).textTransform;
        if (st === 'uppercase') text = text.toUpperCase();
        else if (st === 'lowercase') text = text.toLowerCase();
        return text;
      })
      .filter(Boolean);
  }

  /** Текст нав-строки из DOM (учитывает замену текущей секции на Μετάνοια). */
  function navCaptionForRaster(mountEl) {
    const words = navWordsFromMount(mountEl);
    if (words.length === 3) return words.join(' · ');
    const i18n = window.MetanoiaI18n;
    if (i18n && typeof i18n.navCaption === 'function') {
      return i18n.navCaption();
    }
    return orbitNavWords().join(' · ');
  }

  function applyOrbitNavCanvasFont(ctx) {
    ctx.font = NAV_ORBIT_FONT;
    try {
      ctx.letterSpacing = NAV_ORBIT_LETTER_SPACING;
    } catch (e) {
      /* старые движки */
    }
  }

  /**
   * Точки тёмных пикселей с тем же шрифтом/размером, что и nav (через canvas 2D + letterSpacing).
   * Масштаб и смещение к экрану — в rebuildNavTargets по bbox ссылок.
   */
  function sampleNavTextPool(p, mountEl) {
    const caption = navCaptionForRaster(mountEl);
    const gw = 760;
    const gh = NAV_ORBIT_RH;

    const g = p.createGraphics(gw, gh);
    g.pixelDensity(1);
    g.background(255);

    const ctx = g.drawingContext;
    if (ctx && typeof ctx.fillText === 'function') {
      const centered = isCenteredHeaderNav(mountEl);
      ctx.textBaseline = 'middle';
      ctx.textAlign = centered ? 'center' : 'right';
      ctx.fillStyle = '#000000';
      applyOrbitNavCanvasFont(ctx);
      ctx.fillText(caption, centered ? gw / 2 : gw - 14, gh / 2);
    } else {
      const centered = isCenteredHeaderNav(mountEl);
      g.fill(0);
      g.noStroke();
      g.textAlign(centered ? p.CENTER : p.RIGHT, p.CENTER);
      g.textSize(25);
      g.textStyle(p.NORMAL);
      g.text(caption, centered ? gw / 2 : gw - 14, gh / 2);
    }

    g.loadPixels();
    const w = gw;
    const h = gh;
    const px = g.pixels;
    function brightAt(x, y) {
      const i = 4 * (x + y * w);
      return (px[i] + px[i + 1] + px[i + 2]) / 3;
    }
    const pts = [];
    const step = w * h > 500000 ? 2 : 1;
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        if (brightAt(x, y) < 128) {
          pts.push(p.createVector(x - w / 2, y - h / 2));
        }
      }
    }
    if (pts.length === 0) {
      for (let k = 0; k < 80; k++) {
        pts.push(p.createVector(p.random(20, 120), p.random(-16, 16)));
      }
    }
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const q of pts) {
      minX = Math.min(minX, q.x);
      maxX = Math.max(maxX, q.x);
      minY = Math.min(minY, q.y);
      maxY = Math.max(maxY, q.y);
    }
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    for (const q of pts) {
      q.x -= cx;
      q.y -= cy;
    }
    g.remove();
    return pts;
  }

  function createSketchForMount(mountEl) {
    return function particleSketch(p) {
      let imgs = [];
      let shapeTargets = [];
      let navTextTargets = [];
      let particles = [];
      let morphFrame = 0;
      let shapeIndex = 0;
      let hoverCanvas = false;
      let wasHovering = false;
      let canvasW = 280;
      let morphOx = -86;
      let morphOy = 0;
      let navTextOx = 92;
      let navTextOy = 0;
      let scatterSpeedVal = 22;
      let bleedPadX = BLEED_PAD_X;
      let bleedPadY = BLEED_PAD_Y;
      /** Границы слов в координатах канваса (после rebuild). */
      let orbitWordBounds = [];
      let orbitHoverZone = -1;
      let orbitMorphRelaxFrames = 0;
      let navParticleZonesOrbit = null;
      let navParticleZonesCentered = null;
      const ORBIT_MOUNT_W = 72;
      /** Радиус hit-зоны лого (центр канваса = центр mount). */
      const ORBIT_LOGO_HIT_R = ORBIT_MOUNT_W * 0.52;
      const ORBIT_NAV_GAP = 0;
      const NAV_TEXT_DISPLAY_SCALE = 3;
      const ORBIT_EDGE_PAD = 28;
      const ORBIT_HIT_PAD_X = 14;
      const ORBIT_HIT_PAD_Y = 22;
      const ATTR_NAV_TEXT = 0.058;
      const DAMP_HOVER = 0.84;
      const ATTR_NAV_ORBIT = 0.11;
      const DAMP_NAV_ORBIT = 0.74;
      /** Anima / Iacta / Sonus — быстрее index-морфа в текст нав. */
      const ATTR_NAV_CENTERED = 0.17;
      const DAMP_NAV_CENTERED = 0.7;
      const ATTR_MORPH_ORBIT_RETURN = 0.05;
      const DAMP_MORPH_ORBIT_RETURN = 0.74;
      const NAV_MORPH_SPEED = 0.16;
      let navMorphBlend = 0;
      let navTextTargetsOrbit = [];
      let navTextTargetsCentered = [];
      let orbitWordBoundsOrbit = [];
      let orbitWordBoundsCentered = [];
      /** Единый сэмпл/масштаб nav-текста — не меняется при морфе орбита → шапка. */
      let navSamplePicked = null;
      let navTextScale = null;
      let navTotalTextWidth = 0;
      let navCaptionCached = '';
      const ATTR_INDEX_TRAVEL = 0.14;
      const DAMP_INDEX_TRAVEL = 0.72;

      function applyLayout() {
        let w;
        if (isOrbitNavMount(mountEl)) {
          const hb = indexHeaderBlend();
          const vw = typeof window !== 'undefined' ? window.innerWidth : 960;
          const wOrbit = ORBIT_MOUNT_W;
          const wHead = Math.max(280, Math.min(780, vw * 0.92));
          w = wOrbit + (wHead - wOrbit) * hb;
          bleedPadX = Math.max(BLEED_PAD_X * hb, (vw - w) * 0.5);
          bleedPadY = BLEED_PAD_Y;
          morphOx = -0.28 * wOrbit * (1 - hb);
        } else if (isCenteredHeaderNav(mountEl)) {
          w = Math.max(280, Math.min(780, mountEl.clientWidth || 320));
          const vw = typeof window !== 'undefined' ? window.innerWidth : 960;
          bleedPadX = Math.max(BLEED_PAD_X, (vw - w) * 0.5);
          bleedPadY = BLEED_PAD_Y;
        } else {
          w = Math.max(260, Math.min(560, mountEl.clientWidth || 320));
          bleedPadX = BLEED_PAD_X;
          bleedPadY = BLEED_PAD_Y;
        }
        canvasW = w;
        if (!isOrbitNavMount(mountEl)) {
          morphOx = 0;
        }
        morphOy = 0;
        scatterSpeedVal = 32 * ((canvasW + CANVAS_H) / 2 / 560) * 2.75;
      }

      function fullCanvasW() {
        return canvasW + 2 * bleedPadX;
      }

      function fullCanvasH() {
        return CANVAS_H + 2 * bleedPadY;
      }

      /** Центр расширенного канваса совпадает с центром mount (как у канваса без bleed). */
      function alignCanvasBleed() {
        const el = p.canvas;
        if (!el) return;
        el.style.position = 'relative';
        el.style.left = -bleedPadX + 'px';
        el.style.top = -bleedPadY + 'px';
        el.style.maxWidth = 'none';
      }

      function orbitZoneAtCanvasX(lx, ly) {
        const padX = ORBIT_HIT_PAD_X;
        const padY = ORBIT_HIT_PAD_Y;
        let best = -1;
        let bestDist = Infinity;
        for (let z = 0; z < 3; z++) {
          const b = orbitWordBounds[z];
          if (!b) continue;
          const inY = ly >= b.minY - padY && ly <= b.maxY + padY;
          if (!inY) continue;
          if (lx >= b.minX && lx <= b.maxX) return z;
          if (lx < b.minX - padX || lx > b.maxX + padX) continue;
          const dist =
            lx < b.minX ? b.minX - lx : lx > b.maxX ? lx - b.maxX : 0;
          if (dist < bestDist) {
            bestDist = dist;
            best = z;
          }
        }
        return best;
      }

      function orbitHrefForZone(z) {
        if (z < 0 || z > 2) return null;
        const b = orbitWordBounds[z];
        return (b && b.href) || ORBIT_NAV_HREFS[z] || null;
      }

      function setCanvasPointerEvents() {
        if (!p.canvas) return;
        let pe = 'none';
        if (isOrbitNavMount(mountEl)) pe = 'auto';
        else if (hoverCanvas) pe = 'auto';
        p.canvas.style.setProperty('pointer-events', pe, 'important');
      }

      function orbitSetCanvasPointerEvents() {
        setCanvasPointerEvents();
      }

      function invalidateNavTextCache() {
        navSamplePicked = null;
        navTextScale = null;
        navTotalTextWidth = 0;
        navCaptionCached = '';
      }

      function particleZoneAt(i, headerBlend) {
        const onIndexOrbit =
          isOrbitNavMount(mountEl) &&
          document.body &&
          document.body.classList.contains('index-page');
        let z = 0;
        if (onIndexOrbit && navParticleZonesOrbit && headerBlend < 0.5) {
          z = navParticleZonesOrbit[i];
        } else if (navParticleZonesCentered) {
          z = navParticleZonesCentered[i];
        } else if (navParticleZonesOrbit) {
          z = navParticleZonesOrbit[i];
        }
        return z < 3 ? z : 255;
      }

      function applyIndexOrbitHomeOffset() {
        /* orbit center is aligned via CSS */
      }

      function orbitSetOrbitPause(paused) {
        if (typeof window.__metanoiaSetOrbitPause === 'function') {
          window.__metanoiaSetOrbitPause(paused);
        }
      }

      function orbitEnterNavHover() {
        if (!indexNavHoverAllowed()) return;
        orbitMorphRelaxFrames = 0;
        orbitHoverZone = -1;
        if (!hoverCanvas) {
          rebuildOrbitNavTargets();
          if (document.body && document.body.classList.contains('index-page')) {
            rebuildIndexCenteredNavTargets();
          }
        }
        hoverCanvas = true;
        orbitSetCanvasPointerEvents();
        window.__metanoiaOrbitNavHover = true;
        orbitSetOrbitPause(true);
      }

      function orbitLeaveNavHover() {
        hoverCanvas = false;
        orbitHoverZone = -1;
        orbitSetCanvasPointerEvents();
        window.__metanoiaOrbitNavHover = false;
        if (indexMorphProgress() < 0.03) {
          orbitSetOrbitPause(false);
        }
      }

      function orbitPointerNearLogo(lx, ly) {
        return Math.hypot(lx, ly) <= ORBIT_LOGO_HIT_R;
      }

      function orbitPointerInNavArea(pt) {
        if (orbitZoneAtCanvasX(pt.lx, pt.ly) >= 0) return true;
        let minX = Infinity;
        let maxX = -Infinity;
        let minY = Infinity;
        let maxY = -Infinity;
        for (let z = 0; z < 3; z++) {
          const b = orbitWordBounds[z];
          if (!b) continue;
          minX = Math.min(minX, b.minX);
          maxX = Math.max(maxX, b.maxX);
          minY = Math.min(minY, b.minY);
          maxY = Math.max(maxY, b.maxY);
        }
        if (minX === Infinity) return false;
        return (
          pt.lx >= minX - ORBIT_HIT_PAD_X &&
          pt.lx <= maxX + ORBIT_HIT_PAD_X &&
          pt.ly >= minY - ORBIT_HIT_PAD_Y &&
          pt.ly <= maxY + ORBIT_HIT_PAD_Y
        );
      }

      function orbitPointerToLocal(e) {
        const rect = p.canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return { lx: 0, ly: 0 };
        const scaleX = p.width / rect.width;
        const scaleY = p.height / rect.height;
        const lx = (e.clientX - rect.left) * scaleX - p.width * 0.5;
        const ly = (e.clientY - rect.top) * scaleY - p.height * 0.5;
        return { lx, ly };
      }

      function indexOrbitNavHitBlend() {
        const hb = indexHeaderBlend();
        if (!hoverCanvas) return 0;
        if (hb > 0.82) return 1;
        return Math.max(hb, navMorphBlend);
      }

      function syncOrbitHitBounds(headerBlend, navBlend) {
        if (headerBlend > 0.01 && navTextTargetsCentered.length && navBlend > 0.001) {
          syncBlendedWordBounds(navBlend * Math.max(headerBlend, navBlend));
        } else if (orbitWordBoundsOrbit.length) {
          orbitWordBounds = orbitWordBoundsOrbit.map((b) => (b ? { ...b } : null));
        }
      }

      function orbitPointerActive(pt) {
        return orbitPointerNearLogo(pt.lx, pt.ly) || orbitPointerInNavArea(pt);
      }

      function orbitUpdateFromPointer(e) {
        const pt = orbitPointerToLocal(e);
        if (!orbitPointerActive(pt)) {
          if (hoverCanvas) orbitLeaveNavHover();
          return;
        }
        if (!hoverCanvas) orbitEnterNavHover();
        syncOrbitHitBounds(indexHeaderBlend(), indexOrbitNavHitBlend());
        orbitHoverZone = orbitPointerInNavArea(pt)
          ? orbitZoneAtCanvasX(pt.lx, pt.ly)
          : -1;
      }

      function syncBlendedWordBounds(blend) {
        if (!navTextTargetsCentered.length) {
          orbitWordBounds = orbitWordBoundsOrbit.slice();
          return;
        }
        if (blend >= 0.98) {
          orbitWordBounds = orbitWordBoundsCentered.slice();
          return;
        }
        if (blend <= 0.02) {
          orbitWordBounds = orbitWordBoundsOrbit.slice();
          return;
        }
        orbitWordBounds = orbitWordBoundsCentered.map((c, z) => {
          const o = orbitWordBoundsOrbit[z];
          if (!c || !o) return c || o;
          return {
            minX: o.minX + (c.minX - o.minX) * blend,
            maxX: o.maxX + (c.maxX - o.maxX) * blend,
            minY: o.minY + (c.minY - o.minY) * blend,
            maxY: o.maxY + (c.maxY - o.maxY) * blend,
            zone: z,
            href: c.href || o.href,
          };
        });
      }

      function setNavHomesBlended(blend) {
        const t = p.constrain(blend, 0, 1);
        const eb = t * t * (3 - 2 * t);
        for (let i = 0; i < LOGO_N; i++) {
          const o = navTextTargetsOrbit[i];
          const c = navTextTargetsCentered[i];
          if (o && c) {
            particles[i].home.set(
              o.x + (c.x - o.x) * eb,
              o.y + (c.y - o.y) * eb
            );
          } else if (c) {
            particles[i].home.set(c);
          } else if (o) {
            particles[i].home.set(o);
          }
        }
        syncBlendedWordBounds(eb);
      }

      function rebuildOrbitNavTargets() {
        const caption =
          mountEl.getAttribute('data-nav-caption') ||
          orbitNavWords().join(' · ');
        const sampled = sampleOrbitNavForParticles(p, caption);
        let items = sampled.items;
        let totalTextWidth = sampled.totalTextWidth;
        if (items.length < 40) {
          items = fallbackNavWordItems(p, true);
          totalTextWidth = 0;
          for (let j = 0; j < items.length; j++) {
            totalTextWidth = Math.max(totalTextWidth, items[j].sx);
          }
        }

        const follow = mountEl.closest('#orbital-follow');
        const rect = follow
          ? follow.getBoundingClientRect()
          : { left: 0, width: ORBIT_MOUNT_W };
        const logoX = rect.left + rect.width / 2;
        const screenCX = window.innerWidth / 2;
        /** Лого в полуплоскости x+ → текст в сторону +x; в x− → в сторону −x. */
        const goRight = logoX >= screenCX;

        const LOGO_R = rect.width * 0.5;
        const halfW = p.width * 0.5 - ORBIT_EDGE_PAD;
        const halfH = p.height * 0.5 - ORBIT_EDGE_PAD;
        const availW = Math.max(40, halfW - LOGO_R - ORBIT_NAV_GAP);

        let s = 1;
        if (totalTextWidth > 0) {
          s = Math.min(1, availW / totalTextWidth);
        }
        let maxSy = 0;
        for (let j = 0; j < items.length; j++) {
          maxSy = Math.max(maxSy, Math.abs(items[j].sy));
        }
        if (maxSy > 0) {
          s = Math.min(s, halfH / maxSy);
        }
        s *= 0.9;

        const picked = pickOrbitSamples(p, items, LOGO_N);
        navTextTargets = [];
        orbitWordBounds = [null, null, null];
        navParticleZonesOrbit = new Uint8Array(LOGO_N);
        const zoneAgg = [
          { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity },
          { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity },
          { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity },
        ];

        for (let i = 0; i < LOGO_N; i++) {
          const item = picked[i];
          const sx = item.sx * s;
          const ty = item.sy * s;
          let tx;
          if (goRight) {
            tx = LOGO_R + ORBIT_NAV_GAP + sx;
          } else {
            tx = -LOGO_R - ORBIT_NAV_GAP - totalTextWidth * s + sx;
          }
          navTextTargets.push(p.createVector(tx, ty));
          navParticleZonesOrbit[i] = item.zone < 3 ? item.zone : 255;
          const za = zoneAgg[item.zone];
          if (za && item.zone < 3) {
            za.minX = Math.min(za.minX, tx);
            za.maxX = Math.max(za.maxX, tx);
            za.minY = Math.min(za.minY, ty);
            za.maxY = Math.max(za.maxY, ty);
          }
        }
        for (let z = 0; z < 3; z++) {
          const a = zoneAgg[z];
          if (a && a.minX < Infinity) {
            orbitWordBounds[z] = {
              minX: a.minX,
              maxX: a.maxX,
              minY: a.minY,
              maxY: a.maxY,
              zone: z,
              href: ORBIT_NAV_HREFS[z],
            };
          }
        }
        navTextTargetsOrbit = navTextTargets.map((v) => v.copy());
        orbitWordBoundsOrbit = orbitWordBounds.map((b) => (b ? { ...b } : null));
      }

      function rebuildIndexCenteredNavTargets() {
        const sampled = sampleNavTextPoolZoned(p, mountEl);
        let items = sampled.items;
        if (items.length < 40) {
          const words = orbitNavWords();
          items = [];
          for (let wi = 0; wi < words.length; wi++) {
            const ws = sampleOrbitNavForParticles(p, words[wi]);
            for (let j = 0; j < ws.items.length; j++) {
              items.push({ ...ws.items[j], zone: wi });
            }
          }
        }

        let tminX = Infinity;
        let tmaxX = -Infinity;
        let tminY = Infinity;
        let tmaxY = -Infinity;
        for (let j = 0; j < items.length; j++) {
          tminX = Math.min(tminX, items[j].sx);
          tmaxX = Math.max(tmaxX, items[j].sx);
          tminY = Math.min(tminY, items[j].sy);
          tmaxY = Math.max(tmaxY, items[j].sy);
        }
        const blobW = Math.max(1e-4, tmaxX - tminX);
        const blobH = Math.max(1e-4, tmaxY - tminY);

        const dom = measureIndexCenteredNavPx(mountEl);
        let extraScale = 1;
        let ox = 0;
        let oy = 0;
        if (dom && dom.w > 4 && dom.h > 4) {
          extraScale = Math.min(dom.w / blobW, dom.h / blobH) * 0.9;
          ox = dom.cx;
          oy = dom.cy;
        } else {
          extraScale = Math.min((canvasW * 0.88) / blobW, (CANVAS_H * 0.6) / blobH);
        }

        const picked = pickOrbitSamples(p, items, LOGO_N);
        navTextTargetsCentered = [];
        orbitWordBoundsCentered = [null, null, null];
        navParticleZonesCentered = new Uint8Array(LOGO_N);
        const zoneAgg = [
          { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity },
          { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity },
          { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity },
        ];
        const hrefs = sampled.hrefs || ORBIT_NAV_HREFS;

        for (let i = 0; i < LOGO_N; i++) {
          const item = picked[i];
          const tx = item.sx * extraScale + ox;
          const ty = item.sy * extraScale + oy;
          navTextTargetsCentered.push(p.createVector(tx, ty));
          navParticleZonesCentered[i] = item.zone < 3 ? item.zone : 255;
          const za = zoneAgg[item.zone];
          if (za) {
            za.minX = Math.min(za.minX, tx);
            za.maxX = Math.max(za.maxX, tx);
            za.minY = Math.min(za.minY, ty);
            za.maxY = Math.max(za.maxY, ty);
          }
        }
        for (let z = 0; z < 3; z++) {
          const a = zoneAgg[z];
          if (a && a.minX < Infinity) {
            orbitWordBoundsCentered[z] = {
              minX: a.minX,
              maxX: a.maxX,
              minY: a.minY,
              maxY: a.maxY,
              zone: z,
              href: hrefs[z] || ORBIT_NAV_HREFS[z],
            };
          }
        }
      }

      function rebuildCenteredNavTargets() {
        const sampled = sampleNavTextPoolZoned(p, mountEl);
        let items = sampled.items;
        if (items.length < 40) {
          items = fallbackNavWordItems(p, false);
        }

        let tminX = Infinity;
        let tmaxX = -Infinity;
        let tminY = Infinity;
        let tmaxY = -Infinity;
        for (let j = 0; j < items.length; j++) {
          tminX = Math.min(tminX, items[j].sx);
          tmaxX = Math.max(tmaxX, items[j].sx);
          tminY = Math.min(tminY, items[j].sy);
          tmaxY = Math.max(tmaxY, items[j].sy);
        }
        const blobW = Math.max(1e-4, tmaxX - tminX);
        const blobH = Math.max(1e-4, tmaxY - tminY);

        const dom = measureNavClusterMountPx(mountEl);
        let extraScale = 1;
        if (dom && dom.w > 4 && dom.h > 4) {
          extraScale = Math.min(dom.w / blobW, dom.h / blobH) * 0.9;
          navTextOx = dom.cx - canvasW / 2;
          navTextOy = dom.cy - CANVAS_H / 2;
        } else {
          navTextOx = 0;
          navTextOy = 0;
          extraScale = Math.min((canvasW * 0.88) / blobW, (CANVAS_H * 0.6) / blobH);
        }

        const picked = pickOrbitSamples(p, items, LOGO_N);
        navTextTargets = [];
        orbitWordBounds = [null, null, null];
        navParticleZonesCentered = new Uint8Array(LOGO_N);
        const zoneAgg = [
          { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity },
          { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity },
          { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity },
        ];
        const hrefs = sampled.hrefs || ORBIT_NAV_HREFS;

        for (let i = 0; i < LOGO_N; i++) {
          const item = picked[i];
          const tx = item.sx * extraScale + navTextOx;
          const ty = item.sy * extraScale + navTextOy;
          navTextTargets.push(p.createVector(tx, ty));
          navParticleZonesCentered[i] = item.zone < 3 ? item.zone : 255;
          const za = zoneAgg[item.zone];
          if (za) {
            za.minX = Math.min(za.minX, tx);
            za.maxX = Math.max(za.maxX, tx);
            za.minY = Math.min(za.minY, ty);
            za.maxY = Math.max(za.maxY, ty);
          }
        }
        for (let z = 0; z < 3; z++) {
          const a = zoneAgg[z];
          if (a && a.minX < Infinity) {
            orbitWordBounds[z] = {
              minX: a.minX,
              maxX: a.maxX,
              minY: a.minY,
              maxY: a.maxY,
              zone: z,
              href: hrefs[z] || ORBIT_NAV_HREFS[z],
            };
          }
        }
      }

      function rebuildNavTargets() {
        if (isOrbitNavMount(mountEl)) {
          rebuildOrbitNavTargets();
          if (document.body && document.body.classList.contains('index-page')) {
            rebuildIndexCenteredNavTargets();
          }
          return;
        }
        if (isCenteredHeaderNav(mountEl)) {
          rebuildCenteredNavTargets();
          return;
        }
        const navPool = sampleNavTextPool(p, mountEl);
        let tminX = Infinity;
        let tmaxX = -Infinity;
        let tminY = Infinity;
        let tmaxY = -Infinity;
        for (let j = 0; j < navPool.length; j++) {
          const q = navPool[j];
          tminX = Math.min(tminX, q.x);
          tmaxX = Math.max(tmaxX, q.x);
          tminY = Math.min(tminY, q.y);
          tmaxY = Math.max(tmaxY, q.y);
        }
        const blobW = Math.max(1e-4, tmaxX - tminX);
        const blobH = Math.max(1e-4, tmaxY - tminY);

        const dom = measureNavClusterMountPx(mountEl);
        let extraScale = 1;
        if (dom && dom.w > 4 && dom.h > 4) {
          extraScale = Math.min(dom.w / blobW, dom.h / blobH) * 0.9;
          navTextOx = dom.cx - canvasW / 2;
          navTextOy = dom.cy - CANVAS_H / 2;
        } else {
          navTextOx = 0;
          navTextOy = 0;
          const span = isCenteredHeaderNav(mountEl) ? 0.88 : 0.45;
          extraScale = Math.min((canvasW * span) / blobW, (CANVAS_H * 0.6) / blobH);
        }

        navTextTargets = pickTargets(p, navPool, LOGO_N);
        for (let i = 0; i < LOGO_N; i++) {
          navTextTargets[i].mult(extraScale);
          navTextTargets[i].add(navTextOx, navTextOy);
        }
      }

      function syncNavLayoutFromDom() {
        applyLayout();
        const fw = fullCanvasW();
        const fh = fullCanvasH();
        if (Math.abs(p.width - fw) > 0.5 || Math.abs(p.height - fh) > 0.5) {
          p.resizeCanvas(fw, fh);
        }
        alignCanvasBleed();
        if (isOrbitNavMount(mountEl)) {
          invalidateNavTextCache();
          rebuildOrbitNavTargets();
          if (indexHeaderBlend() > 0.02) {
            rebuildIndexCenteredNavTargets();
          }
        } else {
          rebuildNavTargets();
        }
      }

      p.preload = function () {
        for (let i = 0; i < IMAGE_FILES.length; i++) {
          imgs.push(p.loadImage(IMG_BASE + IMAGE_FILES[i]));
        }
      };

      p.setup = function () {
        applyLayout();
        p.createCanvas(fullCanvasW(), fullCanvasH());
        p.frameRate(TARGET_FPS);
        p.pixelDensity(Math.min(2, window.devicePixelRatio || 1));
        alignCanvasBleed();

        const brand = mountEl.closest('.header-brand');
        const hoverRoot = brand || mountEl.closest('#orbital-follow');
        if (isOrbitNavMount(mountEl)) {
          navParticleZonesOrbit = new Uint8Array(LOGO_N);
          orbitSetCanvasPointerEvents();
          const followEl = mountEl.closest('#orbital-follow');
          function orbitNavigateFromPointer(e) {
            const pt = orbitPointerToLocal(e);
            syncOrbitHitBounds(indexHeaderBlend(), indexOrbitNavHitBlend());
            const z = orbitZoneAtCanvasX(pt.lx, pt.ly);
            const href = orbitHrefForZone(z);
            if (!href) return false;
            e.preventDefault();
            e.stopPropagation();
            window.location.assign(href);
            return true;
          }
          function orbitBindPointer(el) {
            if (!el) return;
            el.addEventListener('pointermove', orbitUpdateFromPointer);
            el.addEventListener('pointerleave', function onOrbitPointerLeave(e) {
              if (
                p.canvas &&
                e.relatedTarget &&
                (el.contains(e.relatedTarget) || p.canvas.contains(e.relatedTarget))
              ) {
                return;
              }
              if (followEl && e.relatedTarget && followEl.contains(e.relatedTarget)) return;
              if (hoverCanvas) orbitLeaveNavHover();
            });
          }
          orbitBindPointer(p.canvas);
          orbitBindPointer(followEl);
          orbitBindPointer(mountEl);
          function orbitNavActivate(e) {
            if (!hoverCanvas) orbitUpdateFromPointer(e);
            if (!hoverCanvas) return;
            orbitNavigateFromPointer(e);
          }
          p.canvas.addEventListener('pointerdown', orbitNavActivate);
          p.canvas.addEventListener('click', orbitNavActivate);
          if (followEl) {
            followEl.addEventListener('pointerdown', orbitNavActivate);
            followEl.addEventListener('click', orbitNavActivate);
          }
        } else if (isCenteredHeaderNav(mountEl)) {
          navParticleZonesCentered = new Uint8Array(LOGO_N);
          function syncCenteredNavHover(e) {
            if (!hoverCanvas || !p.canvas) return;
            const rect = p.canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const scaleX = p.width / rect.width;
            const scaleY = p.height / rect.height;
            const lx = (e.clientX - rect.left) * scaleX - p.width * 0.5;
            const ly = (e.clientY - rect.top) * scaleY - p.height * 0.5;
            orbitHoverZone = orbitZoneAtCanvasX(lx, ly);
          }
          hoverRoot.addEventListener('mouseenter', () => {
            rebuildCenteredNavTargets();
            hoverCanvas = true;
            orbitHoverZone = -1;
            setCanvasPointerEvents();
          });
          hoverRoot.addEventListener('mouseleave', () => {
            hoverCanvas = false;
            orbitHoverZone = -1;
            setCanvasPointerEvents();
          });
          hoverRoot.addEventListener('pointermove', syncCenteredNavHover);
          const rest = mountEl.closest('.header-brand-rest');
          if (rest) {
            const nav = rest.querySelector('nav');
            if (nav) nav.addEventListener('pointermove', syncCenteredNavHover);
          }
        } else if (hoverRoot) {
          hoverRoot.addEventListener('mouseenter', () => {
            hoverCanvas = true;
          });
          hoverRoot.addEventListener('mouseleave', () => {
            hoverCanvas = false;
          });
        } else {
          const cv = p.canvas;
          if (cv) {
            cv.addEventListener('mouseenter', () => {
              hoverCanvas = true;
            });
            cv.addEventListener('mouseleave', () => {
              hoverCanvas = false;
            });
          }
        }

        for (let i = 0; i < imgs.length; i++) {
          prepareImageForSampling(imgs[i]);
          const pool = sampleForeground(p, imgs[i], { targetRadius: SHAPE_RADIUS });
          shapeTargets.push(pickTargets(p, pool, LOGO_N));
        }

        rebuildNavTargets();

        for (let i = 0; i < LOGO_N; i++) {
          const h = shapeTargets[0][i].copy().add(morphOx, morphOy);
          particles.push({
            pos: h.copy(),
            vel: p.createVector(0, 0),
            home: h.copy(),
          });
        }

        function scheduleNavSync() {
          requestAnimationFrame(() => {
            requestAnimationFrame(() => syncNavLayoutFromDom());
          });
        }
        mountEl.__particleNavSync = syncNavLayoutFromDom;
        if (!navSyncCallbacks.includes(syncNavLayoutFromDom)) {
          navSyncCallbacks.push(syncNavLayoutFromDom);
        }

        if (document.fonts && document.fonts.ready) {
          document.fonts.ready.then(scheduleNavSync).catch(scheduleNavSync);
        } else {
          scheduleNavSync();
        }
        window.addEventListener('load', scheduleNavSync, { once: true });

        let roTimer = 0;
        if (typeof ResizeObserver !== 'undefined') {
          const ro = new ResizeObserver(() => {
            window.clearTimeout(roTimer);
            roTimer = window.setTimeout(() => syncNavLayoutFromDom(), 40);
          });
          ro.observe(mountEl);
        }
      };

      function logoHomeAt(i) {
        const S = shapeTargets.length;
        if (!S) return { x: morphOx, y: morphOy };
        const a = shapeIndex % S;
        const b = (shapeIndex + 1) % S;
        if (morphFrame < HOLD_FRAMES) {
          const v = shapeTargets[a][i];
          return { x: v.x + morphOx, y: v.y + morphOy };
        }
        const denom = Math.max(1, TRANS_FRAMES - 1);
        const t = p.constrain((morphFrame - HOLD_FRAMES) / denom, 0, 1);
        const tt = t * t * (3 - 2 * t);
        const ax = shapeTargets[a][i].x + morphOx;
        const ay = shapeTargets[a][i].y + morphOy;
        const bx = shapeTargets[b][i].x + morphOx;
        const by = shapeTargets[b][i].y + morphOy;
        return { x: ax + (bx - ax) * tt, y: ay + (by - ay) * tt };
      }

      function navTargetAt(i, headerBlend, onIndexOrbit) {
        if (onIndexOrbit && navTextTargetsCentered.length && headerBlend > 0.01) {
          const o = navTextTargetsOrbit[i];
          const c = navTextTargetsCentered[i];
          const eb = headerBlend * headerBlend * (3 - 2 * headerBlend);
          if (o && c) {
            return {
              x: o.x + (c.x - o.x) * eb,
              y: o.y + (c.y - o.y) * eb,
            };
          }
          if (c) return { x: c.x, y: c.y };
          if (o) return { x: o.x, y: o.y };
        }
        const nav = navTextTargets[i];
        if (!nav) return null;
        return { x: nav.x, y: nav.y };
      }

      function applyNavMorphHomes(blend, headerBlend, onIndexOrbit) {
        const nb = blend * blend * (3 - 2 * blend);
        for (let i = 0; i < LOGO_N; i++) {
          const logo = logoHomeAt(i);
          const nav = navTargetAt(i, headerBlend, onIndexOrbit);
          if (!nav) {
            particles[i].home.set(logo.x, logo.y);
            continue;
          }
          particles[i].home.set(
            logo.x + (nav.x - logo.x) * nb,
            logo.y + (nav.y - logo.y) * nb
          );
        }
        if (onIndexOrbit) syncOrbitHitBounds(headerBlend, nb);
      }

      function syncHomesToMorph() {
        for (let i = 0; i < LOGO_N; i++) {
          const h = logoHomeAt(i);
          particles[i].home.set(h.x, h.y);
        }
      }

      function tickMorph(dt) {
        morphFrame += dt;
        if (morphFrame >= HOLD_FRAMES + TRANS_FRAMES) {
          morphFrame = 0;
          shapeIndex = (shapeIndex + 1) % shapeTargets.length;
        }
      }

      function scatterBurst() {
        for (let i = 0; i < LOGO_N; i++) {
          const q = particles[i];
          let dir = p5.Vector.sub(q.pos, p.createVector(0, 0));
          if (dir.mag() < 1.5) {
            dir = p.createVector(p.cos((i / LOGO_N) * p.TWO_PI), p.sin((i / LOGO_N) * p.TWO_PI));
          } else {
            dir.normalize();
          }
          dir.mult(p.random(0.85, 1.65) * scatterSpeedVal);
          q.vel.add(dir);
        }
      }

      p.draw = function () {
        const dt = Math.min(p.deltaTime > 0 ? p.deltaTime / FRAME_BASE_MS : 1, 2.5);
        const indexOrbit =
          isOrbitNavMount(mountEl) &&
          document.body &&
          document.body.classList.contains('index-page');
        if (indexOrbit) {
          applyLayout();
          alignCanvasBleed();
          const fw = fullCanvasW();
          const fh = fullCanvasH();
          if (Math.abs(p.width - fw) > 8 || Math.abs(p.height - fh) > 8) {
            p.resizeCanvas(fw, fh);
            alignCanvasBleed();
            rebuildOrbitNavTargets();
            if (indexHeaderBlend() > 0.02) {
              rebuildIndexCenteredNavTargets();
            }
          }
        }

        const hb = indexOrbit ? indexHeaderBlend() : 0;
        const headerMode = indexOrbit && hb > 0.82;
        const travelling = indexOrbit && hb > 0 && hb < 1 && !hoverCanvas;

        const orbitNav = isOrbitNavMount(mountEl) && !headerMode;
        const centeredNav = isCenteredHeaderNav(mountEl) || headerMode;
        const fastNavMorph = (orbitNav || centeredNav || (indexOrbit && hoverCanvas)) && hoverCanvas;

        if (orbitNav && wasHovering && !hoverCanvas) {
          for (let i = 0; i < LOGO_N; i++) {
            particles[i].vel.mult(0.2);
          }
        }

        if (centeredNav && wasHovering && !hoverCanvas) {
          for (let i = 0; i < LOGO_N; i++) {
            particles[i].vel.mult(0.35);
          }
        }

        if (hoverCanvas && !wasHovering) {
          if (!orbitNav && !centeredNav && !indexOrbit) scatterBurst();
        }
        wasHovering = hoverCanvas;

        if (
          hoverCanvas &&
          indexOrbit &&
          hb > 0.08 &&
          !navTextTargetsCentered.length
        ) {
          rebuildIndexCenteredNavTargets();
        }

        if (fastNavMorph) {
          navMorphBlend = indexOrbit && hb > 0.82 ? 1 : hb;
          if (indexOrbit && navTextTargetsCentered.length) {
            setNavHomesBlended(hb);
          } else {
            for (let i = 0; i < LOGO_N; i++) {
              particles[i].home.set(navTextTargets[i]);
            }
          }
        } else if (!hoverCanvas) {
          navMorphBlend = 0;
          syncHomesToMorph();
          if (indexOrbit) syncOrbitHitBounds(hb, 0);
          if (travelling) {
            const dissolve = Math.sin(hb * Math.PI) * scatterSpeedVal * 0.4;
            for (let i = 0; i < LOGO_N; i++) {
              const ang = (i / LOGO_N) * p.TWO_PI * 1.7 + i * 0.11;
              particles[i].home.x += Math.cos(ang) * dissolve;
              particles[i].home.y += Math.sin(ang) * dissolve;
            }
          }
          tickMorph(dt);
        } else {
          for (let i = 0; i < LOGO_N; i++) {
            particles[i].home.set(navTextTargets[i]);
          }
        }

        applyIndexOrbitHomeOffset();

        p.clear();
        const rgb = themeRgb();
        p.stroke(rgb[0], rgb[1], rgb[2], 0.85 * 255);
        const cx = p.width / 2;
        const cy = p.height / 2;

        for (let i = 0; i < LOGO_N; i++) {
          const q = particles[i];
          if (travelling) {
            q.pos.set(q.home);
            q.vel.set(0, 0);
          } else if (fastNavMorph) {
            const speedMul = NAV_MORPH_SPEED / 0.16;
            const useHeaderNav =
              centeredNav && !indexOrbit;
            const attr =
              (useHeaderNav ? ATTR_NAV_CENTERED : ATTR_NAV_ORBIT) * speedMul;
            const damp = useHeaderNav ? DAMP_NAV_CENTERED : DAMP_NAV_ORBIT;
            const ax = p5.Vector.sub(q.home, q.pos).mult(attr);
            q.vel.add(ax);
            q.vel.mult(damp);
          } else if (hoverCanvas) {
            const ax = p5.Vector.sub(q.home, q.pos).mult(ATTR_NAV_TEXT);
            q.vel.add(ax);
            q.vel.mult(DAMP_HOVER);
          } else {
            q.pos.set(q.home);
            q.vel.set(0, 0);
          }
          q.pos.add(q.vel);

          let ptW = LOGO_PARTICLE_SIZE;
          if (
            fastNavMorph &&
            orbitHoverZone >= 0 &&
            particleZoneAt(i, hb) === orbitHoverZone &&
            particleZoneAt(i, hb) < 3
          ) {
            ptW = LOGO_PARTICLE_SIZE * (1.24 + NAV_HIGHLIGHT_MORPH * 1.312);
          }
          p.strokeWeight(ptW);
          p.point(q.pos.x + cx, q.pos.y + cy);
        }

        if (orbitNav && !hoverCanvas && orbitMorphRelaxFrames > 0) {
          orbitMorphRelaxFrames -= dt;
        }

        if ((orbitNav || indexOrbit) && p.canvas) {
          let showPointer = false;
          if (hoverCanvas) {
            showPointer = true;
          } else if (p.mouseX >= 0 && p.mouseX <= p.width && p.mouseY >= 0 && p.mouseY <= p.height) {
            const lx = p.mouseX - p.width * 0.5;
            const ly = p.mouseY - p.height * 0.5;
            showPointer = orbitPointerNearLogo(lx, ly);
          }
          p.canvas.style.cursor = showPointer ? 'pointer' : '';
        }
      };
    };
  }

  hosts.forEach((mountEl) => {
    new p5(createSketchForMount(mountEl), mountEl);
  });

  window.__metanoiaRefreshParticleNav = function refreshParticleNav() {
    navSyncCallbacks.forEach((fn) => {
      try {
        fn();
      } catch (e) {
        console.warn('[particle-nav] refresh failed', e);
      }
    });
  };
})();
