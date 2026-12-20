// Crate of records: Metanoia's own piece. One floor tile, 48 x 48 px. Each
// record is its own layer, so the room can lift one out on hover. All
// layers share one canvas and one origin; draw them in this order:
//
//   public/assets/room/record-crate/back.png      bottom, far walls
//   public/assets/room/record-crate/record-0.png  farthest record
//   ...
//   public/assets/room/record-crate/record-7.png  nearest record
//   public/assets/room/record-crate/front.png     near walls
//
// A record lifts straight up: draw it 18 px higher (y - 18), last, after
// front.png, to show the whole sleeve above the crate. Drawn a little larger than life, as the
// pack draws its small things.
//
//   node scripts/room-art/record-crate.mjs

import { mkdirSync } from 'node:fs';
import { canvas, box, slab, part, line, fill, set, shadow, finish, save, project, LINE, LIT, SHADE, TOP, HI } from './iso.mjs';
import { RAMPS } from './palette.mjs';

const DIR = 'public/assets/room/record-crate';
const W = 48;
const new_ = () => canvas(W, W, 24, 26);
const P = (c, u, v, z) => project(c, u, v, z);

// Crate: u 0..9, v 0..10, walls 1 unit thick, 12 px high.
const H = 12;
const crate = RAMPS.wood;
const slat = (c, id, u0, u1, v0, v1) => {
  // The gap between the two boards of a wall.
  line(c, id, P(c, u0, v1, H / 2), P(c, u1, v1, H / 2), SHADE);
};

mkdirSync(DIR, { recursive: true });

// Back: shadow, bottom, far walls.
{
  const c = new_();
  shadow(c, [P(c, 0, 0, 0), P(c, 10, 0, 0), P(c, 10, 11, 0), P(c, 0, 11, 0)]);
  box(c, crate, 0, 9, 0, 10, 0, 1, { group: 'crate' });
  box(c, crate, 0, 9, 0, 1, 1, H, { group: 'crate' });
  box(c, crate, 0, 1, 1, 10, 1, H, { group: 'crate' });
  finish(c);
  save(c, `${DIR}/back.png`);
}

// Records, far to near. Sleeves 7 units wide and 17 px high, with a simple
// cover each.
const SLEEVES = [
  { ramp: RAMPS.teal, art: 'disc' },
  { ramp: RAMPS.paper, art: 'stripe' },
  { ramp: RAMPS.wine, art: 'disc' },
  { ramp: RAMPS.ink, art: 'stripe' },
  { ramp: RAMPS.sand, art: 'disc' },
  { ramp: RAMPS.ember, art: 'stripe' },
  { ramp: RAMPS.paper, art: 'disc' },
  { ramp: RAMPS.ink, art: 'disc' },
];
SLEEVES.forEach((s, i) => {
  const c = new_();
  const v = 1.5 + i;
  const shape = [[1, 2], [8, 2], [8, 19], [1, 19]];
  const id = slab(c, s.ramp, v, 0.5, shape);
  const F = (u, z) => P(c, u, v + 0.5, z);
  // Light on the top edge of the cover.
  line(c, id, F(2, 18), F(7, 18), HI);
  const dark = s.ramp === RAMPS.ink || s.ramp === RAMPS.wine || s.ramp === RAMPS.teal;
  const art = part(c, dark ? RAMPS.paper : RAMPS.ink, { noOutline: true });
  if (s.art === 'disc') {
    // A round picture with a dot in the middle, like a label.
    const ring = [];
    for (let k = 0; k < 24; k += 1) {
      const t = (k / 24) * Math.PI * 2;
      ring.push(F(4.5 + 2.2 * Math.cos(t), 12 + 4.4 * Math.sin(t)));
    }
    fill(c, art, ring, TOP);
    const [dx, dy] = F(4.5, 12).map(Math.floor);
    set(c, art, dx, dy, SHADE);
  } else {
    line(c, art, F(2, 13), F(7, 13), TOP);
    line(c, art, F(2, 10), F(7, 10), TOP);
  }
  finish(c);
  save(c, `${DIR}/record-${i}.png`);
});

// Front: near walls.
{
  const c = new_();
  const a = box(c, crate, 0, 9, 10, 11, 0, H, { group: 'crate' });
  slat(c, a, 0, 9, 10, 11);
  const b = box(c, crate, 9, 10, 0, 11, 0, H, { group: 'crate' });
  line(c, b, P(c, 10, 0, H / 2), P(c, 10, 11, H / 2), LINE);
  // Hand hole in the near side.
  const [hx, hy] = P(c, 2.5, 11, H - 3).map(Math.floor);
  for (let k = 0; k < 6; k += 1) set(c, a, hx + k, hy - Math.floor(k / 2), LINE);
  finish(c);
  save(c, `${DIR}/front.png`);
}
console.log(`${DIR}: back.png, record-0..7.png, front.png (48 x 48 px each)`);
