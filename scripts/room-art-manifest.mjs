// Builds the catalogue of the TINY-HOUSE! sprite pack for the room builder:
// public/vendor/tiny-house/manifest.json. The pack itself is not in the
// repository (its licence forbids redistribution), so neither is the
// manifest; run this after copying or updating the pack:
//
//   node scripts/room-art-manifest.mjs [pack folder]
//
// Each entry is one piece: its category (the pack's folder), a name, and its
// views (the same piece seen from other sides: files that differ only by
// _A, _B, _C, _D). A piece with states (a window's blinds, a lamp on and off,
// a door open and shut) lists them in states; an animated piece lists its
// frames and how it plays (mode: loop or toggle). Sheet frames are written
// path#width@index. Sizes, footprints and
// which way a wall piece faces are worked out in the browser from the
// pixels.

import { readdirSync, statSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.argv[2] || 'public/vendor/tiny-house';

// Not pieces: tiles, previews, the author's card.
const SKIP = [/^Floor_/, /Drawer_?\d/i, /^Wall_Bath/, /(Fridge|Fidge|Oven|Closet|Wc_Furniture).*Door/i, /^Wall_(L|R|Top)_/, /Kitchen_Tiles/, /^@/, /^Room\.png$/, /^Stairs\.png$/];
// Pieces that hang on a wall.
const WALL = /Poster|Picture|Painting|Window|Door|Wall_Clock|Corkboard|Diploma|(^|_)Board|Mirror|Canvas|Calendar|ExitSign|Exit_Sign|Sign|Cable|Tap_Wall|Hanging|Towel|Photos|Sticky_Note|Projector_Screen|Shelf|Kitchen_Window|Bath_window|Glass_Wall|AC\b|Ac_Big|AirCC|Map|Clock_School|Rack/i;
// Not on a wall after all.
const FLOOR = /Keyboard|Eraser|Cutting_Board|(^|_)Board_(1|2|Wooden)|Shelving|Long_Rack|Shower_Tray|Hanger_School/i;

const size = (p) => {
  const b = readFileSync(p).subarray(16, 24);
  return [b.readUInt32BE(0), b.readUInt32BE(4)];
};

const files = [];
(function walk(dir) {
  for (const f of readdirSync(dir).sort()) {
    const p = join(dir, f);
    if (f === '_drawn') continue; // our own drawn sides, added below
    if (statSync(p).isDirectory()) walk(p);
    else if (f.endsWith('.png')) files.push(relative(root, p));
  }
})(root);

const natural = (a, b) => a.localeCompare(b, undefined, { numeric: true });

// Animations. In a folder named for an animation (or the dishwasher's),
// files that differ only by a trailing number are the frames of one piece;
// a file marked Off (a screen switched off, a lamp unlit) is its still
// state. Each family becomes one piece with states:
//   loop: a still state and one or more playing states (screens, clocks)
//   toggle: closed and open, with the frames between (doors, a dishwasher)
const ANI_DIR = /ani|^DishWasher$/i;
const GRID = {
  Grandfather_Clock_Ani: [128, 7],
  Locker_School: [128, 7],
  Fish_Tank_Ani: [64, 20],
  World_Ball_Ani: [64, 16],
  Camera_1_Ani: [64, 16],
  Chair_Rotation_ani: [64, 16],
  Table_School_Ani: [128, 6],
  Window_School_Ani: [256, 11],
};
const TOGGLE = /Table_School|Door|Dish_?Washer|Locker|Launch_Box|Closet|Medical_Kit|Toaster|Present|Projector_Screen|Office_Glass/i;
const famKey = (name) =>
  name
    .replace(/\.png$/, '')
    .replace(/_\d{4}(_Frame-\d+|_\d+)?$/, '') // Tv_Ani_0000_48, CopyMachine_0000_Frame-18
    .replace(/_?\d+$/, '') // LavaLamp_12
    .replace(/_?(Off|Tile)(?=_|$)/gi, '');
const anims = []; // { files, still } for each family
const singles = [];
const byDir = new Map();
for (const f of files) {
  const parts = f.split('/');
  const name = parts[parts.length - 1];
  if (parts.length === 1 || parts[0].startsWith('Floor_Wall_Tiles') || SKIP.some((r) => r.test(name))) continue;
  // Loose drawers and doors of a cabinet are parts, not pieces.
  if (parts.slice(1, -1).some((d) => /Drawers|_Doors$/.test(d))) continue;
  const dir = parts.slice(0, -1).join('/');
  const inAni = parts.slice(1, -1).some((d) => ANI_DIR.test(d)) || /_Ani_\d+\.png$/i.test(name) || /Transp_\d+\.png$/.test(name);
  if (!inAni) {
    singles.push(f);
    continue;
  }
  if (!byDir.has(dir)) byDir.set(dir, []);
  byDir.get(dir).push(f);
}
for (const [, list] of byDir) {
  const fams = new Map();
  for (const f of list) {
    const k = famKey(f.split('/').pop());
    if (!fams.has(k)) fams.set(k, []);
    fams.get(k).push(f);
  }
  // A folder whose families are all single files holds separate pieces or
  // parts (Wc_Back_1..3 are frames, but Toast beside Toaster is a piece).
  const still = list.find((f) => /_Off(_|\.)/i.test(f));
  // Families of one name and its _B, _C channel (BigTv_Ani, BigTv_Ani_B).
  const groups = new Map();
  for (const [k, fl] of fams) {
    if (still && fl.includes(still)) continue;
    const base = k.replace(/_[A-Z]$/, '');
    if (!groups.has(base)) groups.set(base, []);
    groups.get(base).push(fl.filter((f) => f !== still).sort(natural));
  }
  for (const [base, channels] of groups) {
    const longest = Math.max(...channels.map((c) => c.length));
    if (longest < 2) {
      for (const c of channels) singles.push(...c);
      continue;
    }
    const own = still && famKey(still.split('/').pop()).toLowerCase().startsWith(base.toLowerCase().slice(0, 5)) ? still : null;
    anims.push({ base, channels: channels.filter((c) => c.length > 1), extra: channels.filter((c) => c.length === 1).flat(), still: own });
  }
}

// Views: names that differ only by an _A .. _D token.
// Letters past D (beds A to M) are colours, and a plain name beside
// lettered ones (Sofa_1 beside Sofa_1_A) is another piece: keep those apart.
const VIEW = /_([A-Z])(?=_|\.png$)/;
const loose = new Map();
for (const f of singles.sort(natural)) {
  const m = f.match(VIEW);
  const key = m ? f.replace(VIEW, '') : f;
  if (!loose.has(key)) loose.set(key, []);
  loose.get(key).push({ f, v: m ? m[1] : '' });
}
const groups = new Map();
for (const [key, list] of loose) {
  let sides = list.length > 1 && list.every((x) => /^[A-D]$/.test(x.v));
  // A plain name with B, C, D beside it and no A: the plain one is side A
  // (Microwave_5_Tile, Microwave_5_Tile_B ..).
  const plain = list.filter((x) => !x.v);
  if (!sides && plain.length === 1 && list.length > 1 && !list.some((x) => x.v === 'A') && list.every((x) => !x.v || /^[B-D]$/.test(x.v))) {
    plain[0].v = 'A';
    sides = true;
  }
  // Sofa_2_A and Sofa_2_B are two sofas, not two sides of one.
  if (/Sofa\/Sofa_2\.png$/.test(key)) sides = false;
  if (sides) groups.set(key, list);
  else for (const x of list) groups.set(x.f, [{ f: x.f, v: '' }]);
}

const pretty = (s) =>
  s
    .replace(/\.png$/, '')
    .replace(/_?Tile/g, '')
    .replace(/_?Ani(mation)?(?=_|$|\(|\.)/g, '')
    .replace(/_School/g, '')
    .replace(/[_()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const out = [];
const seen = new Set();
const catOf = (key) => key.split('/')[0].replace('Living Roon', 'Living Room').replace(/_Ani$/, '').replace(/_/g, ' ');
const idOf = (cat, name) => {
  let id = slug(`${cat}-${name}`);
  while (seen.has(id)) id += '-x';
  seen.add(id);
  return id;
};
const wallish = (base) => WALL.test(base) && !FLOOR.test(base);

// Pieces whose lettered or numbered files are states of one thing, not
// sides: a window's blinds, a lamp on and off, a box open and shut.
const STATEFUL = /^(Window_\d|Window_[A-Z]_\d|Lamp_\d|Fridge_2|Server_2|Tool_Box|Switch|NES_4|Desk_1|Cat_99|Present_100|RotationScreen|Plastic_Box_\d|Trash_(Empty|Full)|TrashBin|WashingMachine|Macbook_1|3D_Printer|Board_(Empty|Full)|Medical_Kit)/;
const WORDS = /_?(Closed|Open|Off|On|Empty|Full|Cup)(?=_|\.png$|$)/i;
const stateKey = (f) => {
  const name = f.split('/').pop().replace(/\.png$/, '');
  return `${f.split('/')[0]}/${name.replace(/_[A-Z](?=_|$)/g, '').replace(WORDS, '').replace(/_?Tile/g, '').replace(/_?Ani(_\d+)?$/, '')}`;
};
// Closed and plain first, so a piece is listed and placed at rest (a desk
// with its drawer in, not out); lettered variants after.
const ORDER = (f) => (/Closed|Off|Empty/i.test(f) ? 0 : /Open|On|Full|Cup/i.test(f) ? 2 : label(f) === 'Default' ? 1 : 1.5);
const label = (f) => {
  const w = f.match(WORDS);
  if (w) return w[1];
  const l = f.split('/').pop().match(/_([A-Z])(?=_|\.png$)/);
  return l ? l[1] : 'Default';
};

const families = new Map();
for (const [key, views] of groups) {
  views.sort((a, b) => a.v.localeCompare(b.v));
  const list = views.map((v) => v.f);
  const base = key.split('/').pop();
  if (STATEFUL.test(base)) {
    const k = stateKey(list[0]);
    if (!families.has(k)) families.set(k, []);
    // Lettered "sides" of a stateful piece are its states.
    for (const f of list) families.get(k).push(f);
    continue;
  }
  const cat = catOf(key);
  const name = pretty(base);
  const [w, h] = size(join(root, list[0]));
  const entry = { id: idOf(cat, name), cat, name, views: list };
  // A sheet of frames: side by side (a strip as tall as a frame), or a grid
  // of square cells read row by row (GRID: cell size and frame count, as
  // the sheets have empty cells at the end).
  const grid = GRID[list[0].split('/').pop().replace(/\.png$/, '')];
  if (grid || (w > h && w % h === 0)) {
    const [cell, n] = grid || [h, w / h];
    const frames = Array.from({ length: n }, (_, i) => `${list[0]}#${cell}@${i}`);
    entry.views = [frames[0]];
    if (TOGGLE.test(base)) {
      entry.mode = 'toggle';
      entry.states = [{ name: 'Closed', views: [frames[0]] }, { name: 'Open', views: [frames[n - 1]] }];
    } else {
      entry.mode = 'loop';
      entry.states = [{ name: 'Off', views: [frames[0]] }, { name: 'On', views: [frames[0]], frames }];
    }
    entry.frames = frames;
  }
  if (wallish(base)) entry.wall = true;
  out.push(entry);
}
for (const [k, fl] of families) {
  // The same file may sit in two folders (WashingMachine_Closed).
  const uniq = [...new Map(fl.map((f) => [f.split('/').pop(), f])).values()];
  fl.length = 0;
  fl.push(...uniq);
  fl.sort((a, b) => ORDER(a) - ORDER(b) || natural(a, b));
  const cat = catOf(k);
  const name = pretty(k.split('/').pop());
  const entry = { id: idOf(cat, name), cat, name, views: [fl[0]] };
  if (fl.length > 1) {
    // Words name a state (Closed, On); letters only number them.
    let n = 0;
    entry.states = fl.map((f) => {
      const l = label(f);
      return { name: /^([A-Z]|Default)$/.test(l) ? String((n += 1)) : l, views: [f] };
    });
  }
  if (wallish(k.split('/').pop())) entry.wall = true;
  out.push(entry);
}
for (const a of anims) {
  const first = a.channels[0];
  const key = first[0];
  const cat = catOf(key);
  const name = pretty(a.base);
  const still = a.still || first[0];
  const entry = { id: idOf(cat, name), cat, name, views: [still] };
  if (TOGGLE.test(key)) {
    entry.mode = 'toggle';
    entry.frames = first;
    entry.states = [{ name: 'Closed', views: [first[0]] }, { name: 'Open', views: [first[first.length - 1]] }];
  } else {
    entry.mode = 'loop';
    entry.states = [{ name: 'Off', views: [still] }, ...a.channels.map((c, i) => ({ name: a.channels.length > 1 ? `On ${i + 1}` : 'On', views: [c[0]], frames: c }))];
  }
  if (wallish(a.base)) entry.wall = true;
  // An animation of a piece that also has still states (the laptop shut,
  // open, and playing): one piece with all of them.
  const twin = out.find((e) => e.cat === cat && e.name === name && e.states && !e.mode);
  if (twin && entry.mode === 'loop') {
    twin.mode = 'loop';
    twin.states.push(...entry.states.slice(1));
  } else out.push(entry);
  // Pieces that only shared the folder (Toast beside the toaster).
  for (const f of a.extra) {
    const b = f.split('/').pop();
    out.push({ id: idOf(catOf(f), pretty(b)), cat: catOf(f), name: pretty(b), views: [f], ...(wallish(b) ? { wall: true } : {}) });
  }
}
// Sides the pack does not draw, drawn by scripts/room-art/backs.mjs into
// _drawn/: each is the piece turned a quarter (as the pack's B sides are),
// so with the mirrors a seat turns all four ways.
const DRAWN = {
  'Sofa/Sofa_1.png': '_drawn/Sofa_1_back.png',
  'Sofa/Sofa_1_A.png': '_drawn/Sofa_1_A_back.png',
  'Sofa/Sofa_1_B.png': '_drawn/Sofa_1_B_back.png',
  'Sofa/Sofa_2_A.png': '_drawn/Sofa_2_A_back.png',
  'Sofa/Sofa_2_B.png': '_drawn/Sofa_2_B_back.png',
  'School/Cozy_Sofa_School.png': '_drawn/Cozy_Sofa_back.png',
  'Chairs/Office_Main_Chair.png': '_drawn/Office_Main_Chair_front.png',
  'Chairs/Chair_7_D_Tile.png': '_drawn/Chair_7_back.png',
  'School/Teacher_Chair_School.png': '_drawn/Teacher_Chair_back.png',
};
for (const e of out) {
  const extra = e.views.length === 1 && DRAWN[e.views[0]];
  if (extra && existsSync(join(root, extra))) e.views.push(extra);
  // Keep the id rooms already use for the two-seat sofa.
  if (e.views[0] === 'Sofa/Sofa_2_A.png') Object.assign(e, { id: 'sofa-sofa-2', name: 'Sofa 2' });
  if (e.views[0] === 'Sofa/Sofa_2_B.png') Object.assign(e, { id: 'sofa-corner-sofa', name: 'Corner sofa' });
}
out.sort((x, y) => x.cat.localeCompare(y.cat) || natural(x.name, y.name));

writeFileSync(join(root, 'manifest.json'), JSON.stringify(out));
const cats = {};
for (const e of out) cats[e.cat] = (cats[e.cat] || 0) + 1;
console.log(`${out.length} pieces`, cats, `${out.filter((e) => e.wall).length} on walls`, `${out.filter((e) => e.states).length} with states`, `${out.filter((e) => e.frames || e.states?.some((s) => s.frames)).length} animated`);
