import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { pixelLine } from './pixelFont.js';

// Header logo made of particles. At rest it morphs through the v3 shapes;
// when the pointer comes near, the same particles fly apart into the section
// names, and the hovered name lights up and can be clicked.
// Idea carried over from the old static site (v3, particle-logo-header.js),
// rewritten without p5 on a plain 2D canvas with the same shapes and timing.

// Same shapes, order and timing as v3 (particle-logo-header.js + particle-settings.js).
const SHAPES = Array.from(
  { length: 9 },
  (_, i) => `${import.meta.env.BASE_URL}assets/logo-particle/shape-${i + 1}.png`,
);
const COUNT = 2000;
const HEIGHT = 120;
// v3 size was (56 * 248) / 560; enlarged 2x for the pixel logo.
const SHAPE_RADIUS = ((56 * 248) / 560) * 2;
const HOLD_FRAMES = 90;
const TRANS_FRAMES = 36;
const FRAME_MS = 1000 / 60;
const POINT_SIZE = 1.25;
const ATTR_NAV = 0.17;
const DAMP_NAV = 0.7;
// Return spring after the pointer leaves (v3 ATTR/DAMP_MORPH_ORBIT_RETURN).
const ATTR_RETURN = 0.05;
const DAMP_RETURN = 0.74;
const SETTLED = 0.4;
// Give up waiting for the last stragglers after this long.
const RETURN_MAX_MS = 1800;
// The yo-yo outline is drawn thinner than in the SVG file.
const OUTLINE_SCALE = 0.35;
const OUTLINE_ALPHA = 0.6;
const HIGHLIGHT = 1.24 + 0.55 * 1.312;
const NAV_FONT = '300 24px "Helvetica Neue", Helvetica, Arial, sans-serif';
const NAV_TRACKING = 4;
const SEPARATOR = '   ·   ';

export function shuffle(list) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Points of the lit pixels of whatever `draw` paints, centred on (0, 0).
function sample(width, height, step, draw) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#fff';
  const extra = draw(ctx) || {};
  const data = ctx.getImageData(0, 0, width, height).data;
  const points = [];
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      if (data[4 * (x + y * width) + 3] > 120) points.push({ x: x - width / 2, y: y - height / 2 });
    }
  }
  return { points, ...extra };
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

// v3 sampleForeground: decide whether the figure is dark on light or light on
// dark, take those pixels, centre them and scale to SHAPE_RADIUS.
function imagePoints(img) {
  const w = Math.min(400, img.width);
  const h = Math.max(1, Math.round((img.height * w) / img.width));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  const px = ctx.getImageData(0, 0, w, h).data;
  const step = w * h > 700000 ? 2 : 1;
  const bright = (x, y) => {
    const i = 4 * (x + y * w);
    return (px[i] + px[i + 1] + px[i + 2]) / 3;
  };
  let sum = 0;
  let n = 0;
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      sum += bright(x, y);
      n += 1;
    }
  }
  const fgDark = (n ? sum / n : 128) >= 128;
  let pts = [];
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const b = bright(x, y);
      if (fgDark ? b < 128 : b > 128) pts.push({ x: x - w / 2, y: y - h / 2 });
    }
  }
  if (!pts.length) {
    pts = Array.from({ length: 120 }, () => ({ x: Math.random() * 32 - 16, y: Math.random() * 32 - 16 }));
  }
  const box = (list) => list.reduce(
    (b, q) => ({ minX: Math.min(b.minX, q.x), maxX: Math.max(b.maxX, q.x), minY: Math.min(b.minY, q.y), maxY: Math.max(b.maxY, q.y) }),
    { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity },
  );
  let b = box(pts);
  const cx = (b.minX + b.maxX) / 2;
  const cy = (b.minY + b.maxY) / 2;
  pts = pts.map((q) => ({ x: q.x - cx, y: q.y - cy }));
  b = box(pts);
  const half = Math.max(1e-4, b.maxX - b.minX, b.maxY - b.minY) / 2;
  const k = SHAPE_RADIUS / half;
  return pts.map((q) => ({ x: q.x * k, y: q.y * k }));
}

