// The member's room, drawn in pixel isometry (2:1). A corner of a room: two
// walls meeting at the back and a floor of diamond tiles, seen from a fixed
// camera above and to the side. Every pixel is computed on a small canvas and
// scaled up with hard edges, like the avatar.
//
// Coordinates: the floor is a grid of tiles, nu along the right wall and nv
// along the left wall; z is height above the floor in pixels.

import { shade } from './wardrobeArt.jsx';
import { boxesOf, fits, footprint, isSmall, itemDef, layersOf, viewOf } from './roomItems.js';
import { FLOOR_ART, WALL_ART, avgLum, bodyLum, putSprite, wallBlock, floorArt, floorTexel, sprite, texel, tinted, wallArt, wallTexel } from './roomArt.js';

// K sets the pixel density: how many pixels the room has per unit of the
// first draft. It is a whole number so every diagonal keeps an exact 2:1
// stair. The builder picks it so the room fills the screen at the chosen
// pixel size.
let K = 2;
export let TILE_W = 16 * K;
export let TILE_H = 8 * K;
export let WALL_H = 60 * K; // three of the pack's wall blocks
let PAD = 6 * K;
let CAP = 6 * K;
let STEP = TILE_H; // one tile in units of U or V

export const density = () => K;

export function setDensity(k) {
  K = Math.max(1, Math.floor(k));
  TILE_W = 16 * K;
  TILE_H = 8 * K;
  WALL_H = 60 * K;
  PAD = 6 * K;
  CAP = 6 * K;
  STEP = TILE_H;
}

// Shapes give the proportions (at medium size); sizes scale them.
export const SHAPES = [
  { id: 'square', name: 'Square', nu: 7, nv: 7 },
  { id: 'long', name: 'Long', nu: 10, nv: 5 },
  { id: 'deep', name: 'Deep', nu: 5, nv: 10 },
  { id: 'hall', name: 'Hall', nu: 12, nv: 6 },
  { id: 'corner', name: 'L-shape', nu: 9, nv: 9, cut: [5, 5] },
];

export const SIZES = [
  // Small is what Extra large used to be; the rest grow in the same steps.
  { id: 's', name: 'Small', k: 1.7 },
  { id: 'm', name: 'Medium', k: 2.6 },
  { id: 'l', name: 'Large', k: 3.5 },
  { id: 'xl', name: 'Extra large', k: 4.4 },
];

function shapeOf(room) {
  const s = SHAPES.find((x) => x.id === room.shape) || SHAPES[0];
  const k = (SIZES.find((x) => x.id === room.size) || SIZES[1]).k;
  // Whole tiles of the pack: two of ours each way.
  const r = (v) => Math.max(4, 2 * Math.round((v * k) / 2));
  return { nu: r(s.nu), nv: r(s.nv), cut: s.cut ? [r(s.cut[0]), r(s.cut[1])] : null };
}

// Size of the room at density 1, to pick a pixel size that fits.
export function baseSize(room) {
  const { nu, nv } = shapeOf(room);
  return { w: (nu + nv) * 8 + 12, h: (nu + nv) * 4 + 56 + 12 + 2 + 2 };
}

export const FLOORS = [
  { id: 'tiles', name: 'Tiles' },
  { id: 'planks', name: 'Planks' },
  { id: 'checker', name: 'Checker' },
  { id: 'plain', name: 'Plain' },
];

export const WALLS = [
  { id: 'plain', name: 'Plain' },
  { id: 'panels', name: 'Panels' },
  { id: 'stripes', name: 'Stripes' },
  { id: 'brick', name: 'Brick' },
];

// Windows hang on the walls; half: half their width along the wall, in
// tiles. A room can have any number, as long as they fit.
export const WINDOW_TYPES = [
  { id: 'classic', name: 'Classic', half: 1.5 },
  { id: 'ribbon', name: 'Ribbon', half: 2.5 },
  { id: 'french', name: 'Floor to ceiling', half: 1 },
  { id: 'arched', name: 'Arched', half: 1.25 },
  { id: 'round', name: 'Round', half: 0.6 },
  { id: 'pair', name: 'Pair', half: 1.2 },
];

const windowHalf = (type) => (WINDOW_TYPES.find((t) => t.id === type) || WINDOW_TYPES[0]).half;

// Keep a window on its wall: its centre far enough from both ends.
export function placeWindow(room, win, at) {
  const { nu, nv } = shapeOf(room);
  const len = win.side === 'right' ? nu : nv;
  const half = windowHalf(win.type);
  const lo = half + 0.25;
  const hi = len - half - 0.25;
  if (hi < lo) return null;
  const snapped = Math.round(at * 2) / 2;
  return { ...win, at: Math.min(hi, Math.max(lo, snapped)) };
}

// Does a window keep clear of the others on its wall?
export function windowClear(room, win) {
  return (room.windows || []).every(
    (o) => o.id === win.id || o.side !== win.side || Math.abs(o.at - win.at) >= windowHalf(o.type) + windowHalf(win.type) + 0.25,
  );
}

export const ROOM_PALETTES = {
  floor: ['#6B6B6B', '#8A8A8A', '#3E3E3E', '#9C7A55', '#6E4F35', '#B9A27E', '#5C6B5A', '#6A5A7A'],
  wall: ['#D9D9D9', '#B8B8B8', '#8C8C8C', '#4A4A4A', '#E3D7C3', '#B7C4CF', '#C9B8C8', '#A9B79C'],
};

export const ROOM_DEFAULTS = {
  shape: 'square',
  size: 's',
  floor: 'tiles',
  floorColor: '#6B6B6B',
  wall: 'plain',
  wallColor: '#B8B8B8',
  // Floor and walls from the sprite pack; null keeps the drawn ones.
  floorArt: 'wood-light',
  wallArt: 'bone',
  // The member's colours over the pack's floor and walls; null keeps the
  // pack's own.
  floorTint: null,
  wallTint: null,
  windows: [],
  items: [],
};

