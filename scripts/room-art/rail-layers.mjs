// The clothing rail in layers, for the profile room: the frame, then one
// layer per wardrobe slot, so each piece can turn to the viewer on hover.
// Clothes are grey: the room tints them to the owner's avatar colours
// (multiply), so the frame and hooks, which are not tinted, are in base.
// The one-piece clothing-rail.png (clothing-rail.mjs) stays as the builder's
// stand-in.
//
// All layers are 80 x 104 px with the same origin as clothing-rail.png. Draw
// base.png, then the slots in this order (far to near), then front.png:
//
//   0 hoodie  1 logo-tee  2 tee  3 jeans  4 shorts  5 skirt
//   6 sneakers  7 socks  8 glasses
//
// public/assets/room/clothing-rail/<slot>.png on the rail, and
// <slot>-hover.png turned to face the viewer (sneakers and glasses lifted):
// on hover draw the -hover layer instead, after front.png.
//
//   node scripts/room-art/rail-layers.mjs

import { mkdirSync } from 'node:fs';
import { canvas, box, slab, slabU, part, line, shadow, finish, save, project, LINE, SHADE, HI } from './iso.mjs';
import { RAMPS } from './palette.mjs';

const DIR = 'public/assets/room/clothing-rail';
const G = RAMPS.tint;
const make = () => canvas(80, 104, 56, 68);
const frame = { group: 'frame' };

// Slots, far to near, with where they hang along the bar (v).
const HANG = ['hoodie', 'logo-tee', 'tee', 'jeans', 'shorts', 'skirt', null, 'socks', null];
const SLOTS = ['hoodie', 'logo-tee', 'tee', 'jeans', 'shorts', 'skirt', 'sneakers', 'socks', 'glasses'];
const V = { hoodie: 3, 'logo-tee': 5.5, tee: 8, jeans: 10.5, shorts: 13, skirt: 15.5, socks: 18.5, glasses: 21 };

// Shapes across the garment (s, centred on the hanger) and height z.
const tee = [[-4.5, 52], [-2, 55], [2, 55], [4.5, 52], [4.5, 48], [3.5, 47], [3.5, 30], [-3.5, 30], [-3.5, 47], [-4.5, 48]];
const SHAPES = {
  hoodie: [[-4.5, 51], [-2, 55], [2, 55], [4.5, 51], [4.5, 24], [-4.5, 24]],
  'logo-tee': tee,
  tee,
  jeans: [[-3, 55], [3, 55], [3, 14], [0.5, 14], [0, 40], [-0.5, 14], [-3, 14]],
  shorts: [[-3, 55], [3, 55], [3.5, 38], [0.5, 38], [0, 46], [-0.5, 38], [-3.5, 38]],
  skirt: [[-2.5, 55], [2.5, 55], [4, 32], [-4, 32]],
  socks: [[-3, 54], [-1, 54], [-1, 44], [-3.5, 42], [-3.5, 44], [-3, 46], [-3, 54]],
  socks2: [[1, 54], [3, 54], [3, 46], [0.5, 42], [0.5, 44], [1, 46]],
};

// Details, as [s0, z0, s1, z1, tone].
const DETAILS = {
  hoodie: [[-1.5, 54, 0, 51, SHADE], [0, 51, 1.5, 54, SHADE], [-2.5, 33, 2.5, 33, SHADE], [-4, 27, 4, 27, SHADE]],
  'logo-tee': [[-1, 54, 1, 54, SHADE], [-1, 49, 1, 49, LINE], [-1, 48, 1, 48, LINE], [-1, 47, 1, 47, LINE]],
  tee: [[-1, 54, 1, 54, SHADE]],
  jeans: [[-3, 52, 3, 52, SHADE], [0, 52, 0, 41, SHADE], [-2.5, 50, -1.5, 47, SHADE], [2.5, 50, 1.5, 47, SHADE]],
  shorts: [[-3, 52, 3, 52, SHADE], [0, 52, 0, 47, SHADE]],
  skirt: [[-2.5, 52, 2.5, 52, SHADE], [-1, 50, -2, 33, SHADE], [1, 50, 2, 33, SHADE]],
  socks: [[-3, 52, -1, 52, SHADE]],
  socks2: [[1, 52, 3, 52, SHADE]],
};

