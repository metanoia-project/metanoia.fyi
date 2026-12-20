// Small table with a yo-yo box: Metanoia's own piece. One floor tile,
// 56 x 72 px (drawn a little larger than life, as the pack does). The yo-yos stand upright in an open box, two rows of three,
// each its own layer so the room can lift one on hover. Yo-yos are grey:
// the room tints them (multiply) to the thing they stand for.
//
// Layers share one canvas and origin. Draw base.png, then yoyo-0.png ..
// yoyo-5.png (back row right to left, then front row right to left: far to
// near). On hover draw yoyo-N-hover.png (4 px higher) instead.
//
//   node scripts/room-art/yoyo-table.mjs

import { mkdirSync } from 'node:fs';
import { canvas, box, part, set, shadow, finish, save, project, TOP, SHADE, HI } from './iso.mjs';
import { RAMPS } from './palette.mjs';

const DIR = 'public/assets/room/yoyo-table';
const make = () => canvas(56, 72, 28, 46);
const T = 20; // table top height, px

mkdirSync(DIR, { recursive: true });

// Base: table and the open box with a step for the back row.
{
  const c = make();
  const P = (u, v, z) => project(c, u, v, z);
  shadow(c, [P(0, 0, 0), P(11, 0, 0), P(11, 10, 0), P(0, 10, 0)]);
  const t = { group: 'table' };
  for (const [u, v] of [[0.5, 0.5], [8.5, 0.5], [0.5, 8.5], [8.5, 8.5]]) box(c, RAMPS.wood, u, u + 1, v, v + 1, 0, T - 2, t);
  box(c, RAMPS.wood, 0, 10, 0, 10, T - 2, T, t);
  const b = { group: 'box' };
  box(c, RAMPS.graphite, 1, 9, 0.5, 9.5, T, T + 1, b);
  box(c, RAMPS.graphite, 1, 5, 0.5, 9.5, T + 1, T + 4, b);
  box(c, RAMPS.graphite, 1, 9, 0.5, 1, T + 1, T + 3, b);
  box(c, RAMPS.graphite, 1, 9, 9, 9.5, T + 1, T + 3, b);
  box(c, RAMPS.graphite, 8.5, 9, 0.5, 9.5, T + 1, T + 3, b);
  finish(c);
  save(c, `${DIR}/base.png`);
}

// A yo-yo standing upright, its face to the viewer. Small round things
// read best drawn round on screen, as the pack draws its clocks and plates.
function yoyo(c, u, v, zc) {
  const id = part(c, RAMPS.tint);
  const [cx, cy] = project(c, u, v, zc).map(Math.round);
  const R = 3.6;
  for (let y = -4; y <= 4; y += 1) {
    for (let x = -4; x <= 5; x += 1) {
      // The far half shows a pixel to the right: the yo-yo's width.
      const d0 = Math.hypot(x + 0.5, y + 0.5);
      const d1 = Math.hypot(x - 0.5, y + 0.5);
      if (d0 <= R) set(c, id, cx + x, cy + y, d0 > 2.4 ? TOP : d0 > 1.4 ? SHADE : TOP);
      else if (d1 <= R) set(c, id, cx + x, cy + y, SHADE);
    }
  }
  set(c, id, cx, cy, HI);
  set(c, id, cx - 2, cy - 3, HI);
  set(c, id, cx - 3, cy - 2, HI);
}

const SPOTS = [
  [3, 2.2, T + 4 + 4],
  [3, 5, T + 4 + 4],
  [3, 7.8, T + 4 + 4],
  [6.5, 2.2, T + 1 + 4],
  [6.5, 5, T + 1 + 4],
  [6.5, 7.8, T + 1 + 4],
];
SPOTS.forEach(([u, v, z], i) => {
  for (const hover of [false, true]) {
    const c = make();
    yoyo(c, u, v, z + (hover ? 4 : 0));
    finish(c);
    save(c, `${DIR}/yoyo-${i}${hover ? '-hover' : ''}.png`);
  }
});
console.log(`${DIR}: base, yoyo-0..5 (+ -hover); 56 x 72 px`);
