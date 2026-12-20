// Two low stands of our own, two room tiles long and one deep, in the style
// of the pack's chrome wire rack: round chrome posts at the corners and
// wire shelves. Things stand on the top shelf (the room lifts small things
// onto it):
//
//   record-stand/base.png  empty shelves; the record player goes on top
//                          (records stand apart, in their crate)
//   tv-stand/base.png      three tiles long, so a big television stands
//                          on it with room to spare (founder 2026-12-17); a
//                          player and a console on the middle shelf
//
// The long side runs along u, as the pack's long pieces do. 100 x 92 px,
// the TV stand 132 x 108 px.
//
//   node scripts/room-art/stands.mjs

import { mkdirSync } from 'node:fs';
import { canvas, box, line, shadow, finish, save, project, SHADE, HI } from './iso.mjs';
import { RAMPS } from './palette.mjs';

// A room tile is the pack's 64 px floor tile: 16 units along u or v.
const make = (long) => (long ? canvas(132, 108, 30, 42) : canvas(100, 92, 30, 42));
let L = 30; // length along u: two tiles, less a margin (three for the TV)
const D = 13; // depth along v
const CHROME = RAMPS.chrome;
const POST = 1.2;
// A wire shelf reads as dark gaps between light wires: its top is a dark
// grey with the wires drawn light over it.
const WIRE = ['#ffffff', '#6e767a', '#b3b4b0', '#5d6667', '#1a2426'];

function posts(c, H, near) {
  // The two far posts, or the two near ones.
  const at = near ? [[0, D - POST], [L - POST, D - POST]] : [[0, 0], [L - POST, 0]];
  for (const [u, v] of at) box(c, CHROME, u, u + POST, v, v + POST, 0, H, { group: `post${u}${v}` });
}

// A wire shelf at height z: a thin chrome frame and wires along u.
function shelf(c, z) {
  const id = box(c, WIRE, 0, L, 0, D, z, z + 1, { group: `shelf${z}` });
  const P = (u, v) => project(c, u, v, z + 1);
  for (let v = 1.5; v < D - 0.5; v += 2.5) line(c, id, P(0.6, v), P(L - 0.6, v), HI);
  for (let u = 3; u < L - 1; u += 6) line(c, id, P(u, 0.4), P(u, D - 0.4), SHADE);
  return id;
}

function recordStand() {
  const c = make();
  const H = 30;
  shadow(c, [project(c, 0, 0, 0), project(c, L + 1, 0, 0), project(c, L + 1, D + 1, 0), project(c, 0, D + 1, 0)]);
  posts(c, H, false);
  shelf(c, 2);
  shelf(c, 15);
  shelf(c, H - 1);
  posts(c, H, true);
  finish(c);
  return c;
}

function tvStand() {
  L = 46;
  const c = make(true);
  const H = 24;
  shadow(c, [project(c, 0, 0, 0), project(c, L + 1, 0, 0), project(c, L + 1, D + 1, 0), project(c, 0, D + 1, 0)]);
  posts(c, H, false);
  shelf(c, 2);
  shelf(c, 12);
  // A player and a console on the middle shelf.
  box(c, RAMPS.ink, 5, 18, 2, D - 2, 13, 16, { group: 'player' });
  box(c, RAMPS.graphite, 27, 38, 3, D - 3, 13, 15, { group: 'console' });
  shelf(c, H - 1);
  posts(c, H, true);
  finish(c);
  return c;
}

for (const [dir, c] of [['record-stand', recordStand()], ['tv-stand', tvStand()]]) {
  // (recordStand runs first, at two tiles; tvStand sets three.)
  mkdirSync(`public/assets/room/${dir}`, { recursive: true });
  save(c, `public/assets/room/${dir}/base.png`);
}
console.log('public/assets/room: record-stand/base.png 100 x 92 px, tv-stand/base.png 132 x 108 px');