const HEXC = /^#[0-9a-fA-F]{6}$/;

export function normalizeRoom(r) {
  const pick = (list, v, d) => (list.some((x) => x.id === v) ? v : d);
  const color = (list, v, d) => (list.includes(v) ? v : d);
  return {
    shape: pick(SHAPES, r?.shape, ROOM_DEFAULTS.shape),
    size: pick(SIZES, r?.size, ROOM_DEFAULTS.size),
    floor: pick(FLOORS, r?.floor, ROOM_DEFAULTS.floor),
    floorColor: color(ROOM_PALETTES.floor, r?.floorColor, ROOM_DEFAULTS.floorColor),
    wall: pick(WALLS, r?.wall, ROOM_DEFAULTS.wall),
    wallColor: color(ROOM_PALETTES.wall, r?.wallColor, ROOM_DEFAULTS.wallColor),
    floorArt: r?.floorArt === null ? null : floorArt(r?.floorArt) ? r.floorArt : ROOM_DEFAULTS.floorArt,
    wallArt: r?.wallArt === null ? null : wallArt(r?.wallArt) ? r.wallArt : ROOM_DEFAULTS.wallArt,
    floorTint: HEXC.test(r?.floorTint || '') ? r.floorTint : null,
    wallTint: HEXC.test(r?.wallTint || '') ? r.wallTint : null,
    windows: Array.isArray(r?.windows) ? r.windows : ROOM_DEFAULTS.windows,
    items: Array.isArray(r?.items) ? r.items : ROOM_DEFAULTS.items,
  };
}

export function randomRoom(keepItems = []) {
  const one = (list) => list[Math.floor(Math.random() * list.length)];
  const room = normalizeRoom({
    shape: one(SHAPES).id,
    size: one(SIZES).id,
    floor: one(FLOORS).id,
    floorColor: one(ROOM_PALETTES.floor),
    wall: one(WALLS).id,
    wallColor: one(ROOM_PALETTES.wall),
    floorArt: one(FLOOR_ART).id,
    wallArt: one(WALL_ART).id,
    items: [],
  });
  const windows = [];
  return fitItems({ ...room, windows }, keepItems);
}

// After the room changes shape, keep the windows on their walls and the
// furniture that still fits.
export function fitItems(room, items = room.items) {
  const windows = (room.windows || []).map((w) => placeWindow(room, w, w.at)).filter(Boolean);
  const kept = [];
  const { nu, nv } = shapeOf(room);
  for (const it of items || []) {
    if (itemDef(it.type).wall) {
      if (it.at < (it.side === 'right' ? nu : nv)) kept.push(it);
    } else if (fits(it, kept, (u, v) => onTile(room, u, v))) kept.push(it);
  }
  return { ...room, windows, items: kept };
}

// Is the floor tile (u, v) part of the room?
export function onTile(room, u, v) {
  const { nu, nv, cut } = shapeOf(room);
  if (u < 0 || v < 0 || u >= nu || v >= nv) return false;
  return !(cut && u >= cut[0] && v >= cut[1]);
}

// Canvas size and the screen point of the back corner on the floor.
export function geometry(room) {
  const { nu, nv, cut } = shapeOf(room);
  const w = ((nu + nv) * TILE_W) / 2 + PAD * 2;
  const h = ((nu + nv) * TILE_H) / 2 + WALL_H + PAD * 2 + CAP + 2 * K;
  return { nu, nv, cut, w, h, ox: PAD + (nv * TILE_W) / 2, oy: PAD + WALL_H + CAP };
}

// Is (U, V) on the floor? An L-shape misses its front quarter.
function onFloor(g, U, V) {
  if (U < 0 || V < 0 || U >= g.nu * STEP || V >= g.nv * STEP) return false;
  if (g.cut && U >= g.cut[0] * STEP && V >= g.cut[1] * STEP) return false;
  return true;
}

// Exact pixel isometry: two pixels across for one down, every step the
// same. Pixels are taken in horizontal pairs, mirrored about the back
// corner, so U = px + ly and V = ly - px are whole numbers and every edge
// and grid line falls on a clean 2:1 stair.
function iso(ox, oy, x, y) {
  const dx = x - ox;
  const px = dx >= 0 ? Math.floor(dx / 2) + 0.5 : -(Math.floor((-dx - 1) / 2) + 0.5);
  const ly = y - oy + 0.5;
  return { px, ly, U: px + ly, V: ly - px };
}


// Screen pixel -> floor tile (fractional), or null when off the floor.
export function floorAt(room, x, y) {
  const g = geometry(room);
  const { U, V } = iso(g.ox, g.oy, x, y);
  if (!onFloor(g, U, V)) return null;
  return { u: U / STEP, v: V / STEP, U, V };
}

// The tile under a point on a raised top (a desk top lift pixels high, at
// density 2): the floor tile straight below it.
export function topAt(room, x, y, lift) {
  geometry(room);
  return floorAt(room, x, Math.round(y + (lift * K) / 2));
}

