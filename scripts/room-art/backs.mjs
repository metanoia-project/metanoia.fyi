// Sides the TINY-HOUSE! pack does not draw: the backs of its sofas, bean
// bag and single-view chairs, and the front of the office chair it draws
// only from behind. With them every seat can be turned all four ways.
//
// Drawn from scratch with our own painter, in colours matched to the pack
// piece. They are kept with the pack, not in the repository
// (public/vendor is not committed: see docs/profile.md):
//
//   public/vendor/tiny-house/_drawn/<name>.png
//
// A drawn side is the pack piece turned a quarter, as the pack's own B
// sides are (Sofa_4_B): its long side runs along v and its front faces -u,
// so the back shows on the +u face. The room mirrors each picture for the
// other two sides.
//
//   node scripts/room-art/backs.mjs

import { mkdirSync } from 'node:fs';
import { canvas, box, disc, part, line, shadow, finish, save, project, TOP, LIT, SHADE, LINE } from './iso.mjs';

const DIR = 'public/vendor/tiny-house/_drawn';

// Ramps: highlight, top, lit side, shaded side, outline.
const TEAL = ['#6fb0ad', '#448888', '#2e686f', '#1e4b55', '#020205'];
const LEGS = ['#6e6244', '#6e6244', '#444337', '#2a2a22', '#020205'];
const BAG = ['#e0a156', '#ce8c55', '#b9803f', '#9c6037', '#3c1300'];
const BLANKET = ['#f08a7e', '#cc4036', '#cc4036', '#8e2a24', '#300016'];
const BLANKET2 = ['#9cc89e', '#609062', '#609062', '#3f6a41', '#102010'];
const BLACK = ['#5f5e5e', '#313030', '#222020', '#191717', '#000000'];
const RED = ['#e06a60', '#b33831', '#b33831', '#6e2727', '#1a0505'];
const STEEL = ['#dde7e9', '#a8b0b2', '#868c8d', '#45464c', '#14100d'];
const PURPLE = ['#b87ce2', '#8948b7', '#743e99', '#4e2275', '#010000'];
const OAK = ['#a07e60', '#8a674c', '#714f34', '#4b2e11', '#14100d'];

// Chairs are drawn in small units and scaled to the pack piece they match.
let K = 1;
let KZ = 1;
const B = (c, ramp, u0, u1, v0, v1, z0, z1, o) => box(c, ramp, u0 * K, u1 * K, v0 * K, v1 * K, z0 * KZ, z1 * KZ, o);
const PK = (c, u, v, z = 0) => project(c, u * K, v * K, z * KZ);

// A sofa seen from behind. depth along u (front at u = 0), width along v;
// arms on both ends or none; heights in px.
function sofa({ depth, width, arms = true, back = 46, arm = 26, seat = 17, base = 3, backT = 5 }) {
  const c = canvas(128, 128, 64 + width - depth, Math.round(64 - (depth + width) / 2 + back / 2));
  const a = arms ? 4 : 0;
  // Legs at the four corners.
  const legs = (near) => {
    for (const [u, v] of near ? [[depth - 2, 0], [depth - 2, width - 2], [0, width - 2]] : [[0, 0]]) box(c, LEGS, u, u + 2, v, v + 2, 0, base);
  };
  legs(false);
  box(c, TEAL, 0, depth, a, width - a, base, seat - 4, { group: 'base' });
  // Seat cushions, seen over the far arm and past the backrest.
  const n = Math.max(1, Math.round((width - 2 * a) / 16));
  const cw = (width - 2 * a) / n;
  for (let i = 0; i < n; i += 1) box(c, TEAL, 0, depth - backT, a + i * cw, a + (i + 1) * cw, seat - 4, seat);
  if (arms) box(c, TEAL, 0, depth, 0, a, base, arm);
  // The backrest: its back is the big face towards the viewer.
  const br = box(c, TEAL, depth - backT, depth, a, width - a, base, back, { front: 'u' });
  // A seam across the back where the cushion sits on the frame.
  const P = (v, z) => project(c, depth, v, z);
  line(c, br, P(a + 0.5, seat), P(width - a - 0.5, seat), SHADE);
  if (arms) box(c, TEAL, 0, depth, width - a, width, base, arm);
  legs(true);
  finish(c);
  return c;
}

