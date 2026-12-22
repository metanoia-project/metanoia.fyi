// Licensed sprite art for the room (the TINY-HOUSE! Isometric Interiors
// pack). The pack may not be redistributed, so its files are not in the
// repository: they are served from VITE_ROOM_ART_URL, or locally from
// public/vendor/tiny-house/ (ignored by git). When they are missing the room
// falls back to its own drawn floors, walls and furniture.
//
// The pack is drawn at the same exact 2:1 pixel isometry as the room: a
// 64 px floor tile covers 2 x 2 of our tiles at density 2.

const BASE = import.meta.env.VITE_ROOM_ART_URL ?? '/vendor/tiny-house/';

import { pixelCover } from './albums.js';

const cache = new Map(); // path -> sprite, or null when it failed to load
const pending = new Map();

// A path may end in #N: a sheet of animation frames N px wide, of which the
// first is used; #N@I picks frame I. A path from / is one of our own pieces (public/assets/room),
// served with the site.
export const artUrl = (path) => {
  const p = path.split('#')[0];
  return p.startsWith('/') ? p : BASE + p.split('/').map(encodeURIComponent).join('/');
};

// A loaded sprite: its pixels, size, the box round its opaque pixels and its
// average colour.
export function sprite(path) {
  return cache.get(path) || null;
}

function decode(img, frame, index = 0) {
  const w = frame ? Math.min(frame, img.width) : img.width;
  // A sheet taller than a frame is a grid of square cells, row by row.
  const grid = frame && img.height > frame;
  const h = grid ? frame : img.height;
  const cols = Math.max(1, Math.floor(img.width / w));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (grid) ctx.drawImage(img, -(index % cols) * w, -Math.floor(index / cols) * h);
  else ctx.drawImage(img, -index * w, 0);
  const { data } = ctx.getImageData(0, 0, w, h);
  let x0 = w;
  let y0 = h;
  let x1 = -1;
  let y1 = -1;
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const k = (y * w + x) * 4;
      if (data[k + 3] < 128) continue;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
      r += data[k];
      g += data[k + 1];
      b += data[k + 2];
      n += 1;
    }
  }
  const hex = (v) => Math.round(v / Math.max(1, n)).toString(16).padStart(2, '0');
  // The front corner: the middle of the lowest row of pixels. From it the
  // piece reaches w tiles to the left and d to the right (16 px a tile).
  let f0 = -1;
  let f1 = -1;
  for (let x = 0; x < w; x += 1) {
    if (data[(y1 * w + x) * 4 + 3] < 128) continue;
    if (f0 < 0) f0 = x;
    f1 = x;
  }
  const front = (f0 + f1 + 1) / 2;
  const fw = Math.max(1, Math.round((front - x0) / 16));
  const fd = Math.max(1, Math.round((x1 + 1 - front) / 16));
  // Which wall a hanging piece is drawn for: its top edge rises towards
  // the back corner.
  const topAt = (x) => {
    for (let y = 0; y < h; y += 1) if (data[(y * w + x) * 4 + 3] >= 128) return y;
    return h;
  };
  // Fit a line through the top edge over the middle of the piece (sills,
  // posts and shadows at the ends would mislead a two-point test). On the
  // screen the left wall's top falls to the left, the right wall's to the
  // right; the drawn slope is half a pixel down for one across.
  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let sxy = 0;
  let cnt = 0;
  const from = Math.round(x0 + (x1 - x0) * 0.2);
  const to = Math.round(x1 - (x1 - x0) * 0.2);
  for (let x = from; x <= to; x += 1) {
    const t = topAt(x);
    if (t >= h) continue;
    sx += x;
    sy += t;
    sxx += x * x;
    sxy += x * t;
    cnt += 1;
  }
  const den = cnt * sxx - sx * sx;
  const slope = cnt > 2 && den ? (cnt * sxy - sx * sy) / den : 0;
  const faces = slope < -0.2 ? 'left' : slope > 0.2 ? 'right' : null;
  return { w, h, data, x0, y0, x1, y1, fw, fd, faces, avg: `#${hex(r)}${hex(g)}${hex(b)}` };
}

