// The member's avatar in the room: a small pixel figure in the look of the
// profile avatar (public/assets/avatar: big head, short body, black
// outlines, flat colour with one shade), standing in the room's isometry.
//
// Every trait is its own grey layer (multiply it by the trait's colour from
// src/avatar.js normalize: skin, hair, shirt, hoodie, pants, socks, shoes,
// glassesFrame, glassesLens, print); outlines and eyes stay dark under multiply.
// Two poses, facing down-left; mirror every layer for down-right.
//
// public/assets/room/avatar/<pose>/<layer>.png, 32 x 64 px each, one origin.
// Draw in this order, skipping layers the avatar does not wear:
//
//   hoodie-hood, body, face, socks, shoes, pants-jeans | pants-shorts | pants-skirt,
//   tee (+ tee-print for the logo tee), hoodie, hair, glasses-lens, glasses
//
// Anchor: standing, the feet's centre (x 16, y 60) is the tile's centre;
// sitting, the hips (x 16, y 45) sit on the seat.
//
//   node scripts/room-art/avatar.mjs

import { mkdirSync } from 'node:fs';
import { canvas, part, fill, set, finish, save, HI, TOP, LIT, SHADE, LINE } from './iso.mjs';
import { RAMPS } from './palette.mjs';

const OUT = 'public/assets/room/avatar';
const G = RAMPS.tint;
const DARK = ['#000000', '#000000', '#000000', '#000000', '#000000'];

const rect = (x0, y0, x1, y1) => [[x0, y0], [x1 + 1, y0], [x1 + 1, y1 + 1], [x0, y1 + 1]];
const ellipse = (cx, cy, rx, ry, from = 0, to = Math.PI * 2, n = 40) => {
  const pts = [];
  for (let i = 0; i <= n; i += 1) {
    const a = from + ((to - from) * i) / n;
    pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
  }
  return pts;
};
const shift = (poly, dx, dy) => poly.map(([x, y]) => [x + dx, y + dy]);

// Shade a part: lit on its left (the side the figure faces), shaded on its
// right, as the profile avatar's two-tone colour.
function shade(c, id) {
  for (let y = 0; y < c.h; y += 1) {
    let x0 = -1;
    let x1 = -1;
    for (let x = 0; x < c.w; x += 1) {
      if (c.part[y * c.w + x] !== id) continue;
      if (x0 < 0) x0 = x;
      x1 = x;
    }
    if (x0 < 0) continue;
    for (let x = x0; x <= x1; x += 1) {
      const k = y * c.w + x;
      if (c.part[k] !== id) continue;
      const tone = x1 - x0 > 3 && x >= x1 - 1 ? SHADE : TOP;
      set(c, id, x, y, tone);
    }
  }
}

function shapes(c, list, ramp = G) {
  for (const polys of list) {
    const id = part(c, ramp);
    for (const p of polys) fill(c, id, p, TOP);
    shade(c, id);
  }
}

// Poses: where the limbs are. Standing: legs straight. Sitting: thighs come
// forward (down-left, 2 px across for 1 down) and shins hang.
const POSES = {
  stand: {
    legs: [rect(11, 44, 14, 57), rect(17, 44, 20, 56)],
    feet: [rect(9, 57, 14, 60), rect(17, 56, 21, 59)],
    socks: [rect(11, 53, 14, 57), rect(17, 52, 20, 56)],
    shorts: [[[11, 44], [21, 44], [21, 50], [17, 50], [16, 48], [15, 48], [15, 51], [11, 51]]],
    jeans: [[[11, 44], [21, 44], [21, 56], [17, 56], [17, 48], [15, 48], [15, 57], [11, 57]]],
    skirt: [[[11, 44], [21, 44], [23, 52], [9, 52]]],
  },
  sit: {
    legs: [[[11, 44], [15, 44], [9, 47], [9, 57], [5, 57], [5, 46]], [[17, 44], [21, 44], [15, 47], [15, 56], [11, 56], [11, 46]]],
    feet: [rect(3, 57, 9, 60), rect(10, 56, 15, 59)],
    socks: [rect(5, 53, 9, 57), rect(11, 52, 15, 56)],
    shorts: [[[11, 43], [21, 43], [21, 46], [15, 49], [11, 49], [7, 50], [5, 47], [10, 43]]],
    jeans: [[[11, 43], [21, 43], [21, 46], [16, 48], [16, 56], [11, 56], [11, 49], [10, 49], [10, 57], [5, 57], [5, 46], [10, 43]]],
    skirt: [[[11, 43], [21, 43], [21, 46], [15, 50], [5, 51], [5, 46], [10, 43]]],
  },
};