// The yo-yo logo as vectors: the body path morphs exactly like the SVG's own
// <animate> (same keyframes, keyTimes, keySplines and duration); the other
// shapes (cross bars, the mark) stay as they are. Coordinates are scaled so
// the body spans 2 * SHAPE_RADIUS and is centred on (0, 0).
const NUMBER = /-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/gi;

function cubicEase(x1, y1, x2, y2) {
  const at = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  return (x) => {
    let lo = 0;
    let hi = 1;
    for (let k = 0; k < 24; k += 1) {
      const mid = (lo + hi) / 2;
      if (at(x1, x2, mid) < x) lo = mid;
      else hi = mid;
    }
    return at(y1, y2, (lo + hi) / 2);
  };
}

// End points of a path made of straight segments (M, L, H, V and their
// relative forms); enough for the cross bars.
function pathPoints(d) {
  const out = [];
  let x = 0;
  let y = 0;
  for (const [, cmd, args] of d.matchAll(/([MLHVZmlhvz])([^MLHVZmlhvz]*)/g)) {
    const n = (args.match(NUMBER) || []).map(Number);
    const rel = cmd === cmd.toLowerCase();
    const c = cmd.toUpperCase();
    if (c === 'H') n.forEach((v) => { x = rel ? x + v : v; out.push({ x, y }); });
    else if (c === 'V') n.forEach((v) => { y = rel ? y + v : v; out.push({ x, y }); });
    else if (c === 'M' || c === 'L') {
      for (let k = 0; k + 1 < n.length; k += 2) {
        x = rel ? x + n[k] : n[k];
        y = rel ? y + n[k + 1] : n[k + 1];
        out.push({ x, y });
      }
    }
  }
  return out;
}

async function loadVectorLogo(url) {
  const text = await fetch(url).then((r) => r.text());
  const svg = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement;
  const anim = svg.querySelector('animate[attributeName="d"]');
  const body = anim ? anim.parentElement : svg.querySelector('path');
  const values = anim
    ? anim.getAttribute('values').split(';').map((v) => v.trim())
    : [body.getAttribute('d')];
  const nums = values.map((v) => v.match(NUMBER).map(Number));
  const glue = values[0].split(NUMBER);
  const n = values.length;
  const keyTimes = anim?.getAttribute('keyTimes')
    ? anim.getAttribute('keyTimes').split(';').map(Number)
    : values.map((_, k) => k / Math.max(1, n - 1));
  const eases = (anim?.getAttribute('keySplines') || '')
    .split(';')
    .filter(Boolean)
    .map((sp) => cubicEase(...sp.trim().split(/[\s,]+/).map(Number)));
  const dur = anim ? parseFloat(anim.getAttribute('dur')) * (/ms$/.test(anim.getAttribute('dur')) ? 1 : 1000) : 1;

  // Body extent over all keyframes, so the logo does not jump while it morphs.
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const list of nums) {
    for (let k = 0; k + 1 < list.length; k += 2) {
      minX = Math.min(minX, list[k]);
      maxX = Math.max(maxX, list[k]);
      minY = Math.min(minY, list[k + 1]);
      maxY = Math.max(maxY, list[k + 1]);
    }
  }
  const center = { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
  const scale = (2 * SHAPE_RADIUS) / Math.max(maxX - minX, maxY - minY);
  const strokeOf = (el) => Number(el.getAttribute('stroke-width') || el.parentElement?.getAttribute('stroke-width') || 1);

  const extras = [...svg.querySelectorAll('path, circle')]
    .filter((el) => el !== body)
    .map((el) => {
      const mark = Boolean(el.closest('g'));
      const path = new Path2D();
      if (el.tagName === 'circle') {
        const cx = Number(el.getAttribute('cx'));
        const cy = Number(el.getAttribute('cy'));
        const r = Number(el.getAttribute('r'));
        path.moveTo(cx + r, cy);
        path.arc(cx, cy, r, 0, Math.PI * 2);
      } else {
        path.addPath(new Path2D(el.getAttribute('d')));
      }
      return {
        path,
        width: strokeOf(el),
        mark,
        cap: el.closest('[stroke-linecap]')?.getAttribute('stroke-linecap') || 'butt',
        points: el.tagName === 'path' ? pathPoints(el.getAttribute('d')) : [],
      };
    });

  // The bearing: the box the cross bars span between the two halves.
  const bars = extras.filter((ex) => !ex.mark).flatMap((ex) => ex.points);
  const bearing = bars.length >= 2
    ? (() => {
        const xs = bars.map((q) => q.x);
        const ys = bars.map((q) => q.y);
        const x0 = Math.min(...xs);
        const y0 = Math.min(...ys);
        return { x: x0, y: y0, w: Math.max(...xs) - x0, h: Math.max(...ys) - y0 };
      })()
    : null;

  function bodyAt(ms) {
    if (n === 1) return new Path2D(values[0]);
    const p = ((ms % dur) + dur) % dur / dur;
    let k = 0;
    while (k < n - 2 && p >= keyTimes[k + 1]) k += 1;
    const span = keyTimes[k + 1] - keyTimes[k] || 1;
    const u = Math.min(1, Math.max(0, (p - keyTimes[k]) / span));
    const e = eases[k] ? eases[k](u) : u;
    const a = nums[k];
    const b = nums[k + 1];
    let d = glue[0];
    for (let j = 0; j < a.length; j += 1) d += (a[j] + (b[j] - a[j]) * e).toFixed(2) + glue[j + 1];
    return new Path2D(d);
  }

  return { bodyAt, bearing, bodyWidth: strokeOf(body), extras, center, scale, box: { minX, maxX, minY, maxY } };
}