function loadOne(path) {
  if (cache.has(path)) return Promise.resolve(cache.get(path));
  if (pending.has(path)) return pending.get(path);
  if (path.startsWith('spine:')) {
    // spine:<#hex>:<path>: the picture repainted in that colour.
    const [, hex, src] = /^spine:(#[0-9A-Fa-f]{6}):(.+)$/.exec(path) || [];
    const p = (src ? loadOne(src) : Promise.resolve(null)).then((s) => {
      const t = s ? tinted(s, hex, bodyLum(s)) : null;
      cache.set(path, t);
      return t;
    });
    pending.set(path, p);
    return p;
  }
  if (path.startsWith('cover:')) {
    const p = coverRecord(path).then((s) => (cache.set(path, s), s));
    pending.set(path, p);
    return p;
  }
  const p = new Promise((resolve) => {
    const img = new Image();
    // Art from another host (R2 in production) must allow reading its pixels.
    if (/^https?:/.test(artUrl(path.split('#')[0]))) img.crossOrigin = 'anonymous';
    img.onload = () => {
      // path#width@index: frame index of a sheet of frames width px wide.
      const [frame, index] = (path.split('#')[1] || '').split('@').map(Number);
      const s = decode(img, frame || 0, index || 0);
      cache.set(path, s);
      resolve(s);
    };
    img.onerror = () => {
      cache.set(path, null);
      resolve(null);
    };
    img.src = artUrl(path);
  });
  pending.set(path, p);
  return p;
}

// A record in the crate wearing its album's cover: `cover:<slot>:<url>`.
// The cover, cut to pixels, is laid on the sleeve's face; its outline and
// top edge stay. The face is the plane v = 2 + slot of the crate's picture
// (scripts/room-art/record-crate.mjs: origin 24, 26; face u 1..8, z 2..19).
export const RECORD_CRATE = '/assets/room/record-crate';
async function coverRecord(path) {
  const m = /^cover:(\d+):(https:\/\/.+)$/.exec(path);
  if (!m) return null;
  const slot = Number(m[1]);
  const [rec, cover] = await Promise.all([loadOne(`${RECORD_CRATE}/record-${slot}.png`), pixelCover(m[2], 10)]);
  if (!rec || !cover) return rec || null;
  const c = document.createElement('canvas');
  c.width = rec.w;
  c.height = rec.h;
  const x = c.getContext('2d');
  const out = x.createImageData(rec.w, rec.h);
  out.data.set(rec.data);
  const vf = 2 + slot;
  const N = 10;
  for (let py = 0; py < rec.h; py += 1)
    for (let px = 0; px < rec.w; px += 1) {
      const k = (py * rec.w + px) * 4;
      if (rec.data[k + 3] < 128) continue;
      const u = (px + 0.5 - 24) / 2 + vf;
      const z = 26 + u + vf - (py + 0.5);
      if (u < 1.6 || u > 7.6 || z < 3 || z > 17.5) continue;
      const cx = Math.min(N - 1, Math.floor(((u - 1.6) / 6) * N));
      const cy = Math.min(N - 1, Math.floor(((17.5 - z) / 14.5) * N));
      const q = (cy * N + cx) * 4;
      for (let ch = 0; ch < 3; ch += 1) out.data[k + ch] = Math.round(cover.data[q + ch] * 0.92);
    }
  x.putImageData(out, 0, 0);
  return decode(c, 0, 0);
}

// Load every sprite; resolves to true when all of them are there.
export async function loadSprites(paths) {
  // (A poured floor has no picture: its path is empty.)
  const got = await Promise.all(paths.filter(Boolean).map(loadOne));
  return got.every(Boolean);
}

// The pack's catalogue (scripts/room-art-manifest.mjs), or null.
let manifest;
export function loadManifest() {
  if (!manifest) {
    manifest = fetch(artUrl('manifest.json'))
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
  }
  return manifest;
}

// Draw a sprite's pixels, cropped to the piece, into a small canvas.
export function paintThumb(canvas, s, flip) {
  if (!canvas || !s || s.x1 < 0) return;
  const w = s.x1 - s.x0 + 1;
  const h = s.y1 - s.y0 + 1;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const out = ctx.createImageData(w, h);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const sx = flip ? s.x1 - x : s.x0 + x;
      const k = ((s.y0 + y) * s.w + sx) * 4;
      const o = (y * w + x) * 4;
      for (let c = 0; c < 4; c += 1) out.data[o + c] = s.data[k + c];
    }
  }
  ctx.putImageData(out, 0, 0);
}

