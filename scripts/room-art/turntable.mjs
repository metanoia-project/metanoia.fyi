// Record player: Metanoia's own piece. A small thing (45 x 37 cm) that
// stands on a table or a shelf; in the profile room it plays the member's
// Spotify or SoundCloud. One floor tile; 48 x 48 px. Two states:
//
//   public/assets/room/turntable/off.png   arm at rest, record still
//   public/assets/room/turntable/play.png  arm on the record; a sheet of 4
//                                          frames, 48 px each, the label
//                                          turning a quarter each frame
//
// Three plinths: wood (turntable/), black (turntable-black/) and white
// (turntable-white/), the same files in each.
//
//   node scripts/room-art/turntable.mjs

import { mkdirSync } from 'node:fs';
import { canvas, box, part, disc, line, set, shadow, finish, save, saveSheet, project, LINE, LIT, TOP, SHADE, HI } from './iso.mjs';
import { RAMPS } from './palette.mjs';

const DIR = 'public/assets/room/turntable';
const LABEL = ['#ffffff', '#eef1ef', '#e4e9e7', '#e9893c', '#3a4446'];
const LED = { off: ['#ff8a7a', '#b72525', '#b72525', '#8d0d1e', '#22030a'], on: ['#c8ffb0', '#6ed05a', '#6ed05a', '#2f8a2a', '#0b2a0b'] };

// Drawn a little larger than life, as the pack draws its small things.
function draw(playing, turn, plinth) {
  const c = canvas(48, 48, 24, 22);
  const P = (u, v, z) => project(c, u, v, z);
  const at = (u, v, z) => P(u, v, z).map(Math.floor);
  shadow(c, [P(0, 0, 0), P(11, 0, 0), P(11, 9, 0), P(0, 9, 0)]);
  // Plinth.
  box(c, plinth, 0, 10, 0, 8, 0, 6);
  // Platter rim, record with a groove ring, label.
  const deck = part(c, RAMPS.chrome);
  disc(c, deck, 4.2, 4.3, 3.5, 6, LIT);
  disc(c, deck, 4.2, 4.3, 3.5, 7, LIT);
  const rec = part(c, RAMPS.ink, { noOutline: true });
  disc(c, rec, 4.2, 4.3, 3.1, 7, SHADE);
  disc(c, rec, 4.2, 4.3, 2.3, 7, TOP);
  disc(c, rec, 4.2, 4.3, 1.9, 7, SHADE);
  const lab = part(c, LABEL, { noOutline: true });
  disc(c, lab, 4.2, 4.3, 1.1, 7, TOP);
  // A mark on the label shows it turning.
  const a = (turn / 4) * Math.PI * 2;
  const [mx, my] = at(4.2 + 0.8 * Math.cos(a), 4.3 + 0.8 * Math.sin(a), 7);
  set(c, lab, mx, my, SHADE);
  const [sx, sy] = at(4.2, 4.3, 7);
  set(c, deck, sx, sy, HI);
  // Tone arm from a pivot at the back corner: on the record, or at rest.
  box(c, RAMPS.chrome, 8, 9, 1, 2, 6, 9);
  const arm = part(c, RAMPS.chrome, { noOutline: true });
  const tip = playing ? [5.6, 2.4] : [8.6, 6.2];
  const [p0, p1] = [at(8.5, 1.5, 9), at(tip[0], tip[1], 9)];
  line(c, arm, [p0[0], p0[1] + 1], [p1[0], p1[1] + 1], LINE);
  line(c, arm, p0, p1, HI);
  // Two knobs and a power light on the front.
  const knob = part(c, RAMPS.chrome, { noOutline: true });
  for (const u of [6, 7.5]) {
    const [kx, ky] = at(u, 8, 3);
    set(c, knob, kx, ky, HI);
    set(c, knob, kx, ky + 1, SHADE);
  }
  const led = part(c, playing ? LED.on : LED.off, { noOutline: true });
  const [lx, ly] = at(1.5, 8, 3);
  set(c, led, lx, ly, TOP);
  finish(c);
  return c;
}

for (const [dir, plinth] of [[DIR, RAMPS.wood], [`${DIR}-black`, RAMPS.ink], [`${DIR}-white`, RAMPS.paper]]) {
  mkdirSync(dir, { recursive: true });
  save(draw(false, 0, plinth), `${dir}/off.png`);
  saveSheet([0, 1, 2, 3].map((t) => draw(true, t, plinth)), `${dir}/play.png`);
  console.log(`${dir}/off.png, ${dir}/play.png (4 x 48 px)`);
}
