// Board for notes: Metanoia's own wall piece. A cork board with a small
// ledge, 1 m wide, hung on a wall like the pack's wall pieces; each note is
// its own layer so the room can pull one forward on hover.
//
// Drawn for the wall whose top edge runs down to the right (the right-hand
// wall; the board's face looks down-left). For the other wall flip every
// layer horizontally.
//
// Layers are 48 x 56 px with one origin. Draw base.png, then note-0.png ..
// note-5.png; on hover draw note-N-hover.png (pulled off the board towards
// the room and up) instead, last.
//
//   node scripts/room-art/note-board.mjs

import { mkdirSync } from 'node:fs';
import { canvas, box, slab, part, line, set, finish, save, project, LINE, SHADE, HI } from './iso.mjs';
import { RAMPS } from './palette.mjs';

const DIR = 'public/assets/room/note-board';
const make = () => canvas(48, 56, 8, 38);
const CORK = ['#e2b27a', '#c9935a', '#c08a52', '#9a6a3a', '#3c1f0a'];
const NOTES = [
  { u: 1.5, z: 18, ramp: ['#fff6b0', '#ffe96a', '#f6dc5a', '#c9a92a', '#4a3a08'], pin: RAMPS.wine },
  { u: 6.5, z: 20, ramp: RAMPS.paper, pin: RAMPS.teal },
  { u: 11, z: 17, ramp: ['#ffd3dc', '#f7a8b8', '#f09aac', '#c46a80', '#4a1622'], pin: RAMPS.ink },
  { u: 2.5, z: 8, ramp: ['#d8f5df', '#a8e6b8', '#9adcab', '#5aa36e', '#123a1e'], pin: RAMPS.ember },
  { u: 7.5, z: 9, ramp: ['#fff6b0', '#ffe96a', '#f6dc5a', '#c9a92a', '#4a3a08'], pin: RAMPS.teal },
  { u: 12, z: 7, ramp: RAMPS.paper, pin: RAMPS.wine },
];

mkdirSync(DIR, { recursive: true });

{
  const c = make();
  const frame = slab(c, RAMPS.wood, 0, 1, [[0, 0], [16, 0], [16, 28], [0, 28]], { group: 'board' });
  const F = (u, z) => project(c, u, 1, z);
  line(c, frame, F(0.5, 27), F(15.5, 27), HI);
  const cork = slab(c, CORK, 0.6, 0.5, [[1, 3], [15, 3], [15, 26], [1, 26]], { group: 'board' });
  // A few flecks in the cork.
  for (const [u, z] of [[3, 22], [9, 24], [13, 14], [5, 13], [10, 6], [14, 21]]) {
    const [x, y] = project(c, u, 1.1, z).map(Math.floor);
    set(c, cork, x, y, SHADE);
  }
  // Ledge along the bottom.
  box(c, RAMPS.wood, 0, 16, 1, 3, 0, 2, { group: 'board' });
  finish(c);
  save(c, `${DIR}/base.png`);
}

function note(c, n, out) {
  const v = out ? 3 : 1.1;
  const z = n.z + (out ? 3 : 0);
  const id = slab(c, n.ramp, v, 0.3, [[n.u, z], [n.u + 3.5, z], [n.u + 3.5, z + 7], [n.u, z + 7]]);
  const F = (u, zz) => project(c, u, v + 0.3, zz);
  // Scribbled lines and the pin.
  for (const dz of [2, 4]) line(c, id, F(n.u + 0.5, z + dz), F(n.u + 3, z + dz), SHADE);
  const pin = part(c, n.pin, { noOutline: true });
  const [px, py] = F(n.u + 1.75, z + 6).map(Math.floor);
  set(c, pin, px, py, 1);
  set(c, pin, px + 1, py, 3);
  set(c, pin, px, py + 1, 3);
}

NOTES.forEach((n, i) => {
  for (const out of [false, true]) {
    const c = make();
    note(c, n, out);
    finish(c);
    save(c, `${DIR}/note-${i}${out ? '-hover' : ''}.png`);
  }
});
console.log(`${DIR}: base, note-0..5 (+ -hover); 48 x 56 px`);
