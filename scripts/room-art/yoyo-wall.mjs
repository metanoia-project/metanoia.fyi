// Yo-yo wall case: Metanoia's own wall piece, the wall version of the cell
// case from the first My items. A black case hung on a wall, six cells in
// two rows, a yo-yo in each cell standing with its face to the room. The
// yo-yos are grey: the room tints them (multiply) to the owner's yo-yos.
// In the room a click opens the case from My items.
//
// Drawn for the right-hand wall (the face looks down-left), like the note
// board; for the other wall the room flips every layer.
//
// Two tiles wide. Layers are 80 x 88 px with one origin. Draw base.png, then yoyo-0.png ..
// yoyo-5.png (top row left to right, then the bottom row); on hover draw
// yoyo-N-hover.png (pulled out of its cell towards the room) instead, last.
//
//   node scripts/room-art/yoyo-wall.mjs

import { mkdirSync } from 'node:fs';
import { canvas, box, slab, part, set, finish, save, project, TOP, LIT, SHADE, HI } from './iso.mjs';
import { RAMPS } from './palette.mjs';

const DIR = 'public/assets/room/yoyo-wall';
const make = () => canvas(80, 88, 8, 50);
const CASE = ['#5a5a5a', '#2a2a2a', '#1e1e1e', '#121212', '#030303'];
const INSIDE = ['#3a3a3a', '#161616', '#111111', '#0b0b0b', '#030303'];
const W = 30; // width along the wall, units
const H = 40; // height, px
const D = 4; // depth out of the wall, units
const COLS = [[0.8, 10], [10.4, 19.6], [20, 29.2]];
const ROWS = [[21, 38], [2, 19]];

mkdirSync(DIR, { recursive: true });

{
  const c = make();
  // The back of the case, then every cell's floor and walls, then the
  // frame round the front.
  slab(c, INSIDE, 0, 0.6, [[0, 0], [W, 0], [W, H], [0, H]], { group: 'case' });
  box(c, CASE, 0, W, 0, D, 0, 2, { group: 'case' });
  box(c, CASE, 0, W, 0, D, 19, 21, { group: 'case' });
  for (const u of [10, 19.6]) box(c, CASE, u, u + 0.4, 0, D, 0, H, { group: 'case' });
  box(c, CASE, 0, 0.8, 0, D, 0, H, { group: 'case' });
  box(c, CASE, W - 0.8, W, 0, D, 0, H, { group: 'case' });
  box(c, CASE, 0, W, 0, D, H - 2, H, { group: 'case' });
  finish(c);
  save(c, `${DIR}/base.png`);
}

// A yo-yo upright in a cell, its face to the room: a round face in the
// plane of the wall, a darker rim to one side for its width, a hub and a
// light glint at the top left.
function yoyo(c, u, z, v) {
  const id = part(c, RAMPS.tint);
  const R = 5.2; // in px, measured on screen
  const [cx, cy] = project(c, u, v, z).map(Math.round);
  for (let y = -7; y <= 7; y += 1) {
    for (let x = -7; x <= 8; x += 1) {
      const d0 = Math.hypot(x + 0.5, y + 0.5);
      const d1 = Math.hypot(x - 0.5, y - 0.5);
      if (d0 <= R) set(c, id, cx + x, cy + y, d0 > 4 ? LIT : d0 > 1.6 ? TOP : SHADE);
      else if (d1 <= R) set(c, id, cx + x, cy + y, SHADE);
    }
  }
  for (const [x, y] of [[-3, -2], [-2, -3], [-1, -4], [-4, -1]]) set(c, id, cx + x, cy + y, HI);
}

const SPOTS = [];
for (const [z0, z1] of ROWS) for (const [u0, u1] of COLS) SPOTS.push([(u0 + u1) / 2, (z0 + z1) / 2]);
SPOTS.forEach(([u, z], i) => {
  for (const hover of [false, true]) {
    const c = make();
    yoyo(c, u, z + (hover ? 1 : 0), hover ? D + 3 : 2);
    finish(c);
    save(c, `${DIR}/yoyo-${i}${hover ? '-hover' : ''}.png`);
  }
});
console.log(`${DIR}: base, yoyo-0..5 (+ -hover); 80 x 88 px`);