// v3 pickTargets: COUNT distinct random points, or random repeats if too few.
export function pickTargets(pool, count) {
  if (pool.length >= count) return shuffle(pool.slice()).slice(0, count);
  return Array.from({ length: count }, () => pool[Math.floor(Math.random() * pool.length)]);
}

// Section names in one line; returns points tagged with the section index
// and each word's horizontal span for hit testing.
export function navPoints(labels, font = NAV_FONT, tracking = NAV_TRACKING) {
  const width = 1200;
  const height = 60;
  return sample(width, height, 2, (ctx) => {
    ctx.font = font;
    ctx.letterSpacing = `${tracking}px`;
    ctx.textBaseline = 'middle';
    const words = labels.map((l) => l.toUpperCase());
    const sep = ctx.measureText(SEPARATOR).width;
    const widths = words.map((w) => ctx.measureText(w).width);
    const total = widths.reduce((a, b) => a + b, 0) + sep * (words.length - 1);
    let x = (width - total) / 2;
    const spans = words.map((w, i) => {
      ctx.fillText(w, x, height / 2);
      const span = { from: x - width / 2, to: x + widths[i] - width / 2 };
      x += widths[i] + sep;
      return span;
    });
    const dot = ctx.measureText('·').width;
    x = (width - total) / 2;
    for (let i = 0; i < words.length - 1; i += 1) {
      x += widths[i];
      ctx.fillText('·', x + sep / 2 - dot / 2, height / 2);
      x += sep;
    }
    return { spans };
  });
}

export function zoneOf(x, spans) {
  for (let i = 0; i < spans.length; i += 1) {
    if (x >= spans[i].from - 10 && x <= spans[i].to + 10) return i;
  }
  return -1;
}