const HEAD = ellipse(15.5, 21.5, 8.5, 8.5);
const LAYERS = {
  'hoodie-hood': null,
  body: (c, p) =>
    shapes(c, [
      [...p.legs],
      [rect(14, 29, 17, 32)],
      [rect(11, 32, 20, 44)],
      [rect(8, 33, 10, 46), rect(21, 33, 23, 46)],
      [HEAD],
    ]),
  face: (c) => {
    // Eyes and mouth turned a little to the left, as the figure faces.
    const id = part(c, DARK, { noOutline: true });
    for (const [x, y] of [[11, 21], [11, 22], [15, 21], [15, 22], [12, 26], [13, 26], [14, 26]]) set(c, id, x, y, TOP);
  },
  socks: (c, p) => shapes(c, [p.socks]),
  shoes: (c, p) => shapes(c, [p.feet]),
  'pants-jeans': (c, p) => shapes(c, [p.jeans]),
  'pants-shorts': (c, p) => shapes(c, [p.shorts]),
  'pants-skirt': (c, p) => shapes(c, [p.skirt]),
  tee: (c) => shapes(c, [[rect(11, 31, 20, 44), rect(8, 32, 10, 37), rect(21, 32, 23, 37)]]),
  // The logo tee is the tee plus its print, tinted with the print colour.
  'tee-print': (c) => {
    const id = part(c, G, { noOutline: true });
    for (let x = 12; x <= 17; x += 1) if (x !== 14) set(c, id, x, 36, TOP);
  },
  // The hood lies behind the head: drawn before the body.
  'hoodie-hood': (c) => shapes(c, [[ellipse(18, 25, 7, 7), rect(12, 28, 23, 32)]]),
  hoodie: (c) => {
    shapes(c, [[rect(10, 30, 21, 45)], [rect(7, 31, 10, 45), rect(21, 31, 24, 45)]]);
    // Strings, after the outlines.
    return () => {
      const id = part(c, RAMPS.paper);
      for (const [x, y] of [[13, 31], [13, 32], [13, 33], [16, 31], [16, 32], [16, 33]]) set(c, id, x, y, TOP);
    };
  },
  hair: (c) =>
    shapes(c, [
      [
        ellipse(16, 20, 9, 7.5, Math.PI, Math.PI * 2),
        [[7, 20], [25, 20], [25, 26], [21, 27], [19, 21], [17, 19], [13, 20], [9, 20], [7, 22]],
      ],
    ]),
  'glasses-lens': (c) => {
    const id = part(c, G, { noOutline: true });
    for (const r of [rect(10, 21, 12, 23), rect(14, 21, 16, 23)]) fill(c, id, r, TOP);
  },
  glasses: (c) => {
    const id = part(c, G, { noOutline: true });
    const px = (x, y) => set(c, id, x, y, LINE);
    for (const [x0, x1] of [[9, 13], [13, 17]]) {
      for (let x = x0; x <= x1; x += 1) {
        px(x, 20);
        px(x, 24);
      }
      for (let y = 20; y <= 24; y += 1) {
        px(x0, y);
        px(x1, y);
      }
    }
    for (let x = 18; x <= 22; x += 1) px(x, 21);
  },
};

for (const [pose, p] of Object.entries(POSES)) {
  mkdirSync(`${OUT}/${pose}`, { recursive: true });
  for (const [name, draw] of Object.entries(LAYERS)) {
    const c = canvas(32, 64, 0, 0);
    const after = draw(c, p);
    finish(c);
    if (after) after();
    save(c, `${OUT}/${pose}/${name}.png`);
  }
}
console.log(`${OUT}/{stand,sit}/: ${Object.keys(LAYERS).join(', ')}; 32 x 64 px`);