// The corner sofa: a long sofa with a chaise out in front at one end.
function corner() {
  const depth = 16;
  const chaise = 12;
  const width = 56;
  const c = canvas(256, 256, 128 + width - chaise - depth, 104);
  const [base, seat, arm, back] = [3, 15, 22, 36];
  const U = chaise; // the main body starts behind the chaise
  for (const [u, v] of [[0, 0], [U, 18]]) box(c, LEGS, u, u + 2, v, v + 2, 0, base);
  // The chaise, out towards -u at the low-v end.
  box(c, TEAL, 0, U + 1, 0, 18, base, seat - 4, { group: 'base' });
  box(c, TEAL, 0, U + 1, 0, 18, seat - 4, seat);
  box(c, TEAL, 0, U, 0, 3, base, seat + 4);
  // The main body.
  box(c, TEAL, U, U + depth, 0, width - 4, base, seat - 4, { group: 'base' });
  for (let i = 0; i < 3; i += 1) box(c, TEAL, U, U + depth - 5, 18 + i * 11.3, 18 + (i + 1) * 11.3, seat - 4, seat);
  const br = box(c, TEAL, U + depth - 5, U + depth, 0, width - 4, base, back, { front: 'u' });
  const P = (v, z) => project(c, U + depth, v, z);
  line(c, br, P(0.5, seat), P(width - 4.5, seat), SHADE);
  box(c, TEAL, U, U + depth, width - 4, width, base, arm);
  for (const [u, v] of [[U + depth - 2, 0], [U + depth - 2, width - 2]]) box(c, LEGS, u, u + 2, v, v + 2, 0, base);
  finish(c);
  return c;
}

// The bean bag from behind: a soft sack, high at the back (towards the
// viewer, +u) where it holds the sitter, low at the front, a blanket
// thrown over the front lip. Drawn as columns of a height field, far to
// near, each lit by its slope.
function beanBag() {
  const c = canvas(64, 80, 32, 50);
  const bag = part(c, BAG);
  const bl = part(c, BLANKET);
  const R = 7;
  const height = (u, v) => {
    const du = (u - 7.5) / R;
    const dv = (v - 7.5) / R;
    const r2 = du * du + dv * dv;
    if (r2 > 1) return -1;
    const dome = 17 * (1 - r2) ** 0.35;
    // The back rises; the seat dips in front of it.
    const ridge = 10 * Math.exp(-(((du - 0.35) / 0.55) ** 2)) * Math.max(0, 1 - dv * dv);
    const dip = 5 * Math.exp(-(((du + 0.15) / 0.4) ** 2) - ((dv / 0.55) ** 2));
    return dome + ridge - dip;
  };
  const blanket = (u, v) => u < 6 && u > 1 && Math.abs(v - 8.5) < 3;
  shadow(c, [project(c, 0, 0, 0), project(c, 15, 0, 0), project(c, 15, 15, 0), project(c, 0, 15, 0)], '#18191b', 100);
  const pts = [];
  for (let u = 0; u <= 15; u += 0.25) for (let v = 0; v <= 15; v += 0.25) pts.push([u, v]);
  pts.sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
  for (const [u, v] of pts) {
    const h = height(u, v);
    if (h < 0) continue;
    const gu = height(u + 0.5, v) - height(u - 0.5, v);
    const gv = height(u, v + 0.5) - height(u, v - 0.5);
    const id = blanket(u, v) ? bl : bag;
    // Sides facing the viewer: lit towards +v, shaded towards +u.
    const side = -gv > -gu ? LIT : SHADE;
    const [x, y0] = project(c, u, v, 0).map(Math.round);
    const y1 = Math.round(project(c, u, v, h)[1]);
    for (let y = y0; y > y1; y -= 1) {
      if (x < 0 || y < 0 || x >= c.w || y >= c.h) continue;
      const tone = y === y1 + 1 && Math.abs(gu) + Math.abs(gv) < 2 ? TOP : side;
      polyFill(c, id, [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]], tone);
    }
  }
  // A stripe across the blanket.
  const st = part(c, BLANKET2, { noOutline: true });
  for (let v = 6; v <= 12; v += 0.25) {
    const [x, y] = project(c, 4, v, height(4, v)).map(Math.round);
    polyFill(c, st, [[x, y + 1], [x + 1, y + 1], [x + 1, y + 2], [x, y + 2]], LIT);
  }
  finish(c);
  return c;
}

// The office chair from the front: a high black back with red trim, padded
// seat, arms, a five-spoke base. Its front faces +v (down-left).
function officeChairFront() {
  [K, KZ] = [1.15, 1.33];
  const c = canvas(64, 96, 32, 66);
  const P = (u, v, z) => PK(c, u, v, z);
  shadow(c, [P(-1, -1, 0), P(9, -1, 0), P(9, 9, 0), P(-1, 9, 0)], '#18191b', 100);
  // Spokes and casters.
  const sp = part(c, BLACK);
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    const [u, v] = [4 + 4 * Math.cos(a), 4 + 4 * Math.sin(a)];
    line(c, sp, P(4, 4, 3), P(u, v, 2), LIT);
    line(c, sp, P(4, 4, 2), P(u, v, 1), SHADE);
    const [x, y] = P(u, v, 0).map(Math.round);
    line(c, sp, [x - 1, y], [x, y], SHADE);
  }
  B(c, STEEL, 3.5, 4.5, 3.5, 4.5, 3, 14);
  // Seat.
  B(c, BLACK, 0, 8, 1, 8, 14, 18, { group: 'seat' });
  B(c, RED, 0.5, 7.5, 1.5, 7.8, 18, 19, { group: 'seat' });
  // Back, behind the seat (low v), high.
  B(c, BLACK, 0.5, 7.5, 0, 2, 16, 44, { group: 'back' });
  B(c, RED, 0.2, 1.2, 1.6, 2.3, 18, 42, { group: 'back' });
  B(c, RED, 6.8, 7.8, 1.6, 2.3, 18, 42, { group: 'back' });
  B(c, BLACK, 1.5, 6.5, 1.6, 2.4, 34, 38, { noOutline: true });
  // Arms.
  for (const u of [-0.5, 7.5]) {
    B(c, BLACK, u + 0.3, u + 0.7, 4, 5, 18, 23);
    B(c, BLACK, u, u + 1, 2, 7, 23, 25);
  }
  finish(c);
  return c;
}