// A pixel of a sprite as [r, g, b] or null where it is clear.
export function texel(s, x, y) {
  if (!s || x < 0 || y < 0 || x >= s.w || y >= s.h) return null;
  const k = (y * s.w + x) * 4;
  if (s.data[k + 3] < 128) return null;
  return [s.data[k], s.data[k + 1], s.data[k + 2]];
}

// Floors and walls of the pack (64 px tiles).
const T = 'Floor_Wall_Tiles_64/';
export const FLOOR_ART = [
  ['wood-light', 'Light wood', 'WoodLight'],
  ['wood-hard', 'Hardwood', 'WoodHard'],
  ['wood-bright', 'Bright wood', 'WoodBright'],
  ['natural', 'Natural', 'Natural'],
  ['traditional', 'Traditional', 'Traditional'],
  ['checker', 'Checker', 'Checkboard'],
  ['white-check', 'White tiles', 'WhiteCheck'],
  ['concrete', 'Concrete', 'Concrete'],
  ['stone', 'Stone', 'Stone'],
  ['old', 'Old', 'Old'],
  ['dark', 'Dark', 'Dark'],
  ['classy-blue', 'Classy blue', 'ClassyBlue'],
  ['classy-red', 'Classy red', 'ClassyRed'],
  ['army', 'Army green', 'ArmyGreen'],
  ['indigo', 'Indigo', 'Indigo'],
  ['love', 'Pink', 'Love'],
].map(([id, name, file]) => ({ id, name, src: `${T}Floor_64_${file}.png` }));
// A poured floor: one even surface, no tiles or seams; its colour is the
// floor tint (or this grey).
FLOOR_ART.unshift({ id: 'poured', name: 'Poured', src: null, poured: '#A8A39A' });

export const WALL_ART = [
  ['bone', 'Bone', 'Bone'],
  ['white', 'White', 'White'],
  ['broken-white', 'Off-white', 'BrokenWhite'],
  ['beige', 'Beige', 'BeigeYellow'],
  ['concrete', 'Concrete', 'Concrete'],
  ['brick', 'Brick', 'Brick'],
  ['wood-light', 'Light wood', 'WoodLight'],
  ['wood-hard', 'Hardwood', 'WoodHard'],
  ['japan', 'Shoji', 'Japan_1'],
  ['sky', 'Sky', 'Sky'],
  ['sea', 'Sea', 'BlueSea'],
  ['army', 'Army green', 'ArmyGreen'],
  ['dark', 'Dark', 'Dark'],
  ['classy-red', 'Classy red', 'ClassyRed'],
  // Japanese walls, three blocks high, bottom to top: plain shoji panels
  // (Japan_1) and lattice windows (Japan_2). They stand in for the pack's
  // Japanese windows, which are too small to hang on our walls.
  ['japan-top', 'Shoji, lattice top', ['Japan_1', 'Japan_1', 'Japan_2']],
  ['japan-high', 'Shoji, high windows', ['Japan_1', 'Japan_2', 'Japan_2']],
  ['japan-lattice', 'Shoji lattice', ['Japan_2', 'Japan_2', 'Japan_2']],
].map(([id, name, file]) => {
  const rows = Array.isArray(file) ? file : [file, file, file];
  const left = rows.map((f) => `${T}Wall_L_64_${f}.png`);
  const right = rows.map((f) => `${T}Wall_R_64_${f}.png`);
  // left/right: the bottom block, for the colour reference; thumb: the top
  // block of the right wall, which faces down-left like every menu picture.
  return { id, name, left: left[0], right: right[0], rowsL: left, rowsR: right, thumb: right[2] };
});