// A hanging piece, on the rail (in the plane of v) or turned to the viewer
// (in the plane of u, across the bar).
function hang(c, kind, v, turned) {
  const one = (name) => {
    const pts = SHAPES[name];
    const id = turned
      ? slabU(c, G, 4, 1, pts.map(([s, z]) => [v - s, z - 2]))
      : slab(c, G, v, 1, pts.map(([s, z]) => [3.5 + s, z]));
    const F = turned ? (s, z) => project(c, 5, v - s, z - 2) : (s, z) => project(c, 3.5 + s, v + 1, z);
    // Light on the leading edge.
    const [s0] = pts[0];
    line(c, id, F(s0 + 0.5, pts[0][1] - 1), F(s0 + 0.5, Math.min(...pts.map((p) => p[1])) + 1), HI);
    for (const [a, za, b, zb, tone] of DETAILS[name] || []) line(c, id, F(a, za), F(b, zb), tone);
  };
  one(kind);
  if (kind === 'socks') one('socks2');
}

function sneakers(c, lift) {
  for (const u of [1, 5]) {
    const id = box(c, G, u, u + 3, 17, 21, lift, lift + 3);
    box(c, RAMPS.paper, u, u + 3, 17, 21, lift, lift + 1, { noHi: true });
    line(c, id, project(c, u + 1, 21, lift + 3), project(c, u + 2, 21, lift + 3), SHADE);
  }
}

function glasses(c, lift) {
  // Hung by one arm from the bar: two lenses and a bridge, across u.
  const id = part(c, G);
  for (const u0 of [1.5, 4.5]) {
    const L = [[u0, 54], [u0 + 2, 54], [u0 + 2, 51], [u0, 51]].map(([u, z]) => project(c, u, V.glasses, z + lift));
    line(c, id, L[0], L[1], LINE);
    line(c, id, L[1], L[2], LINE);
    line(c, id, L[2], L[3], LINE);
    line(c, id, L[3], L[0], LINE);
  }
  line(c, id, project(c, 3.5, V.glasses, 53 + lift), project(c, 4.5, V.glasses, 53 + lift), LINE);
  line(c, id, project(c, 3.5, V.glasses, 56 + lift), project(c, 3.5, V.glasses, 61), LINE);
}

mkdirSync(DIR, { recursive: true });

// Base: shadows, back foot and upright, bar, the hooks.
{
  const c = make();
  const P = (u, v, z) => project(c, u, v, z);
  shadow(c, [P(0, 0, 0), P(8, 0, 0), P(8, 3, 0), P(0, 3, 0)]);
  shadow(c, [P(0, 21, 0), P(8, 21, 0), P(8, 24, 0), P(0, 24, 0)]);
  box(c, RAMPS.graphite, 0, 7, 1, 2, 0, 2, frame);
  box(c, RAMPS.chrome, 3, 4, 1, 2, 2, 63, frame);
  box(c, RAMPS.chrome, 3, 4, 1, 23, 61, 63, frame);
  for (const k of HANG.filter(Boolean)) {
    const hook = part(c, RAMPS.chrome);
    line(c, hook, P(3.5, V[k] + 1, 56), P(3.5, V[k] + 1, 62), LINE);
    // The hanger's shoulders.
    line(c, hook, P(0.5, V[k] + 1, 54), P(3.5, V[k] + 1, 56), LINE);
    line(c, hook, P(3.5, V[k] + 1, 56), P(6.5, V[k] + 1, 54), LINE);
  }
  finish(c);
  save(c, `${DIR}/base.png`);
}

// Front: near upright and foot.
{
  const c = make();
  box(c, RAMPS.chrome, 3, 4, 22, 23, 2, 63, frame);
  box(c, RAMPS.graphite, 0, 7, 22, 23, 0, 2, frame);
  finish(c);
  save(c, `${DIR}/front.png`);
}

for (const slot of SLOTS) {
  for (const hover of [false, true]) {
    const c = make();
    if (slot === 'sneakers') sneakers(c, hover ? 4 : 0);
    else if (slot === 'glasses') glasses(c, hover ? 3 : 0);
    else hang(c, slot, V[slot], hover);
    finish(c);
    save(c, `${DIR}/${slot}${hover ? '-hover' : ''}.png`);
  }
}
console.log(`${DIR}: base, ${SLOTS.join(', ')} (+ -hover), front; 80 x 104 px`);