const rgbHex = ([r, g, b]) => `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;

const HEX = (c) => {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};


function floorColor(room, f) {
  const c = room.floorColor;
  const { U, V } = f;
  const tu = Math.floor(U / STEP);
  const tv = Math.floor(V / STEP);
  switch (room.floor) {
    case 'tiles':
      if (U % STEP === 0 || V % STEP === 0) return shade(c, -0.28);
      return (tu + tv) % 3 === 0 ? shade(c, 0.05) : c;
    case 'planks': {
      // Boards run along U, two per tile, end seams staggered.
      const board = Math.floor(V / (STEP / 2));
      if (V % (STEP / 2) === 0) return shade(c, -0.35);
      if ((U + board * 3 * K) % (STEP * 2) === 0) return shade(c, -0.28);
      return board % 2 ? shade(c, 0.06) : c;
    }
    case 'checker':
      return (tu + tv) % 2 ? shade(c, -0.3) : shade(c, 0.12);
    default:
      return c;
  }
}

// along: position along the wall in tiles; ua: the same in whole pixel
// pairs; z: height in pixels. Sizes are in first-draft units times K, lines
// stay one pixel thin.
// A window on a wall, in wall units (ua in pixel pairs, z in pixels), or
// null where there is none. Returns 'frame', 'sill', 'glass' or 'glint'.
function windowAt(type, ua, z, mid) {
  const T = 4 * K; // one tile along the wall
  const box = (a0, a1, z0, z1) => ua >= a0 && ua < a1 && z >= z0 && z < z1;
  const pane = (a0, a1, z0, z1, bars) => {
    if (!box(a0, a1, z0, z1)) return null;
    const fa = ua - a0;
    if (fa < K || fa >= a1 - a0 - K || z < z0 + 2 * K || z >= z1 - 2 * K) return 'frame';
    if (bars(fa, z)) return 'frame';
    return (fa + (z1 - z)) % (11 * K) < K ? 'glint' : 'glass';
  };
  const sill = (a0, a1, z0) => (ua >= a0 - K && ua < a1 + K && z >= z0 - 2 * K && z < z0 ? 'sill' : null);
  switch (type) {
    case 'ribbon': {
      const half = Math.min(2.5 * T, mid - T);
      const a0 = mid - half;
      const a1 = mid + half;
      return pane(a0, a1, 28 * K, 42 * K, (fa) => fa % T < 1 && fa > K) || sill(a0, a1, 28 * K);
    }
    case 'french': {
      const a0 = mid - T;
      const a1 = mid + T;
      return pane(a0, a1, 3 * K, 50 * K, (fa, zz) => Math.abs(fa - T + 0.5) < 1 || (zz >= 36 * K && zz < 37 * K));
    }
    case 'arched': {
      const a0 = mid - 1.25 * T;
      const a1 = mid + 1.25 * T;
      const r = (a1 - a0) / 2;
      const zc = 40 * K;
      // Pairs are two pixels wide, so the arch is a circle in (2 * ua, z).
      const dx = (ua + 0.5 - mid) * 2;
      const top = z >= zc && dx * dx + (z - zc) * (z - zc) * 4 >= (r * 2) ** 2;
      if (top) return null;
      const edge = z >= zc && dx * dx + (z - zc) * (z - zc) * 4 >= (r * 2 - 4 * K) ** 2;
      if (edge && box(a0, a1, 18 * K, 60 * K)) return 'frame';
      return pane(a0, a1, 18 * K, 60 * K, (fa, zz) => Math.abs(fa - r + 0.5) < 1 || (zz >= 30 * K && zz < 31 * K)) || sill(a0, a1, 18 * K);
    }
    case 'round': {
      const r = 9 * K;
      const zc = 32 * K;
      const d = Math.hypot((ua + 0.5 - mid) * 2, z - zc);
      if (d >= r) return null;
      if (d >= r - 2 * K || Math.abs(z - zc) < K * 0.5 + 0.5) return 'frame';
      return (ua - mid + (zc - z)) % (9 * K) < K ? 'glint' : 'glass';
    }
    case 'pair': {
      const w = 0.9 * T;
      const gap = 0.6 * T;
      const l = pane(mid - gap / 2 - w, mid - gap / 2, 20 * K, 44 * K, (fa, zz) => zz >= 32 * K && zz < 33 * K) || sill(mid - gap / 2 - w, mid - gap / 2, 20 * K);
      if (l) return l;
      return pane(mid + gap / 2, mid + gap / 2 + w, 20 * K, 44 * K, (fa, zz) => zz >= 32 * K && zz < 33 * K) || sill(mid + gap / 2, mid + gap / 2 + w, 20 * K);
    }
    default: {
      const a0 = mid - 1.5 * T;
      const a1 = mid + 1.5 * T;
      return (
        pane(a0, a1, 18 * K, 46 * K, (fa, zz) => Math.abs(fa - 1.5 * T + 0.5) < 1 || (zz >= 31 * K && zz < 32 * K)) ||
        sill(a0, a1, 18 * K)
      );
    }
  }
}

// A wall pixel: its colour, and the index of the window it belongs to (-1
// for bare wall).
function wallPixel(room, side, ua, z, tex) {
  const base = side === 'left' ? shade(room.wallColor, 0.06) : shade(room.wallColor, -0.16);
  if (z < 3 * K && !tex) return [z === 3 * K - 1 ? shade(base, -0.25) : shade(base, -0.4), -1]; // skirting
  const wins = room.windows || [];
  for (let i = 0; i < wins.length; i += 1) {
    const win = wins[i];
    if (win.side !== side) continue;
    const wnd = windowAt(win.type, ua, z, win.at * 4 * K);
    if (!wnd) continue;
    const lit = room.selected === `win:${win.id}` ? 0.15 : 0;
    if (wnd === 'frame') return [shade(room.wallColor, 0.5 + lit), i];
    if (wnd === 'sill') return [shade(room.wallColor, 0.35 + lit), i];
    if (wnd === 'glint') return ['#EEF3F6', i];
    return [shade(z > 36 * K ? '#C9D6DE' : '#AFC0CB', lit), i];
  }
  if (tex) {
    const t = tex();
    if (t) return [rgbHex(t), -1];
  }
  switch (room.wall) {
    case 'panels':
      if (z < 20 * K) {
        if (z >= 19 * K) return [shade(base, -0.3), -1];
        return [ua % (4 * K) === 0 ? shade(base, -0.24) : shade(base, -0.08), -1];
      }
      return [base, -1];
    case 'stripes':
      return [Math.floor(ua / (2 * K)) % 2 ? shade(base, -0.08) : base, -1];
    case 'brick': {
      const bz = z - 3 * K;
      const row = Math.floor(bz / (4 * K));
      if (bz % (4 * K) === 0) return [shade(base, -0.22), -1];
      if ((ua + (row % 2) * 2 * K) % (4 * K) === 0) return [shade(base, -0.22), -1];
      return [base, -1];
    }
    default:
      return [base, -1];
  }
}

// Draw order for boxes: a box goes first when it is wholly behind another
// (further back in u or v, or below it).
function behind(a, b) {
  return a.u1 <= b.u0 || a.v1 <= b.v0 || (a.z1 <= b.z0 && !(b.u1 <= a.u0 || b.v1 <= a.v0));
}

// Two pieces side by side (one further along u, the other along v) are
// each "behind" the other by the test above; then the one nearer the back
// corner is drawn first, so a tall piece (the avatar) is not covered by a
// cupboard standing beside it.
const depth = (a) => a.u0 + a.u1 + a.v0 + a.v1;
function before(b, a) {
  if (!behind(b, a)) return false;
  if (!behind(a, b)) return true;
  return depth(b) < depth(a);
}

function order(boxes) {
  const out = [];
  const left = boxes.slice();
  while (left.length) {
    let i = left.findIndex((a) => left.every((b) => b === a || !before(b, a)));
    if (i < 0) i = left.reduce((m, x, j) => (depth(x) < depth(left[m]) ? j : m), 0);
    out.push(left.splice(i, 1)[0]);
  }
  return out;
}

// Rugs, woven in rug pixels (K screen pixels each) from the field colour
// and three threads made from it: a dark one, cream and a warm accent.
// persian: borders with a running motif, a medallion in a dotted field.
// soviet: a dark border of diamonds, a lattice of rhombs with flowers at
// the crossings, a medallion. kilim: bands of stepped diamonds.
function rugColor(b, U, V) {
  const c = b.color;
  const dark = shade(c, -0.5);
  const deep = shade(c, -0.25);
  const cream = RUG_FRINGE;
  const accent = b.rug === 'soviet' ? '#1F2A44' : '#C9A227';
  const x = Math.floor((U - b.U0) / K);
  const y = Math.floor((V - b.V0) / K);
  const W = Math.floor((b.U1 - b.U0) / K);
  const D = Math.floor((b.V1 - b.V0) / K);
  const d = Math.min(x, y, W - 1 - x, D - 1 - y);
  const mx = Math.abs(x - (W - 1) / 2) / W;
  const my = Math.abs(y - (D - 1) / 2) / D;
  const md = mx + my;
  const m = (a, n) => ((a % n) + n) % n;
  // Bands keep their share of a small or a large rug: sizes below are for
  // a rug 40 rug pixels deep (5 tiles).
  const sc = Math.max(0.35, Math.min(1.2, Math.min(W, D) / 40));
  const r = (n) => Math.max(1, Math.round(n * sc));
  if (d < 1) return cream; // the fringe
  if (b.rug === 'plain') {
    if (d < r(3)) return c;
    if (d < r(4)) return cream;
    return (Math.floor(x / 2) + Math.floor(y / 2)) % 2 ? shade(c, -0.08) : c;
  }
  if (b.rug === 'kilim') {
    if (d < r(2)) return dark;
    const band = Math.floor(x / 6);
    const t = m(x, 6);
    const step = Math.abs(m(y + band * 3, 8) - 4);
    if (t === 0) return cream;
    const cols = [c, dark, accent, deep];
    return step + Math.abs(t - 3) < 3 ? cols[(band + 1) % 4] : cols[band % 4];
  }
  if (b.rug === 'soviet') {
    if (d < r(2)) return dark;
    if (d < r(7)) {
      // A dark band of small cream diamonds.
      const p = m(d === r(2) || d === r(6) ? 0 : x + y, 6);
      return d === r(2) || d === r(6) ? cream : Math.abs(p - 3) + Math.abs(d - r(4)) < 2 ? cream : dark;
    }
    if (d < r(8)) return accent;
    if (md < 0.12) return md < 0.06 ? cream : accent;
    if (md < 0.15) return dark;
    const a = m(x + y, 12);
    const e = m(x - y, 12);
    if (a === 0 || e === 0) return deep;
    if (Math.abs(a - 6) + Math.abs(e - 6) < 2) return cream;
    return c;
  }
  // persian
  if (d < r(2)) return dark;
  if (d < r(3)) return cream;
  if (d < r(8)) {
    const p = m(x + y, 8);
    if (d === r(3) || d === r(7)) return accent;
    return Math.abs(p - 4) + Math.abs(d - r(5)) < 2 ? cream : deep;
  }
  if (d < r(9)) return cream;
  if (md < 0.1) return md < 0.04 ? cream : accent;
  if (md < 0.14) return dark;
  if (md < 0.17) return cream;
  // The corners echo the medallion.
  if (mx + my > 0.62 && mx > 0.3 && my > 0.3) return accent;
  return m(x, 6) === 3 && m(y, 6) === 3 ? cream : c;
}
const RUG_FRINGE = '#EAD9A8';

// A rug's picture for the menu: a 4 x 3 rug of the pattern in its first
// colour, woven as in the room.
export function rugThumb(pat, color = '#8E2F2F') {
  const name = `rug:${pat}:${color}`;
  if (sprite(name)) return name;
  const w = 4 * STEP;
  const d = 3 * STEP;
  const b = { U0: 0, U1: w, V0: 0, V1: d, color, rug: pat };
  const c = document.createElement('canvas');
  c.width = w + d;
  c.height = Math.ceil((w + d) / 2) + 1;
  const ctx = c.getContext('2d');
  for (let y = 0; y < c.height; y += 1) {
    for (let x = 0; x < c.width; x += 1) {
      // Back from a pixel to the floor point it shows (the far corner at
      // x = d, y = 0).
      const U = Math.floor(y + (x - d) / 2);
      const V = Math.floor(y - (x - d) / 2);
      if (U < 0 || V < 0 || U >= w || V >= d) continue;
      ctx.fillStyle = rugColor(b, U, V);
      ctx.fillRect(x, y, 1, 1);
    }
  }
  putSprite(name, c);
  return name;
}

// Paint the room. view: { hover: {u, v}, ghost: item, ghostOk, selected }.
// Returns a map of what each pixel shows: item index + 1, window 1000 + i,
// -1 right wall, -2 left wall, 0 floor or nothing.
export function drawRoom(canvas, room, view = {}) {
  const g = geometry(room);
  const { w, h, ox, oy } = g;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  const ids = new Int32Array(w * h);
  const bix = new Int32Array(w * h).fill(-1); // which furniture box drew the pixel
  const face = new Uint8Array(w * h); // 1 top, 2 turned right, 3 turned left
  const put = (x, y, col, id = 0, bi = -1, f = 0) => {
    const [r, gg, b] = HEX(col);
    const k = (y * w + x) * 4;
    img.data[k] = r;
    img.data[k + 1] = gg;
    img.data[k + 2] = b;
    img.data[k + 3] = 255;
    ids[y * w + x] = id;
    bix[y * w + x] = bi;
    face[y * w + x] = f;
  };
  const scale = K / 2; // the pack is drawn at density 2
  // The member's own colours repaint the pack's floor and walls (the left
  // wall's lightness stands for the colour, so the right one stays darker).
  const wa = wallArt(room.wallArt);
  const rawL = sprite(wa?.left || '');
  const rawF = sprite(floorArt(room.floorArt)?.src || '');
  // One sprite per block row, bottom to top.
  const wallL = [0, 1, 2].map((r) => tinted(sprite(wa?.rowsL[r] || ''), room.wallTint, avgLum(rawL)));
  const wallR = [0, 1, 2].map((r) => tinted(sprite(wa?.rowsR[r] || ''), room.wallTint, avgLum(rawL)));
  const floorS = tinted(rawF, room.floorTint, avgLum(rawF));
  const tile = (s, sx, sy, X, Y, id) => {
    if (s) paintSprite({ view: { flip: false }, id }, s, Math.round(X - sx * scale), Math.round(Y - sy * scale), put, w, h, scale, img, ids);
  };
  const T = 8 * K; // half a pack tile across the screen
  // Walls: the pack's blocks, three high, laid from the back corner out.
  // A block's face meets the floor at (47, 47) on the left wall and (16, 47)
  // on the right.
  // Shoji walls widen their panels (wallBlock); the rest repeat one block.
  const shojiWall = wa && wa.rowsL.some((p) => /Japan_/.test(p));
  const blockOf = (side, r, j, n) => (shojiWall ? tinted(wallBlock(wa, side, r, j, n), room.wallTint, avgLum(rawL)) : (side === 'L' ? wallL : wallR)[r]);
  for (let j = 0; j < g.nv / 2; j += 1) for (let r = 0; r < 3; r += 1) tile(blockOf('L', r, j, g.nv / 2), 47, 47, ox - 1 - j * 2 * T, oy - 1 + j * T - r * 20 * K, -2);
  for (let i = 0; i < g.nu / 2; i += 1) for (let r = 0; r < 3; r += 1) tile(blockOf('R', r, i, g.nu / 2), 16, 47, ox + i * 2 * T, oy - 1 + i * T - r * 20 * K, -1);
  // Floor: the pack's tiles, back to front; each covers 2 x 2 of our tiles
  // and has its top corner at (32, 16).
  const cells = [];
  for (let i = 0; i < g.nu / 2; i += 1) for (let j = 0; j < g.nv / 2; j += 1) if (onFloor(g, 2 * i * STEP, 2 * j * STEP)) cells.push([i, j]);
  cells.sort((a, b2) => a[0] + a[1] - (b2[0] + b2[1]));
  const poured = floorArt(room.floorArt)?.poured;
  if (poured) {
    // One even surface, a touch lighter towards the front, with a faint
    // grain so it does not read as a flat fill.
    const base = room.floorTint || poured;
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const f = iso(ox, oy, x, y);
        if (!onFloor(g, f.U, f.V)) continue;
        const depth = (f.U + f.V) / ((g.nu + g.nv) * STEP);
        const grain = ((x * 7 + y * 13) % 11 === 0 ? -0.025 : 0) + ((x * 3 + y * 5) % 17 === 0 ? 0.02 : 0);
        put(x, y, shade(base, depth * 0.08 - 0.04 + grain), 0);
      }
    }
  } else for (const [i, j] of cells) tile(floorS, 32, 16, ox + (i - j) * 2 * T, oy + (i + j) * T, 0);
  // The tile under the pointer, lit.
  if (view.hover) {
    const { u, v } = view.hover;
    const cx = ox + (u - v) * T;
    const cy = oy + ((u + v) * T) / 2;
    for (let y = Math.max(0, cy); y < Math.min(h, cy + T + 1); y += 1) {
      for (let x = Math.max(0, cx - T); x < Math.min(w, cx + T); x += 1) {
        const f = iso(ox, oy, x, y);
        if (Math.floor(f.U / STEP) !== u || Math.floor(f.V / STEP) !== v || ids[y * w + x] !== 0) continue;
        const k = (y * w + x) * 4;
        for (let c = 0; c < 3; c += 1) img.data[k + c] += (255 - img.data[k + c]) * 0.3;
      }
    }
  }
  // Furniture: rugs first, then pieces in depth order. A sprite piece is
  // drawn from the pack; a drawn piece from its boxes.
  const pieces = [];
  PARTS = new Int16Array(w * h);
  REST = new Int16Array(w * h);
  const hot = (id) => (view.hot && view.hot.id === id ? view.hot.part : null);
  const list = (room.items || []).map((it, i) => ({ it, id: i + 1 }));
  if (view.ghost) list.push({ it: view.ghost, id: 0, ghost: true });
  let bi = 0;
  const hung = [];
  const small = [];
  for (const { it, id, ghost } of list) {
    const def = itemDef(it.type);
    const sel = view.selected === `item:${it.id}`;
    const tint = ghost ? (view.ghostOk ? 0.35 : null) : sel ? 0.18 : 0;
    if (def.wall) {
      const vw = viewOf(it);
      if (vw && sprite(vw.src)) hung.push({ it, view: vw, id, ghost, tint, layers: layersOf(it, hot(id)), rest: layersOf(it, null) });
      continue;
    }
    const fp = footprint(it);
    const piece = {
      u0: it.u * STEP,
      u1: (it.u + fp.w) * STEP,
      v0: it.v * STEP,
      v1: (it.v + fp.d) * STEP,
      flat: def.flat,
      front: Boolean(it.front), // drawn over everything (the avatar sitting at a desk)
      clip: it.clip || null,
      id,
      ghost,
      tint,
    };
    const vw = viewOf(it);
    if (vw && sprite(vw.src)) {
      const layers = layersOf(it, hot(id));
      const rest = layersOf(it, null);
      if (isSmall(it)) small.push({ ...piece, view: vw, lift: it.z || 0, layers, rest });
      else pieces.push({ ...piece, view: vw, layers, rest, recolor: it.tint });
      continue;
    }
    const parts = vw
      ? [{ u0: it.u, u1: it.u + fp.w, v0: it.v, v1: it.v + fp.d, z0: 0, z1: (def.flat ? 1 : 24) * K, color: def.flat ? '#9E3B3B' : '#8C8C8C' }]
      : boxesOf(it, K);
    const boxes = parts.map((b) => ({
      ...b,
      U0: Math.round(b.u0 * STEP),
      U1: Math.round(b.u1 * STEP),
      V0: Math.round(b.v0 * STEP),
      V1: Math.round(b.v1 * STEP),
      id,
      ghost,
      tint,
      bi: (bi += 1),
    }));
    pieces.push({ ...piece, boxes: order(boxes.map((b) => ({ ...b, u0: b.U0, u1: b.U1, v0: b.V0, v1: b.V1 }))) });
  }
  // Hanging pieces sit on the wall, under everything standing in front.
  for (const p of hung) drawHung(p, put, w, h, ox, oy, scale, img, ids);
  const flat = pieces.filter((p) => p.flat);
  const front = pieces.filter((p) => p.front);
  const solid = order(pieces.filter((p) => !p.flat && !p.front).map((p) => ({ ...p, z0: 0, z1: 1 })));
  // Small things last, lifted onto what they stand on, nearest last.
  small.sort((a, b) => a.u0 + a.v0 - (b.u0 + b.v0));
  for (const p of [...flat, ...solid, ...small, ...front]) {
    if (p.view) drawSprite(p, put, w, h, ox, oy, scale, img, ids);
    else for (const b of p.boxes) drawBox(b, put, w, h, ox, oy);
  }
  inkFurniture(img, ids, bix, face, w, h);
  ctx.putImageData(img, 0, 0);
  ids.parts = PARTS; // which book or record drew each pixel, plus one
  ids.rest = REST; // the same with nothing pulled out, to keep the pointer steady
  return ids;
}

// Ink the furniture like hand-drawn pixel art: a dark one-pixel outline
// round every piece, darker seams where two parts of a piece meet, and a lit
// edge along the front of every top face (light from above).
function inkFurniture(img, ids, bix, face, w, h) {
  const src = new Uint8ClampedArray(img.data);
  const mix = (k, t) => {
    for (let c = 0; c < 3; c += 1) {
      const v = src[k + c];
      img.data[k + c] = t < 0 ? v * (1 + t) : v + (255 - v) * t;
    }
  };
  const isItem = (i) => bix[i] >= 0;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = y * w + x;
      if (!isItem(i)) continue;
      const k = i * 4;
      const near = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1];
      // Outline: a neighbour that is not this piece.
      if (near.some((j) => j < 0 || ids[j] !== ids[i] || !isItem(j))) {
        mix(k, -0.72);
        continue;
      }
      // Seam: the part above or to the left is another part of the piece.
      const up = near[2];
      const lf = near[0];
      if ((up >= 0 && bix[up] !== bix[i] && face[i] !== 1) || (lf >= 0 && bix[lf] !== bix[i] && face[lf] === face[i])) {
        mix(k, -0.45);
        continue;
      }
      // Lit front edge of a top face.
      const dn = near[3];
      if (face[i] === 1 && dn >= 0 && bix[dn] === bix[i] && face[dn] !== 1) mix(k, 0.32);
    }
  }
}

// A hanging piece: centred on its spot on the wall (at tiles from the back
// corner, z pixels up at density 2), mirrored when drawn for the other wall.
function drawHung(p, put, w, h, ox, oy, scale, img, ids) {
  const { it, view: v } = p;
  const s = sprite(v.src);
  const a = (it.at * TILE_W) / 2;
  const cx = it.side === 'left' ? ox - a : ox + a;
  // Never below the floor or over the top of the wall.
  const half = (s.y1 - s.y0 + 1) / 2;
  const z = Math.min(Math.max(it.z || 0, half), (WALL_H * 2) / K - half);
  const cy = oy + a / 2 - z * scale;
  const flip = Boolean(s.faces && s.faces !== it.side);
  const view = { ...v, flip };
  const sx0 = flip ? s.w - 1 - s.x1 : s.x0;
  const sx1 = flip ? s.w - 1 - s.x0 : s.x1;
  const left = Math.round(cx - ((sx0 + sx1 + 1) / 2) * scale);
  const top = Math.round(cy - ((s.y0 + s.y1 + 1) / 2) * scale);
  paintLayers({ ...p, view }, left, top, put, w, h, scale, img, ids, true);
  paintSprite({ ...p, view }, s, left, top, put, w, h, scale, img, ids);
  paintLayers({ ...p, view }, left, top, put, w, h, scale, img, ids);
}

// Layers share the piece's picture frame (same size, same origin), unless a
// layer names the picture it was drawn for (frame): then it is drawn with
// that picture's middle on the piece's middle, facing the way that picture
// faces on this wall (notes drawn for our board, pinned to a pack corkboard).
function framed(p, l, left, top, scale) {
  if (!l.frame) return { left, top, view: p.view };
  const fs = sprite(l.frame);
  const ps = sprite(p.view.src);
  if (!fs || !ps) return { left, top, view: p.view };
  const flip = p.it?.side ? Boolean(fs.faces && fs.faces !== p.it.side) : p.view.flip;
  const pc = p.view.flip ? ps.w - 1 - (ps.x0 + ps.x1) / 2 : (ps.x0 + ps.x1) / 2;
  const fc = flip ? fs.w - 1 - (fs.x0 + fs.x1) / 2 : (fs.x0 + fs.x1) / 2;
  return {
    left: left + Math.round((pc - fc) * scale),
    top: top + Math.round(((ps.y0 + ps.y1 - fs.y0 - fs.y1) / 2) * scale),
    view: { ...p.view, flip },
  };
}
let PARTS = null;
let REST = null;
function paintLayers(p, pLeft, pTop, put, w, h, scale, img, ids, under = false) {
  // Where each part is when nothing is pulled out.
  if (!under)
  for (const l of p.rest || p.layers || []) {
    const s = sprite(l.src);
    if (!s || l.part == null) continue;
    const { left, top, view } = framed(p, l, pLeft, pTop, scale);
    const sx0 = view.flip ? s.w - 1 - s.x1 : s.x0;
    const sx1 = view.flip ? s.w - 1 - s.x0 : s.x1;
    for (let y = Math.max(0, Math.floor(top + s.y0 * scale)); y < Math.min(h, Math.ceil(top + (s.y1 + 1) * scale)); y += 1) {
      for (let x = Math.max(0, Math.floor(left + sx0 * scale)); x < Math.min(w, Math.ceil(left + (sx1 + 1) * scale)); x += 1) {
        const fx = Math.floor((x - left) / scale);
        const sxp = view.flip ? s.w - 1 - fx : fx;
        const syp = Math.floor((y - top) / scale);
        if (sxp < 0 || syp < 0 || sxp >= s.w || syp >= s.h) continue;
        if (s.data[(syp * s.w + sxp) * 4 + 3] >= 128) REST[y * w + x] = l.part + 1;
      }
    }
  }
  for (const l of p.layers || []) {
    if (Boolean(l.under) !== under) continue;
    const s = sprite(l.src);
    if (!s) continue;
    const { left, top, view } = framed(p, l, pLeft, pTop, scale);
    paintSprite({ ...p, view: { ...view, src: l.src }, part: l.part, mul: l.mul }, s, left, top + Math.round((l.dy || 0) * scale), put, w, h, scale, img, ids);
  }
}

// A piece from the pack: its sprite stands centred on the tiles it covers,
// its lowest pixel on the front corner.
function drawSprite(p, put, w, h, ox, oy, scale, img, ids) {
  const v = p.view;
  // A member's own colour for the piece (a sofa, a chair): the pack's shading
  // kept, its colours swapped for this one.
  const raw = sprite(v.src);
  const s = p.recolor ? tinted(raw, p.recolor, bodyLum(raw)) : raw;
  const fw = (p.u1 - p.u0) / STEP;
  const fd = (p.v1 - p.v0) / STEP;
  const xb = ox + (p.u0 - p.v0);
  const yb = oy + (p.u0 + p.v0) / 2;
  const sx0 = v.flip ? s.w - 1 - s.x1 : s.x0;
  const sx1 = v.flip ? s.w - 1 - s.x0 : s.x1;
  const ax = s.anchor ? (v.flip ? s.w - s.anchor[0] : s.anchor[0]) : (sx0 + sx1 + 1) / 2;
  const ay = s.anchor ? s.anchor[1] : s.y1 + 1;
  const left = Math.round(xb + ((fw - fd) * TILE_W) / 4 - ax * scale + (v.dx || 0) * scale);
  const top = Math.round(yb + ((fw + fd) * TILE_H) / 2 - ay * scale + (v.dy || 0) * scale - (p.lift || 0) * scale);
  paintLayers(p, left, top, put, w, h, scale, img, ids, true);
  paintSprite(p, s, left, top, put, w, h, scale, img, ids);
  paintLayers(p, left, top, put, w, h, scale, img, ids);
  return top;
}

function paintSprite(p, s, left, top, put, w, h, scale, img, ids) {
  const ids0 = (o) => ids[o / 4];
  const v = p.view;
  const sx0 = v.flip ? s.w - 1 - s.x1 : s.x0;
  const sx1 = v.flip ? s.w - 1 - s.x0 : s.x1;
  const X0 = Math.max(0, Math.floor(left + sx0 * scale));
  const X1 = Math.min(w, Math.ceil(left + (sx1 + 1) * scale));
  const Y0 = Math.max(0, Math.floor(top + s.y0 * scale));
  const Y1 = Math.min(h, Math.ceil(top + (s.y1 + 1) * scale));
  for (let y = Y0; y < Y1; y += 1) {
    for (let x = X0; x < X1; x += 1) {
      if (p.ghost && (x + y) % 2) continue;
      const fx = Math.floor((x - left) / scale);
      const sxp = v.flip ? s.w - 1 - fx : fx;
      const syp = Math.floor((y - top) / scale);
      if (sxp < 0 || syp < 0 || sxp >= s.w || syp >= s.h) continue;
      // Only a part of the picture (the near armrest drawn again over
      // whoever sits in the seat): [x0, y0, x1, y1] in its own pixels.
      const c = p.clip;
      if (c && (sxp < c[0] || syp < c[1] || sxp > c[2] || syp > c[3])) continue;
      const k = (syp * s.w + sxp) * 4;
      const a = s.data[k + 3];
      if (!a) continue;
      // Soft shadows under a piece: blend them over what is already there.
      const o = (y * w + x) * 4;
      const t = [s.data[k], s.data[k + 1], s.data[k + 2]];
      // Grey layers take the owner's colour (multiply), lifted a little so
      // dark colours keep their shading.
      if (p.mul) {
        const m = HEX(p.mul);
        for (let c = 0; c < 3; c += 1) t[c] = Math.round((t[c] * (m[c] * 0.85 + 38)) / 255);
      }
      if (a < 255 && img.data[o + 3]) for (let c = 0; c < 3; c += 1) t[c] = Math.round((t[c] * a + img.data[o + c] * (255 - a)) / 255);
      if (a < 128) {
        if (!p.ghost) put(x, y, rgbHex(t), ids0(o));
        continue;
      }
      let col = rgbHex(t);
      if (p.ghost && p.tint === null) col = shade('#B0413E', (t[0] + t[1] + t[2]) / 765 - 0.5);
      else if (p.tint) col = shade(col, p.tint);
      put(x, y, col, p.id);
      if (PARTS) PARTS[y * w + x] = p.part == null ? 0 : p.part + 1;
    }
  }
}

function drawBox(b, put, w, h, ox, oy) {
  // Screen box around the piece.
  const corners = [
    [b.U0, b.V0, b.z1],
    [b.U1, b.V0, b.z0],
    [b.U0, b.V1, b.z0],
    [b.U1, b.V1, b.z0],
    [b.U1, b.V1, b.z1],
  ];
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const [U, V, z] of corners) {
    const sx = ox + (U - V);
    const sy = oy + (U + V) / 2 - z;
    x0 = Math.min(x0, sx);
    x1 = Math.max(x1, sx);
    y0 = Math.min(y0, sy - b.z1);
    y1 = Math.max(y1, sy);
  }
  const col = (c, face) => {
    let out = face === 'top' ? shade(c, 0.14) : face === 'right' ? shade(c, -0.22) : c;
    if (b.ghost) out = b.tint === null ? shade('#B0413E', face === 'top' ? 0.1 : -0.1) : shade(out, b.tint);
    else if (b.tint) out = shade(out, b.tint);
    return out;
  };
  for (let y = Math.max(0, Math.floor(y0) - 2); y < Math.min(h, Math.ceil(y1) + 2); y += 1) {
    for (let x = Math.max(0, Math.floor(x0) - 2); x < Math.min(w, Math.ceil(x1) + 2); x += 1) {
      if (b.ghost && (x + y) % 2) continue;
      const { px, ly } = iso(ox, oy, x, y);
      // Top face.
      let U = px + ly + b.z1;
      let V = ly - px + b.z1;
      if (U >= b.U0 && U < b.U1 && V >= b.V0 && V < b.V1) {
        put(x, y, b.rug ? (b.ghost || b.tint ? col(rugColor(b, U, V), 'top') : rugColor(b, U, V)) : col(b.color, 'top'), b.id, b.bi, 1);
        continue;
      }
      // Face turned right (U = U1).
      let z = b.U1 - px - ly;
      V = b.U1 - 2 * px;
      if (V >= b.V0 && V < b.V1 && z >= b.z0 && z < b.z1) {
        put(x, y, col(b.rug ? RUG_FRINGE : b.color, 'right'), b.id, b.bi, 2);
        continue;
      }
      // Face turned left (V = V1).
      z = b.V1 - ly + px;
      U = b.V1 + 2 * px;
      if (U >= b.U0 && U < b.U1 && z >= b.z0 && z < b.z1) put(x, y, col(b.rug ? RUG_FRINGE : b.color, 'left'), b.id, b.bi, 3);
    }
  }
}

// Screen pixel -> where on a wall, for moving windows: { side, at } in tiles.
export function wallAt(room, x, y) {
  const g = geometry(room);
  const { px, ly } = iso(g.ox, g.oy, x, y);
  const ua = Math.abs(px) - 0.5;
  const side = px > 0 ? 'right' : 'left';
  const len = side === 'right' ? g.nu : g.nv;
  const z = Math.abs(px) - ly;
  if (ua < 0 || ua >= len * 4 * K || z < 0 || z >= WALL_H) return null;
  return { side, at: ua / (4 * K), z: (z * 2) / K };
}

// The owner is always at home: a room without its avatar gets one on the
// free tile nearest the middle of the floor.
export function withAvatar(room) {
  if ((room.items || []).some((i) => i.type === 'avatar')) return room;
  const g = geometry(room);
  const onTile = (u, v) => onFloor(g, u * STEP, v * STEP);
  const cu = Math.floor(g.nu / 2);
  const cv = Math.floor(g.nv / 2);
  const tiles = [];
  for (let u = 0; u < g.nu; u += 1) for (let v = 0; v < g.nv; v += 1) tiles.push([u, v]);
  tiles.sort((a, b) => Math.abs(a[0] - cu) + Math.abs(a[1] - cv) - (Math.abs(b[0] - cu) + Math.abs(b[1] - cv)));
  for (const [u, v] of tiles) {
    const me = { id: 'avatar', type: 'avatar', u, v, z: 0, rot: 0 };
    if (fits(me, room.items || [], onTile)) return { ...room, items: [...(room.items || []), me] };
  }
  return room;
}