// Every sprite a wall style uses.
export const wallSrcs = (w) => [...new Set([...w.rowsL, ...w.rowsR])];

export const floorArt = (id) => FLOOR_ART.find((f) => f.id === id) || null;
export const wallArt = (id) => WALL_ART.find((f) => f.id === id) || null;

const mod = (a, n) => ((a % n) + n) % n;

// A floor pixel from a floor tile. The pack's tile is a 64 x 32 diamond with
// its top corner at (31.5, 16); it repeats every two of our tiles. X, Y are
// screen pixels from the back corner of the room, U, V the floor coordinates
// and P the floor units in two of our tiles; s scales the art (density / 2).
export function floorTexel(s, X, Y, U, V, P, scale) {
  const Ub = U - mod(U, P);
  const Vb = V - mod(V, P);
  // The pixel may fall just over a diamond's edge: try the neighbours too.
  for (const [du, dv] of [[0, 0], [P, 0], [0, P], [-P, 0], [0, -P]]) {
    const cu = Ub + du;
    const cv = Vb + dv;
    const dx = X - (cu - cv);
    const dy = Y - (cu + cv) / 2;
    const sx = 32 + Math.floor(dx / scale);
    const sy = 16 + Math.floor(dy / scale);
    if (sy < 16 || sy > 47) continue;
    const t = texel(s, sx, sy);
    if (t) return t;
  }
  return null;
}

// A wall pixel from a wall block. A block's face is 32 px along the wall and
// 40 px high; its top edge falls one pixel for every two along. a counts
// screen pixels from the back corner, z pixels up from the floor.
export function wallTexel(s, side, a, z, scale) {
  const along = Math.floor(mod(a, 32 * scale) / scale);
  const up = Math.floor(mod(z, 40 * scale) / scale);
  if (side === 'left') {
    const sx = 47 - along;
    return texel(s, sx, 8 + Math.floor((47 - sx) / 2) + 39 - up);
  }
  const sx = 16 + along;
  return texel(s, sx, 8 + Math.floor((sx - 16) / 2) + 39 - up);
}

