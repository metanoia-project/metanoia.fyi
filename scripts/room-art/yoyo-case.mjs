// The yo-yo case: Metanoia's own small piece, the closed version of the
// case on My items. It stands on the floor or on any top (a coffee table, a
// shelf, a desk). A black padded case with rounded corners,
// a zip running round its sides and a metal pull at the front corner, a
// small stitched logo on the lid. In the room a click opens it: the case
// from My items, open.
//
// One tile, 56 x 72 px, origin as the pack's small things. case.png at
// rest; case-hover.png when pointed at (the lid lifts a pixel, the pull
// swings out).
//
//   node scripts/room-art/yoyo-case.mjs

import { mkdirSync } from 'node:fs';
import { canvas, box, part, line, set, finish, save, project, TOP, LIT, SHADE, HI } from './iso.mjs';

const DIR = 'public/assets/room/yoyo-case';
const make = () => canvas(56, 72, 28, 46);
const T = 0; // the case stands on whatever is under it

// The case's greys, as on My items (shell #1A1A1A, edge #4A4A4A).
const SHELL = ['#6a6a6a', '#333333', '#262626', '#161616', '#050505'];
const ZIP = ['#9a9a9a', '#6e6e6e', '#5a5a5a', '#3a3a3a', '#0b0b0b'];
const PULL = ['#ffffff', '#d6dee2', '#b3b4b0', '#5d6667', '#1a2426'];
const STITCH = ['#cfcfcf', '#9a9a9a', '#9a9a9a', '#6a6a6a', '#2e2e2e'];

function draw(hover) {
  const c = make();
  const P = (u, v, z) => project(c, u, v, z);
  const lift = hover ? 1 : 0;
  const shell = { group: 'case' };
  // Oblong, as the case on My items (120 x 84): lower shell, then the lid,
  // a little inset at the top so the corners read rounded and padded.
  box(c, SHELL, 1, 9, 2, 8.5, T, T + 4, shell);
  box(c, SHELL, 1, 9, 2, 8.5, T + 4 + lift, T + 8 + lift, shell);
  // The zip: a light seam round the two sides we see, where lid meets shell.
  const z = part(c, ZIP, { noOutline: true });
  const zz = T + 4 + lift;
  line(c, z, P(1, 8.5, zz), P(9, 8.5, zz), HI);
  line(c, z, P(9, 8.5, zz), P(9, 2, zz), TOP);
  // The pull near the front corner: hangs down, or swings out on hover.
  const p = part(c, PULL, { noOutline: true });
  const [px, py] = P(7.5, 8.5, zz).map(Math.round);
  const tab = hover
    ? [[0, 0, HI], [1, 0, TOP], [2, 0, LIT], [3, 1, LIT], [4, 1, SHADE]]
    : [[0, 0, HI], [0, 1, TOP], [1, 1, LIT], [0, 2, LIT], [1, 2, SHADE], [0, 3, SHADE]];
  for (const [dx, dy, tone] of tab) set(c, p, px + dx, py + dy, tone);
  // Stitched logo on the lid: a small mark in the middle.
  const s = part(c, STITCH, { noOutline: true });
  const [lx, ly] = P(5, 5.25, T + 8 + lift).map(Math.round);
  for (const [dx, dy] of [[-3, 0], [-2, -1], [-1, 0], [0, -1], [1, 0], [2, -1], [3, 0]]) set(c, s, lx + dx, ly + dy, TOP);
  finish(c);
  return c;
}

mkdirSync(DIR, { recursive: true });
save(draw(false), `${DIR}/case.png`);
save(draw(true), `${DIR}/case-hover.png`);
console.log(`${DIR}: case.png, case-hover.png; 56 x 72 px`);
