// Books for the pack's open bookcase (Living Room/shelving_7.png), so the
// room can slide one out on hover. Our own drawings, fitted to the open
// shelf of that piece; nothing of the pack is copied.
//
// Every book is its own layer on a 128 x 128 canvas with the same origin as
// shelving_7.png. Draw the bookcase, then book-0.png .. book-8.png in order
// (right to left, far to near). Each book also comes slid out, book-N-out.png
// (4 steps of 2 px right and 1 px down, so x + 8, y + 4): show it instead of
// book-N.png on hover, drawn last. Both are already cut to what the
// bookcase's opening shows, so they need no masking.
// The mirrored bookcase takes the mirrored books (flip each layer the same
// way).
//
//   node scripts/room-art/shelf-books.mjs
//
// Fitting: the shelf top of shelving_7 is u 0..8 deep and v 0..22 long in
// our units; its front edge runs from x 94, y 55 to x 50, y 77, and the
// opening is 34 px high.

import { mkdirSync } from 'node:fs';
import { canvas, box, line, finish, save, project, clip, inside, SHADE, HI } from './iso.mjs';
import { RAMPS } from './palette.mjs';

const DIR = 'public/assets/room/shelf-books';
// Twelve books (the shelf holds up to 12, docs/room-functions.md). The room
// repaints each in its book's colour, so the ramps only set the shading.
const BOOKS = [
  { t: 2, h: 22, ramp: RAMPS.teal },
  { t: 1.5, h: 26, ramp: RAMPS.wine },
  { t: 2, h: 20, ramp: RAMPS.sand },
  { t: 1.5, h: 24, ramp: RAMPS.ink },
  { t: 2, h: 18, ramp: RAMPS.ember },
  { t: 1.5, h: 22, ramp: RAMPS.paper },
  { t: 2, h: 26, ramp: RAMPS.teal },
  { t: 1.5, h: 21, ramp: RAMPS.graphite },
  { t: 2, h: 19, ramp: RAMPS.wine },
  { t: 1.5, h: 25, ramp: RAMPS.sand },
  { t: 2, h: 23, ramp: RAMPS.ink },
  { t: 1.5, h: 20, ramp: RAMPS.ember },
];

mkdirSync(DIR, { recursive: true });
// What the front opening of the bookcase shows: the plane u = 8, v 0..22,
// z 0..34.
const opening = (c) => [project(c, 8, 0, 0), project(c, 8, 22, 0), project(c, 8, 22, 34), project(c, 8, 0, 34)];

function draw(b, v, out) {
  const c = canvas(128, 128, 78, 47);
  const u0 = 2 + out;
  const u1 = 7 + out;
  const id = box(c, b.ramp, u0, u1, v, v + b.t, 0, b.h, { front: 'u' });
  const S = (vv, z) => project(c, u1, vv, z);
  // Bands near the top and bottom of the spine, and a short title.
  for (const z of [3, b.h - 4]) line(c, id, S(v, z), S(v + b.t, z), SHADE);
  const mid = v + b.t / 2;
  line(c, id, S(mid, b.h - 8), S(mid, b.h - 13), HI);
  finish(c);
  // Inside the bookcase only the opening shows it; what has come out past
  // the front shows whole.
  const hole = opening(c);
  const P = (u, vv, z) => project(c, u, vv, z);
  const outside = u1 > 8 ? [
    [P(8, v, 0), P(u1, v, 0), P(u1, v + b.t, 0), P(u1, v + b.t, b.h), P(8, v + b.t, b.h), P(8, v, b.h)],
    [P(8, v, b.h), P(u1, v, b.h), P(u1, v + b.t, b.h), P(8, v + b.t, b.h)],
    [P(8, v + b.t, 0), P(u1, v + b.t, 0), P(u1, v + b.t, b.h), P(8, v + b.t, b.h)],
    [P(u1, v, 0), P(u1, v + b.t, 0), P(u1, v + b.t, b.h), P(u1, v, b.h)],
  ] : [];
  // Widen a little so the outline round the part outside stays.
  const near = (poly, x, y) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => inside(poly, x + dx, y + dy));
  clip(c, (x, y) => inside(hole, x, y) || outside.some((p) => near(p, x, y)));
  return c;
}

mkdirSync(DIR, { recursive: true });
let v = 0.5;
BOOKS.forEach((b, i) => {
  save(draw(b, v, 0), `${DIR}/book-${i}.png`);
  save(draw(b, v, 4), `${DIR}/book-${i}-out.png`);
  v += b.t;
});
console.log(`${DIR}: book-0..${BOOKS.length - 1}.png and -out.png (128 x 128 px, shelving_7 origin)`);