// Menu set in pixel particles. Hovering the logo turns it into the sections
// as pixel text; hovering or clicking a section lights its pages up in a
// column below it, pixel by pixel like bulbs (no particles fly there).
const CELL = 3;
const SUB_CELL = 2;
const COLUMN_GAP = 18;
const ROW_GAP = 10;
const ORIGIN_Y = HEIGHT / 2;
// Grid step of the pixelated logo, in px.
const LOGO_CELL = 3;
// Radians per ms of the logo's twinkle.
const TWINKLE_SPEED = 0.004;
// Below this sine value a pixel is off (about 20% of the time).
const TWINKLE_OFF = -0.8;
// The yo-yo's pixels stay lit; its blinking was too busy for a header.
const LOGO_TWINKLE = false;
// One grey for every name that is not lit.
const GREY = 0.18;
const BULB_ROW_MS = 60;
const BULB_FADE_MS = 90;

function layoutMenu(sections, width) {
  const words = sections.map((s) => s.label);
  let cell = CELL;
  let line = pixelLine(words, cell);
  if (line.width > width - 24) {
    cell = SUB_CELL;
    line = pixelLine(words, cell);
  }
  const subH = 7 * SUB_CELL;
  const columns = sections.map((sec, k) => {
    const rows = sec.pages.map((p) => pixelLine([p.label], SUB_CELL));
    const colWidth = Math.max(...rows.map((r) => r.width));
    const x0 = Math.min(line.spans[k].from, width / 2 - colWidth - 8);
    const cells = [];
    const boxes = rows.map((r, j) => {
      const cy = line.height / 2 + COLUMN_GAP + j * (subH + ROW_GAP) + subH / 2;
      r.cells.forEach((c) =>
        cells.push({
          x: c.x + r.width / 2 + x0,
          y: c.y + cy,
          zone: j,
          delay: j * BULB_ROW_MS,
        }),
      );
      return { left: x0, right: x0 + r.width, top: cy - subH / 2, bottom: cy + subH / 2 };
    });
    const bottom = boxes.length ? boxes[boxes.length - 1].bottom : line.height / 2;
    const right = Math.max(...boxes.map((b) => b.right));
    const top = boxes.length ? boxes[0].top : bottom;
    return { cells, boxes, bottom, box: { left: x0, right, top, bottom } };
  });
  return { line, cell, columns };
}

// Enough particles to fill every pixel of the sections line.
function particleCount(sections) {
  return Math.max(COUNT, pixelLine(sections.map((s) => s.label), 1).cells.length);
}

