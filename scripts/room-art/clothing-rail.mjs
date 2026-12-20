// Clothing rail: Metanoia's own piece (the pack has none). In the profile
// room it opens the wardrobe. 50 cm deep, 150 cm long (one tile by three),
// 160 cm high; the rail runs along v so the clothes face the light.
//
//   node scripts/room-art/clothing-rail.mjs
//
// writes public/assets/room/clothing-rail.png

import { mkdirSync } from 'node:fs';
import { canvas, box, slab, part, line, shadow, finish, save, project, LINE, SHADE, HI } from './iso.mjs';
import { RAMPS } from './palette.mjs';

const c = canvas(80, 104, 56, 68);
const P = (u, v, z) => project(c, u, v, z);

// Contact shadows under the feet, cast a little to the right, as the
// pack does; the clothes hang free and cast none.
shadow(c, [P(0, 0, 0), P(8, 0, 0), P(8, 3, 0), P(0, 3, 0)]);
shadow(c, [P(0, 21, 0), P(8, 21, 0), P(8, 24, 0), P(0, 24, 0)]);

const frame = { group: 'frame' };
// Back end: foot and upright.
box(c, RAMPS.graphite, 0, 7, 1, 2, 0, 2, frame);
box(c, RAMPS.chrome, 3, 4, 1, 2, 2, 63, frame);
// The bar.
box(c, RAMPS.chrome, 3, 4, 1, 23, 61, 63, frame);

// Garments, back to front. Shapes are in (u, z): shoulders slope down
// from the hanger, hems are straight. About 45 cm across the shoulders.
const shape = (a, b, hem) => [[a, 52], [a + 2, 55], [b - 2, 55], [b, 52], [b, hem], [a, hem]];
const CLOTHES = [
  { ramp: RAMPS.ink, shape: shape(0, 8, 22), kind: 'hoodie' },
  { ramp: RAMPS.sand, shape: shape(0, 7, 12), kind: 'coat' },
  { ramp: RAMPS.paper, shape: shape(0, 7, 30), kind: 'tee' },
  { ramp: RAMPS.teal, shape: shape(0, 8, 26), kind: 'shirt' },
  { ramp: RAMPS.ember, shape: shape(0, 7, 30), kind: 'tee' },
  { ramp: RAMPS.ink, shape: shape(0, 7, 30), kind: 'tee' },
];
CLOTHES.forEach((g, i) => {
  const v = 3 + i * 3;
  const id = slab(c, g.ramp, v, 1, g.shape);
  const F = (u, z) => P(u, v + 1, z);
  const [a, top] = g.shape[0];
  const [b, , hem] = [g.shape[3][0], 0, g.shape[4][1]];
  const mid = (a + b) / 2;
  // Light catches the left edge; a fold falls to the hem.
  line(c, id, F(a + 0.5, top - 1), F(a + 0.5, hem + 1), HI);
  line(c, id, F(b - 1.5, hem + 8), F(b - 1.5, hem + 1), SHADE);
  if (g.kind === 'hoodie') {
    line(c, id, F(mid - 1.5, 54), F(mid, 52), SHADE);
    line(c, id, F(mid, 52), F(mid + 1.5, 54), SHADE);
    line(c, id, F(a + 2, 31), F(b - 2, 31), SHADE);
  } else if (g.kind === 'coat' || g.kind === 'shirt') {
    line(c, id, F(mid, 53), F(mid, hem + 1), SHADE);
  } else {
    line(c, id, F(mid - 1, 54), F(mid + 1, 54), SHADE);
  }
  // Hanger hook over the bar.
  const hook = part(c, RAMPS.chrome);
  line(c, hook, P(3.5, v + 1, 56), P(3.5, v + 1, 62), LINE);
});

// Front end.
box(c, RAMPS.chrome, 3, 4, 22, 23, 2, 63, frame);
box(c, RAMPS.graphite, 0, 7, 22, 23, 0, 2, frame);

finish(c);
mkdirSync('public/assets/room', { recursive: true });
save(c, 'public/assets/room/clothing-rail.png');
console.log('public/assets/room/clothing-rail.png');