// The plastic chair from behind: its moulded back nearest the viewer.
function plasticChairBack() {
  [K, KZ] = [1.2, 1.3];
  const c = canvas(64, 96, 32, 66);
  const P = (u, v, z) => PK(c, u, v, z);
  shadow(c, [P(-1, -1, 0), P(9, -1, 0), P(9, 9, 0), P(-1, 9, 0)], '#18191b', 100);
  for (const [u, v] of [[0.5, 0.5], [0.5, 6.5]]) B(c, PURPLE, u, u + 1, v, v + 1, 0, 14);
  B(c, PURPLE, 0, 7, 0, 8, 14, 16, { group: 'seat' });
  for (const [u, v] of [[6, 0.5], [6, 6.5]]) B(c, PURPLE, u, u + 1, v, v + 1, 0, 14);
  // The back, a slab across v at the +u edge, with two holes.
  const id = part(c, PURPLE);
  const shape = [[0, 15], [8, 15], [8.5, 32], [7, 36], [1, 36], [-0.5, 32]];
  const at = (u) => shape.map(([v, z]) => P(u, v, z));
  polyFill(c, id, at(6.6), LIT);
  polyFill(c, id, at(7.6), SHADE);
  for (const v0 of [2, 5]) {
    const hole = [[v0, 25], [v0 + 1.5, 25], [v0 + 1.5, 31], [v0, 31]].map(([v, z]) => P(7.6, v, z));
    polyFill(c, id, hole, LINE);
  }
  finish(c);
  return c;
}

// The school teacher's chair from behind: a wooden back on two steel
// posts, the seat beyond it.
function teacherChairBack() {
  [K, KZ] = [1.1, 1.25];
  const c = canvas(64, 96, 32, 66);
  const P = (u, v, z) => PK(c, u, v, z);
  shadow(c, [P(-1, -1, 0), P(9, -1, 0), P(9, 9, 0), P(-1, 9, 0)], '#18191b', 100);
  B(c, STEEL, 0, 7, 0.5, 1.3, 0, 1);
  B(c, STEEL, 0.5, 1.3, 0.5, 7.5, 13, 14);
  B(c, STEEL, 0, 7, 6.7, 7.5, 0, 1);
  for (const v of [0.5, 6.7]) B(c, STEEL, 0.6, 1.3, v, v + 0.8, 0, 14);
  B(c, OAK, 0, 7, 0, 8, 14, 16);
  for (const v of [0.8, 6.2]) B(c, STEEL, 6.4, 7.2, v, v + 0.8, 0, 30);
  B(c, OAK, 6.6, 7.8, -0.3, 8.3, 24, 34, { front: 'u' });
  finish(c);
  return c;
}

// A filled polygon in a part (iso.mjs keeps fill to itself).
function polyFill(c, id, poly, tone) {
  const xs = poly.map((p) => p[0]);
  const ys = poly.map((p) => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y += 1) {
    for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x += 1) {
      let ins = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
        const [xi, yi] = poly[i];
        const [xj, yj] = poly[j];
        if (yi > y + 0.5 !== yj > y + 0.5 && x + 0.5 < ((xj - xi) * (y + 0.5 - yi)) / (yj - yi) + xi) ins = !ins;
      }
      if (!ins || x < 0 || y < 0 || x >= c.w || y >= c.h) continue;
      const k = y * c.w + x;
      const ramp = c.parts[id];
      const h = ramp[tone];
      c.rgb.set([1, 3, 5].map((o) => parseInt(h.slice(o, o + 2), 16)), k * 3);
      c.alpha[k] = 255;
      c.part[k] = id;
      c.face[k] = tone;
    }
  }
}

const DRAWN = {
  'Sofa_1_back': () => sofa({ depth: 16, width: 24 }),
  'Sofa_1_A_back': () => sofa({ depth: 16, width: 16, arms: false }),
  'Sofa_1_B_back': () => sofa({ depth: 24, width: 16, arms: false, backT: 5 }),
  'Sofa_2_A_back': () => sofa({ depth: 16, width: 32 }),
  'Sofa_2_B_back': corner,
  'Cozy_Sofa_back': beanBag,
  'Office_Main_Chair_front': officeChairFront,
  'Chair_7_back': plasticChairBack,
  'Teacher_Chair_back': teacherChairBack,
};

mkdirSync(DIR, { recursive: true });
for (const [name, draw] of Object.entries(DRAWN)) save(draw(), `${DIR}/${name}.png`);
console.log(`${DIR}: ${Object.keys(DRAWN).join(', ')}`);