// A floor or wall sprite repainted in the member's colour, keeping the
// pack's pattern: every pixel keeps its lightness against ref (the lightness
// the colour stands for), so planks, seams and the darker right wall stay.
const tints = new Map();
const lum = ([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b;
const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

export function tinted(s, hex, ref) {
  if (!s || !/^#[0-9a-fA-F]{6}$/.test(hex || '')) return s;
  const key = `${hex}|${Math.round(ref)}`;
  let byKey = tints.get(s);
  if (!byKey) tints.set(s, (byKey = new Map()));
  if (byKey.has(key)) return byKey.get(key);
  const c = rgbOf(hex);
  const data = new Uint8ClampedArray(s.data);
  for (let k = 0; k < data.length; k += 4) {
    if (data[k + 3] < 128) continue;
    const f = lum([data[k], data[k + 1], data[k + 2]]) / Math.max(1, ref);
    // Darker than the reference: scale down. Lighter: ease towards white
    // instead of clipping, so a light colour keeps its pattern.
    for (let i = 0; i < 3; i += 1) data[k + i] = f <= 1 ? c[i] * f : c[i] + (255 - c[i]) * (1 - 1 / f);
  }
  const out = { ...s, data, avg: hex };
  byKey.set(key, out);
  return out;
}

// The lightness of a piece's main colour (its upholstery, not its legs and
// outline): the upper middle of its pixels' lightness, so a new colour
// lands on the body of the piece rather than washing it out.
const bodies = new WeakMap();
export function bodyLum(s) {
  if (!s) return 128;
  if (bodies.has(s)) return bodies.get(s);
  const all = [];
  for (let k = 0; k < s.data.length; k += 4) if (s.data[k + 3] >= 128) all.push(lum([s.data[k], s.data[k + 1], s.data[k + 2]]));
  all.sort((a, b) => a - b);
  const v = all.length ? all[Math.floor(all.length * 0.7)] : 128;
  bodies.set(s, v);
  return v;
}

// The lightness a sprite's average colour stands for.
export const avgLum = (s) => (s ? lum(rgbOf(s.avg)) : 128);

// A sprite drawn here rather than loaded (the member's avatar): keep it
// under its own name, as if it had been loaded. `anchor` ([x, y], sprite
// pixels) is the point that stands on the piece's place, instead of the
// middle of its lowest row: the seated avatar sits by his hips.
export function putSprite(path, source, anchor = null) {
  const s = decode(source, 0, 0);
  if (anchor) s.anchor = anchor;
  cache.set(path, s);
}

// Shoji walls: the pack puts a post at both sides of every block, which
// reads too busy. We widen the panels to three blocks: the posts stay only
// at the ends of each panel, and the paper, or the lattice of a lattice row
// (Japan_2), runs on between them.
// Columns of a 64 px wall block: the two posts, and a paper column.
const POSTS = { L: [[16, 22], [41, 48]], R: [[15, 22], [41, 47]] };
const PAPER_X = 30;
const shoji = new Map();
function shojiBlock(path, paperPath, side, keepLow, keepHigh) {
  const key = `${path}|${keepLow}|${keepHigh}`;
  if (shoji.has(key)) return shoji.get(key);
  const s = sprite(path);
  const paper = sprite(paperPath);
  if (!s || !paper) return s;
  const data = new Uint8ClampedArray(s.data);
  const slope = side === 'L' ? 1 : -1; // the wall rises to the right (L) or falls (R)
  const [low, high] = POSTS[side];
  // A lattice block fills a post with the lattice itself, two panes (12 px)
  // along, so the lattice runs on through the panel; paper fills it from
  // one column of plain paper.
  const lattice = /Japan_2/.test(path);
  const fill = (x0, x1) => {
    for (let x = x0; x <= x1; x += 1) {
      const sx = lattice ? (x < s.w / 2 ? x + 12 : x - 12) : PAPER_X;
      const from = lattice ? s : paper;
      // Moving along the wall moves up (left wall) or down: half a pixel a pixel.
      const dy = slope * Math.floor((x - sx) / 2);
      for (let y = 0; y < s.h; y += 1) {
        const sy = y + dy;
        const k = (y * s.w + x) * 4;
        if (s.data[k + 3] === 0) continue; // keep the block's outline
        if (sy < 0 || sy >= from.h) continue;
        const j = (sy * from.w + sx) * 4;
        if (from.data[j + 3] === 0) continue;
        data.set(from.data.subarray(j, j + 4), k);
      }
    }
  };
  if (!keepLow) fill(low[0], low[1]);
  if (!keepHigh) fill(high[0], high[1]);
  const c = document.createElement('canvas');
  c.width = s.w;
  c.height = s.h;
  c.getContext('2d').putImageData(new ImageData(data, s.w, s.h), 0, 0);
  const name = `shoji:${key}`;
  putSprite(name, c);
  shoji.set(key, sprite(name));
  return sprite(name);
}

// The block at place j (0 at the back corner) of n along a shoji wall, for
// the row's pack block. Other walls keep their one block.
export function wallBlock(style, side, row, j, n) {
  const rows = side === 'L' ? style.rowsL : style.rowsR;
  const path = rows[row];
  if (!/Japan_/.test(path)) return sprite(path);
  const plain = path.replace('Japan_2', 'Japan_1');
  const at = j % 3;
  const last = j === n - 1;
  // The post at the back end of a panel is on the block's high side on the
  // left wall (it runs out to the left) and on its low side on the right.
  const backKept = at === 0;
  const frontKept = at === 2 || last;
  const keepLow = side === 'L' ? frontKept : backKept;
  const keepHigh = side === 'L' ? backKept : frontKept;
  // A lattice row keeps its lattice in every block of the panel.
  return shojiBlock(path, plain, side, keepLow, keepHigh);
}

// A flat piece (a carpet) redrawn for a w x d footprint in tiles: each floor
// point of the new carpet takes the colour of a point of the old one. Near
// the edges the old border is kept as it is; inside, the old middle repeats,
// so a pattern is never smeared. The edge below the carpet (its thickness)
// is carried along. Kept under its own name, like a loaded picture.
const BORDER = 0.4; // of a tile, kept at each edge
export function stretchFlat(src, w, d) {
  const name = `flat:${src}:${w}x${d}`;
  if (cache.has(name)) return name;
  const s = sprite(src);
  if (!s || !s.fw || !s.fd) return null;
  // Pixels along x for one tile along u or v, from the picture's own width.
  const hx = (s.x1 - s.x0 + 1) / (s.fw + s.fd);
  const hy = hx / 2;
  const sxTop = s.x0 + s.fd * hx; // the far corner
  const syTop = s.y0;
  const thick = Math.max(0, Math.round(s.y1 - s.y0 + 1 - (s.fw + s.fd) * hy));
  const W = Math.ceil((w + d) * hx) + 2;
  const H = Math.ceil((w + d) * hy) + thick + 2;
  const xTop = d * hx;
  const map = (t, n, src0) => {
    // t in [0, n): a point along one side of the new carpet, to one along
    // the old side of length src0.
    const m = Math.min(BORDER, src0 / 3);
    if (t < m) return t;
    if (t > n - m) return src0 - (n - t);
    const mid = src0 - 2 * m;
    return m + ((((t - m) % mid) + mid) % mid);
  };
  const at = (x, y) => {
    const a = (x - xTop) / hx;
    const b = y / hy;
    return [(a + b) / 2, (b - a) / 2]; // u, v
  };
  const pick = (u, v) => {
    const su = map(u, w, s.fw);
    const sv = map(v, d, s.fd);
    const x = Math.floor(sxTop + (su - sv) * hx);
    const y = Math.floor(syTop + (su + sv) * hy);
    if (x < 0 || y < 0 || x >= s.w || y >= s.h) return null;
    const k = (y * s.w + x) * 4;
    return s.data[k + 3] >= 128 ? k : null;
  };
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(W, H);
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      let k = null;
      const [u, v] = at(x + 0.5, y + 0.5);
      if (u >= 0 && v >= 0 && u < w && v < d) k = pick(u, v);
      else {
        // Below the near edges: the carpet's side, taken from as far below
        // the old edge as this pixel is below the new one.
        for (let dy = 1; dy <= thick && k == null; dy += 1) {
          const [u2, v2] = at(x + 0.5, y + 0.5 - dy);
          if (u2 >= 0 && v2 >= 0 && u2 < w && v2 < d && (u2 > w - 0.15 || v2 > d - 0.15)) {
            const su = map(u2, w, s.fw);
            const sv = map(v2, d, s.fd);
            const sx = Math.floor(sxTop + (su - sv) * hx);
            const sy = Math.floor(syTop + (su + sv) * hy) + dy;
            if (sx >= 0 && sy >= 0 && sx < s.w && sy < s.h && s.data[(sy * s.w + sx) * 4 + 3] >= 128) k = (sy * s.w + sx) * 4;
          }
        }
      }
      if (k == null) continue;
      img.data.set(s.data.subarray(k, k + 4), (y * W + x) * 4);
    }
  }
  ctx.putImageData(img, 0, 0);
  const out = decode(c, 0, 0);
  // The footprint is the one asked for, whatever the picture's slopes say.
  cache.set(name, { ...out, fw: w, fd: d });
  return name;
}