// With `logo` (an animated SVG) the header draws that logo: its outline and
// mark as solid vectors, morphing as in the file, and its inside filled with
// on/off pixels. On hover those pixels become the particles of the menu.
export default function ParticleNav({ sections, current, currentPath = '', nested = false, logo = null }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const navigate = useNavigate();
  const stateRef = useRef({ hover: false, zone: -1, sub: -1, open: -1, openedAt: 0, current: -1, path: '' });

  stateRef.current.current = sections.findIndex((s) => s.id === current);
  stateRef.current.path = currentPath;

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return undefined;
    const ctx = canvas.getContext('2d');
    const state = stateRef.current;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const N = particleCount(sections);

    let menu = null;
    let shapes = [];
    let alive = true;
    let width = 0;
    let height = HEIGHT;
    let dpr = 1;

    function sizeCanvas(h) {
      height = h;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    }
    // Tell the page where the logo's centre is, so the settings dots can sit level with it.
    function placeLogoY() {
      const top = wrap.getBoundingClientRect().top + window.scrollY;
      document.documentElement.style.setProperty('--logo-y', `${Math.round(top + ORIGIN_Y)}px`);
    }
    function resize() {
      placeLogoY();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      width = wrap.clientWidth;
      menu = layoutMenu(sections, width);
      sizeCanvas(HEIGHT);
    }
    resize();

    // Target cell of particle i in the current menu state.
    // Particles only ever form the sections line, so they stay put while columns change.
    function slot(i) {
      const line = menu.line.cells;
      return { ...line[i % line.length], size: menu.cell };
    }

    const particles = Array.from({ length: N }, () => ({ x: 0, y: 0, vx: 0, vy: 0, hx: 0, hy: 0 }));
    let shapeIndex = 0;
    let morphFrame = 0;
    let wasHover = false;
    let returning = false;
    let returnedAt = 0;
    let last = performance.now();
    let raf = 0;

    // Vector logo state: the body path now, and the grid cells inside it.
    let vlogo = null;
    let morphMs = 0;
    let body = null;
    let homes = [];
    const probe = document.createElement('canvas').getContext('2d');
    function updateBody() {
      // The two halves and the bearing between them, filled as one shape.
      body = new Path2D();
      body.addPath(vlogo.bodyAt(morphMs));
      const b = vlogo.bearing;
      if (b) body.rect(b.x, b.y, b.w, b.h);
      const { scale, center, box } = vlogo;
      const x0 = Math.floor(((box.minX - center.x) * scale) / LOGO_CELL);
      const x1 = Math.ceil(((box.maxX - center.x) * scale) / LOGO_CELL);
      const y0 = Math.floor(((box.minY - center.y) * scale) / LOGO_CELL);
      const y1 = Math.ceil(((box.maxY - center.y) * scale) / LOGO_CELL);
      homes = [];
      for (let gy = y0; gy <= y1; gy += 1) {
        for (let gx = x0; gx <= x1; gx += 1) {
          const ux = (gx * LOGO_CELL) / scale + center.x;
          const uy = (gy * LOGO_CELL) / scale + center.y;
          if (probe.isPointInPath(body, ux, uy)) homes.push({ x: gx * LOGO_CELL, y: gy * LOGO_CELL, gx, gy });
        }
      }
      if (!homes.length) homes.push({ x: 0, y: 0, gx: 0, gy: 0 });
      // Edge cells (a side neighbour is outside the shape) keep the silhouette lit.
      const inside = new Set(homes.map((c) => `${c.gx},${c.gy}`));
      for (const c of homes) {
        c.edge = !(
          inside.has(`${c.gx - 1},${c.gy}`) &&
          inside.has(`${c.gx + 1},${c.gy}`) &&
          inside.has(`${c.gx},${c.gy - 1}`) &&
          inside.has(`${c.gx},${c.gy + 1}`)
        );
      }
    }
    function drawVector(withBody) {
      const { scale, center } = vlogo;
      ctx.save();
      ctx.globalAlpha = 1;
      ctx.scale(scale, scale);
      ctx.translate(-center.x, -center.y);
      ctx.strokeStyle = ctx.fillStyle;
      ctx.lineJoin = 'round';
      if (withBody) {
        // The outline matches the grey of the pixels inside; the mark stays solid.
        ctx.globalAlpha = OUTLINE_ALPHA;
        ctx.lineWidth = vlogo.bodyWidth * OUTLINE_SCALE;
        ctx.stroke(body);
      }
      for (const ex of vlogo.extras) {
        if (!withBody && !ex.mark) continue;
        ctx.lineWidth = ex.mark ? ex.width : ex.width * OUTLINE_SCALE;
        ctx.globalAlpha = ex.mark ? 1 : OUTLINE_ALPHA;
        ctx.lineCap = ex.cap;
        ctx.stroke(ex.path);
      }
      ctx.restore();
    }

    // v3 logoHomeAt: hold a shape, then smoothstep each particle to its slot in the next one.
    function logoHome(i) {
      if (vlogo) return homes[i % homes.length];
      const a = shapes[shapeIndex % shapes.length][i];
      if (morphFrame < HOLD_FRAMES) return a;
      const t = Math.min(1, Math.max(0, (morphFrame - HOLD_FRAMES) / Math.max(1, TRANS_FRAMES - 1)));
      const tt = t * t * (3 - 2 * t);
      const b = shapes[(shapeIndex + 1) % shapes.length][i];
      return { x: a.x + (b.x - a.x) * tt, y: a.y + (b.y - a.y) * tt };
    }

    function glow(sl) {
      if (sl.zone < 0) return GREY;
      if (nested && state.open >= 0) return sl.zone === state.open ? 1 : GREY;
      return sl.zone === state.zone ? 1 : GREY;
    }

    // The open column: its pixels switch on one by one, row after row, with a
    // short bulb-like flash, and stay in place.
    function drawColumn(now) {
      const col = menu.columns[state.open];
      const t = now - state.openedAt;
      for (const c of col.cells) {
        const on = reduce ? 1 : Math.max(0, Math.min(1, (t - c.delay) / BULB_FADE_MS));
        if (on <= 0) continue;
        const level = c.zone === state.sub ? 1 : GREY;
        const flash = on < 1 ? 1 : level;
        ctx.globalAlpha = flash * on;
        const sz = SUB_CELL - 0.4;
        ctx.fillRect(c.x - sz / 2, c.y - sz / 2, sz, sz);
      }
      ctx.globalAlpha = 1;
    }

    function frame(now) {
      const dt = Math.min((now - last) / FRAME_MS, 2.5);
      last = now;
      const hover = state.hover;

      if (wasHover && !hover) {
        for (const q of particles) {
          q.vx *= 0.35;
          q.vy *= 0.35;
        }
        returning = !reduce;
        returnedAt = now;
      }
      if (hover) returning = false;
      wasHover = hover;

      // The canvas grows downwards over the page while a column is open.
      const want = nested && hover && state.open >= 0
        ? Math.ceil(ORIGIN_Y + menu.columns[state.open].bottom + 24)
        : HEIGHT;
      if (want !== height && (want > height || !returning)) sizeCanvas(want);

      // The logo holds still while the pixels fly back, so each one has a
      // fixed cell to land in; then it carries on morphing.
      if (vlogo && !hover && !returning) {
        if (!reduce) morphMs += dt * FRAME_MS;
        updateBody();
      }
      const slots = hover ? particles.map((_, i) => slot(i)) : null;
      particles.forEach((q, i) => {
        const h = hover ? slots[i] : logoHome(i);
        q.hx = h.x;
        q.hy = h.y;
      });
      if (!vlogo && !hover && !reduce) {
        morphFrame += dt;
        if (morphFrame >= HOLD_FRAMES + TRANS_FRAMES) {
          morphFrame = 0;
          shapeIndex = (shapeIndex + 1) % shapes.length;
        }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.translate(Math.round(width / 2), ORIGIN_Y);
      // While the menu is open the page fades out behind it (CSS on .is-open).
      wrap.classList.toggle('is-open', hover);
      ctx.fillStyle = getComputedStyle(canvas).color;

      let spread = 0;
      const lit = new Set();
      const still = vlogo && !hover && !returning;
      if (still) {
        // At rest: on/off pixels inside, clipped to the body so none stick out
        // past the outline, then the outline and the mark on top.
        ctx.save();
        ctx.scale(vlogo.scale, vlogo.scale);
        ctx.translate(-vlogo.center.x, -vlogo.center.y);
        ctx.clip(body);
        ctx.translate(vlogo.center.x, vlogo.center.y);
        ctx.scale(1 / vlogo.scale, 1 / vlogo.scale);
        for (const c of homes) {
          const hash = Math.abs((c.gx * 73856093) ^ (c.gy * 19349663));
          const speed = TWINKLE_SPEED * (0.6 + (hash % 100) / 125);
          if (LOGO_TWINKLE && !reduce && !c.edge && Math.sin(now * speed + (hash % 1000)) <= TWINKLE_OFF) continue;
          const sz = LOGO_CELL - 0.5;
          ctx.fillRect(c.x - LOGO_CELL / 2, c.y - LOGO_CELL / 2, sz, sz);
        }
        ctx.restore();
        drawVector(false);
      }
      particles.forEach((q, i) => {
        if (hover && !reduce) {
          q.vx = (q.vx + (q.hx - q.x) * ATTR_NAV) * DAMP_NAV;
          q.vy = (q.vy + (q.hy - q.y) * ATTR_NAV) * DAMP_NAV;
          q.x += q.vx;
          q.y += q.vy;
        } else if (returning) {
          q.vx = (q.vx + (q.hx - q.x) * ATTR_RETURN) * DAMP_RETURN;
          q.vy = (q.vy + (q.hy - q.y) * ATTR_RETURN) * DAMP_RETURN;
          q.x += q.vx;
          q.y += q.vy;
          spread = Math.max(spread, Math.abs(q.hx - q.x) + Math.abs(q.hy - q.y));
        } else {
          q.x = q.hx;
          q.y = q.hy;
          q.vx = 0;
          q.vy = 0;
        }
        if (still) return;
        if (hover) {
          // Pixelise: the closer a particle is to its cell, the more it
          // becomes that cell, a square snapped to the grid.
          const sl = slots[i];
          const d = Math.abs(q.hx - q.x) + Math.abs(q.hy - q.y);
          const t = reduce ? 1 : Math.max(0, Math.min(1, 1 - d / 14));
          ctx.globalAlpha = glow(sl);
          if (t > 0.85) {
            // Several particles share a cell: draw each cell once, or the
            // greys stack up and the dim names look bright.
            const key = `${q.hx},${q.hy}`;
            if (!lit.has(key)) {
              lit.add(key);
              const s = sl.size - 0.5;
              ctx.fillRect(q.hx - s / 2, q.hy - s / 2, s, s);
            }
          } else {
            const s = POINT_SIZE + (sl.size - POINT_SIZE) * t;
            ctx.fillRect(q.x - s / 2, q.y - s / 2, s, s);
          }
        } else {
          // Pixel logo: each particle lights the grid cell it is in, once.
          const gx = Math.round(q.x / LOGO_CELL);
          const gy = Math.round(q.y / LOGO_CELL);
          const key = gx * 10000 + gy;
          if (!lit.has(key)) {
            lit.add(key);
            // Twinkle: each cell is on or off, never in between; it blinks off
            // for a short part of its own cycle, so the logo flickers at rest.
            const hash = Math.abs((gx * 73856093) ^ (gy * 19349663));
            const speed = TWINKLE_SPEED * (0.6 + (hash % 100) / 125);
            // Pixels flying back into the vector logo stay lit.
            const on = reduce || Boolean(vlogo) || Math.sin(now * speed + (hash % 1000)) > TWINKLE_OFF;
            ctx.globalAlpha = on ? 1 : 0;
            const sz = LOGO_CELL - 0.5;
            ctx.fillRect(gx * LOGO_CELL - LOGO_CELL / 2, gy * LOGO_CELL - LOGO_CELL / 2, sz, sz);
          }
        }
      });
      ctx.globalAlpha = 1;
      // The mark is never made of particles: it stays solid while they fly back.
      if (vlogo && returning) drawVector(false);
      if (nested && hover && state.open >= 0) drawColumn(now);
      if (returning && (spread < SETTLED || now - returnedAt > RETURN_MAX_MS)) {
        returning = false;
        if (height !== HEIGHT) sizeCanvas(HEIGHT);
      }
      raf = requestAnimationFrame(frame);
    }

    if (logo) {
      loadVectorLogo(logo)
        .then((v) => {
          if (!alive) return;
          vlogo = v;
          updateBody();
          particles.forEach((q, i) => {
            q.x = homes[i % homes.length].x;
            q.y = homes[i % homes.length].y;
          });
          raf = requestAnimationFrame(frame);
        })
        .catch(() => {});
    } else {
      Promise.all(SHAPES.map((src) => loadImage(src).catch(() => null))).then((imgs) => {
        if (!alive) return;
        shapes = imgs.filter(Boolean).map((img) => pickTargets(imagePoints(img), N));
        if (!shapes.length) return;
        raf = requestAnimationFrame(frame);
      });
    }

    function local(e) {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left - Math.round(r.width / 2), y: e.clientY - r.top - ORIGIN_Y };
    }

    // What is under the pointer: a section word, a page in the open column, or nothing.
    function hit(e) {
      const { x, y } = local(e);
      const { line } = menu;
      if (Math.abs(y) <= line.height / 2 + 8) {
        const k = line.spans.findIndex((sp) => x >= sp.from - 6 && x <= sp.to + 6);
        return { kind: 'section', index: k };
      }
      if (nested && state.open >= 0) {
        const j = menu.columns[state.open].boxes.findIndex(
          (b) => x >= b.left - 10 && x <= b.right + 24 && y >= b.top - ROW_GAP / 2 && y <= b.bottom + ROW_GAP / 2,
        );
        if (j >= 0) return { kind: 'page', index: j };
      }
      return { kind: 'none', index: -1 };
    }

    let pointerType = 'mouse';
    function openColumn(k) {
      if (state.open === k) return;
      state.open = k;
      state.sub = -1;
      state.openedAt = performance.now();
    }
    function close() {
      state.hover = false;
      state.zone = -1;
      state.sub = -1;
      state.open = -1;
    }
    function onDown(e) {
      pointerType = e.pointerType || 'mouse';
    }
    function onMove(e) {
      if ((e.pointerType || 'mouse') !== 'mouse') return;
      state.hover = true;
      const h = hit(e);
      state.zone = h.kind === 'section' ? h.index : -1;
      state.sub = h.kind === 'page' ? h.index : -1;
      if (nested && h.kind === 'section' && h.index >= 0 && h.index !== state.open) {
        openColumn(h.index);
      } else if (h.kind !== 'section') {
        }
      canvas.style.cursor = h.index >= 0 ? 'pointer' : 'default';
    }
    function onLeave(e) {
      if ((e.pointerType || 'mouse') === 'mouse') close();
    }
    function onClick(e) {
      if (!state.hover) {
        // Touch: the first tap opens the names.
        state.hover = true;
        return;
      }
      const h = hit(e);
      if (h.kind === 'page') {
        const page = sections[state.open].pages[h.index];
        close();
        navigate(page.path);
        return;
      }
      if (h.kind === 'section' && h.index >= 0) {
        if (nested) {
          // Click (or tap) on a section opens its column.
          openColumn(h.index);
          state.zone = h.index;
          return;
        }
        navigate(sections[h.index].pages[0].path);
        return;
      }
      if (pointerType !== 'mouse') close();
    }
    function onOutside(e) {
      if (!wrap.contains(e.target)) close();
    }
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('click', onClick);
    document.addEventListener('pointerdown', onOutside);
    window.addEventListener('resize', resize);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('click', onClick);
      document.removeEventListener('pointerdown', onOutside);
      window.removeEventListener('resize', resize);
      document.documentElement.style.removeProperty('--logo-y');
    };
  }, [sections, navigate, nested, logo]);

  const go = (path) => (e) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <div className="particle-nav" ref={wrapRef}>
      <div className="particle-nav-dim" aria-hidden="true" />
      <canvas ref={canvasRef} aria-hidden="true" />
      {/* Real links for keyboard and screen readers; visible on focus. */}
      <nav className="particle-nav-links" aria-label="Sections">
        {sections.map((s) => (
          <a
            key={s.id}
            href={s.pages[0].path}
            aria-current={s.id === current ? 'page' : undefined}
            onClick={go(s.pages[0].path)}
          >
            {s.label}
          </a>
        ))}
        {nested
          ? sections
              .find((s) => s.id === current)
              ?.pages.map((p) => (
                <a
                  key={p.path}
                  href={p.path}
                  aria-current={p.path === currentPath ? 'page' : undefined}
                  onClick={go(p.path)}
                >
                  {p.label}
                </a>
              ))
          : null}
      </nav>
    </div>
  );
}
