// Furniture for the member's room. Each piece stands on whole floor tiles
// (w along U, d along V when not turned) and is built from boxes, drawn in
// the same exact 2:1 pixel isometry as the room.
//
// One scale for everything, so pieces sit right next to each other and to
// the walls: a floor tile is 50 cm, and a metre up is 18 first-draft pixels
// (the walls, 56 px, are about 3 m). Parts are given in centimetres.

import { sprite, stretchFlat } from './roomArt.js';

export const CM_PER_TILE = 50;
const PX_PER_CM = 0.18;

// Pieces drawn here from boxes. They are also the stand-ins for sprite
// pieces when the sprite art is not available.
const DRAWN = [
  { id: 'sofa', kind: 'sofa', name: 'Sofa', w: 4, d: 2 },
  { id: 'desk', kind: 'desk', name: 'Desk', w: 3, d: 2 },
  { id: 'coffee', kind: 'table', name: 'Coffee table', w: 2, d: 1 },
  // A rug of our own: any size, a pattern and a colour (rugs.js patterns).
  { id: 'rug', kind: 'rug', name: 'Persian rug', pat: 'persian', w: 4, d: 3, flat: true, own: true },
  { id: 'rug-soviet', kind: 'rug', name: 'Soviet rug', pat: 'soviet', w: 4, d: 3, flat: true, own: true },
  { id: 'rug-kilim', kind: 'rug', name: 'Kilim', pat: 'kilim', w: 4, d: 3, flat: true, own: true },
  { id: 'rug-plain', kind: 'rug', name: 'Plain rug', pat: 'plain', w: 4, d: 3, flat: true, own: true },
  // Our own sprite (scripts/room-art/clothing-rail.mjs; the pack has no
  // rail). Its boxes stand in while the picture loads.
  { id: 'rail', kind: 'rail', name: 'Clothing rail', w: 1, d: 3, own: true, srcs: ['/assets/room/clothing-rail/base.png'] },
  // A small table with the yo-yo case on it, zipped shut
  // (scripts/room-art/yoyo-case.mjs). A click opens it as on My items.
  // A cork board for notes, on a wall (scripts/room-art/note-board.mjs).
  { id: 'note-board', kind: 'notes', name: 'Note board', w: 1, d: 1, own: true, wall: true, srcs: ['/assets/room/note-board/base.png'] },
  // The owner, always at home (scripts/room-art/avatar.mjs): grey layers
  // tinted to their avatar. Its feet stand on the middle of the tile.
  // A person takes the room around them: two tiles by two, so nothing is
  // set where their arms and the yo-yo are.
  { id: 'avatar', kind: 'avatar', name: 'You', w: 2, d: 2, fixed: true, own: true, dy: -16, srcs: [] },
  // The case alone (scripts/room-art/yoyo-case.mjs): a small thing, set on
  // the floor or on a coffee table, a shelf, a desk.
  { id: 'yoyo-case', kind: 'yoyos', name: 'Yo-yo case', w: 1, d: 1, own: true, small: true, srcs: ['/assets/room/yoyo-case/case.png'] },
  // The same yo-yos in a case of cells hung on a wall (scripts/room-art/yoyo-wall.mjs).
  { id: 'yoyo-wall', kind: 'yoyos', name: 'Yo-yo wall case', w: 2, d: 1, own: true, wall: true, srcs: ['/assets/room/yoyo-wall/base.png'] },
  // Music (scripts/room-art/turntable.mjs, record-crate.mjs): a record
  // player that sits on a table and plays, and a crate of records. The
  // records are layers over the crate: the one under the pointer rises.
  ...[
    ['turntable', 'Record player', 'turntable'],
    ['turntable-black', 'Record player, black', 'turntable-black'],
    ['turntable-white', 'Record player, white', 'turntable-white'],
  ].map(([id, name, dir]) => ({
    id,
    kind: 'turntable',
    name,
    w: 1,
    d: 1,
    own: true,
    small: true,
    srcs: [`/assets/room/${dir}/off.png`],
    mode: 'loop',
    states: [
      { name: 'Off', srcs: [`/assets/room/${dir}/off.png`], frames: null },
      { name: 'On', srcs: [`/assets/room/${dir}/play.png#48@0`], frames: [0, 1, 2, 3].map((i) => `/assets/room/${dir}/play.png#48@${i}`) },
    ],
  })),
  { id: 'crate', kind: 'crate', name: 'Record crate', w: 1, d: 1, own: true, srcs: ['/assets/room/record-crate/back.png'] },
  // Low stands with a top that things go on (scripts/room-art/stands.mjs):
  // records on shelves with the player on top, and a media console for a
  // television.
  { id: 'record-stand', kind: 'record-stand', name: 'Record stand', w: 2, d: 1, own: true, surface: true, srcs: ['/assets/room/record-stand/base.png'] },
  { id: 'tv-stand', kind: 'tv-stand', name: 'TV stand', w: 3, d: 1, own: true, surface: true, srcs: ['/assets/room/tv-stand/base.png'] },
];

// Layers drawn over a piece, each with the index of the part it shows
// (a book, a record) so the pointer can find it. hot: the part under the
// pointer, drawn pulled out. Books stand on the pack's shelving_7 only.
const CRATE = '/assets/room/record-crate';
const BOOKS = '/assets/room/shelf-books';
export const BOOK_SLOTS = 12; // the shelf holds up to 12 books
export const RECORD_SLOTS = 5; // five favourite albums (docs/room-functions.md)
// The owner's colours, set by whoever draws the room: the clothes on the
// rail (by slot) and the yo-yos on the table.
let OWNER = { rail: {}, yoyos: [], traits: null };
export const setOwnerLook = (look) => {
  OWNER = { rail: look?.rail || {}, yoyos: look?.yoyos || [], traits: look?.traits || null };
};
const NOTES = '/assets/room/note-board';
// Boards that take notes: ours, and the pack's corkboards (its notes are
// drawn for our board and pinned to the middle of theirs).
const NOTE_BOARDS = new Set(['note-board', 'office-corkboard-1', 'office-corkboard-2']);
export const NOTE_SLOTS = 6;

export const avatarSkin = () => OWNER.traits?.skin || '#FFDDBD';

// The owner's avatar, drawn by src/roomAvatar.js from the official one.
export function setAvatarSprite(name) {
  registry.get('avatar').srcs = [name];
}
export const RAIL_SLOTS = ['hoodie', 'logo-tee', 'tee', 'jeans', 'shorts', 'skirt', 'sneakers', 'socks', 'glasses'];
const RAIL = '/assets/room/clothing-rail';
const YOYO = '/assets/room/yoyo-case';
const YOYO_WALL = '/assets/room/yoyo-wall';
export const YOYO_SLOTS = 6;

export function layersOf(item, hot = null) {
  if (item.type === 'rail') {
    const out = [];
    RAIL_SLOTS.forEach((s, i) => i !== hot && out.push({ src: `${RAIL}/${s}.png`, part: i, mul: OWNER.rail[s] }));
    out.push({ src: `${RAIL}/front.png`, part: null });
    if (hot !== null && RAIL_SLOTS[hot]) out.push({ src: `${RAIL}/${RAIL_SLOTS[hot]}-hover.png`, part: hot, mul: OWNER.rail[RAIL_SLOTS[hot]] });
    return out;
  }
  if (NOTE_BOARDS.has(item.type)) {
    const n = Math.min(NOTE_SLOTS, item.notes?.length || 0);
    const frame = item.type === 'note-board' ? undefined : `${NOTES}/base.png`;
    const out = [];
    for (let i = 0; i < n; i += 1) if (i !== hot) out.push({ src: `${NOTES}/note-${i}.png`, part: i, frame });
    if (hot !== null && hot < n) out.push({ src: `${NOTES}/note-${hot}-hover.png`, part: hot, frame });
    return out;
  }
  if (item.type === 'yoyo-case') return [{ src: `${YOYO}/case${hot === 0 ? '-hover' : ''}.png`, part: 0 }];
  if (item.type === 'yoyo-wall') {
    // The owner's yo-yos in their colours, the avatar's own first; one grey
    // yo-yo when the room does not know them yet.
    const n = Math.min(YOYO_SLOTS, Math.max(1, OWNER.yoyos.length));
    const out = [];
    for (let i = 0; i < n; i += 1) if (i !== hot) out.push({ src: `${YOYO_WALL}/yoyo-${i}.png`, part: i, mul: OWNER.yoyos[i] });
    if (hot !== null && hot < n) out.push({ src: `${YOYO_WALL}/yoyo-${hot}-hover.png`, part: hot, mul: OWNER.yoyos[hot] });
    return out;
  }
  if (item.type === 'crate') {
    const n = Math.min(RECORD_SLOTS, item.records?.length || 0);
    const out = [];
    const rec = (i) => recordSrc(item.records[i], i);
    for (let i = 0; i < n; i += 1) if (i !== hot) out.push({ src: rec(i), part: i });
    out.push({ src: `${CRATE}/front.png`, part: null });
    if (hot !== null && hot < n) out.push({ src: rec(hot), part: hot, dy: -18 });
    return out;
  }
  if (item.type === 'living-room-shelving-7') {
    const n = Math.min(BOOK_SLOTS, item.books?.length || 0);
    const out = [];
    // Each book in its own colour (a book from the catalogue: its cover's).
    const book = (i, o) => spineSrc(`${BOOKS}/book-${i}${o ? '-out' : ''}.png`, item.books[i]?.color);
    for (let i = 0; i < n; i += 1) if (i !== hot) out.push({ src: book(i, false), part: i });
    if (hot !== null && hot < n) out.push({ src: book(hot, true), part: hot });
    return out;
  }
  return null;
}
// A record's picture: its album's cover on the sleeve once that is ready,
// a plain sleeve until then.
const coverSrc = (r, i) => (r?.cover ? `cover:${i}:${r.cover}` : null);
function recordSrc(r, i) {
  const c = coverSrc(r, i);
  return c && sprite(c) ? c : `${CRATE}/record-${i}.png`;
}
// A book's spine repainted in its colour; the plain picture until that is
// ready.
function spineSrc(path, hex) {
  if (!/^#[0-9A-Fa-f]{6}$/.test(hex || '')) return path;
  const p = `spine:${hex}:${path}`;
  return sprite(p) ? p : path;
}

// The pictures this very piece needs beyond its type's: album covers.
export const srcsOfItem = (item) => [
  ...srcsOf(item.type),
  ...(item.type === 'crate' ? (item.records || []).slice(0, RECORD_SLOTS).map(coverSrc).filter(Boolean) : []),
  ...(item.type === 'living-room-shelving-7'
    ? (item.books || []).slice(0, BOOK_SLOTS).flatMap((b, i) =>
        /^#[0-9A-Fa-f]{6}$/.test(b.color || '') ? [`spine:${b.color}:${BOOKS}/book-${i}.png`, `spine:${b.color}:${BOOKS}/book-${i}-out.png`] : [],
      )
    : []),
];

// Every layer picture a piece may use, to load before drawing it.
export function layerSrcs(type) {
  if (NOTE_BOARDS.has(type)) return [`${NOTES}/base.png`, ...Array.from({ length: NOTE_SLOTS }, (_, i) => [`${NOTES}/note-${i}.png`, `${NOTES}/note-${i}-hover.png`]).flat()];
  if (type === 'rail') return [`${RAIL}/front.png`, ...RAIL_SLOTS.flatMap((s) => [`${RAIL}/${s}.png`, `${RAIL}/${s}-hover.png`])];
  if (type === 'yoyo-case') return [`${YOYO}/case.png`, `${YOYO}/case-hover.png`];
  if (type === 'yoyo-wall') return Array.from({ length: YOYO_SLOTS }, (_, i) => [`${YOYO_WALL}/yoyo-${i}.png`, `${YOYO_WALL}/yoyo-${i}-hover.png`]).flat();
  if (type === 'crate') return [`${CRATE}/front.png`, ...Array.from({ length: RECORD_SLOTS }, (_, i) => `${CRATE}/record-${i}.png`)];
  if (type === 'living-room-shelving-7') return Array.from({ length: BOOK_SLOTS }, (_, i) => [`${BOOKS}/book-${i}.png`, `${BOOKS}/book-${i}-out.png`]).flat();
  return [];
}

// Pieces a visitor may open: a shelf of books, records, the wardrobe.
const BOOKSHELVES = new Set(['living-room-shelving-7', 'living-room-shelving-6', 'office-rack', 'office-long-rack', 'japanese-room-japanese-shelf', 'kitchen-shelf']);
// The piece that holds the records when this one is opened: a player
// opens the crate beside it, if the room has one.
export function holderOf(item, items) {
  if (itemDef(item.type).kind !== 'turntable') return item;
  return items.find((i) => i.type === 'crate') || item;
}
// Computers open a screen: people, projects, guestbook.
const COMPUTERS = new Set(['computer-bendedscreen-a', 'computer-macbook-1', 'computer-newimac', 'computer-oldimac', 'computer-oldpc', 'computer-pctower', 'computer-rotationscreen', 'computer-vertical-screen']);
export function useOf(type) {
  if (COMPUTERS.has(type)) return 'computer';
  if (type === 'rail') return 'wardrobe';
  if (type === 'yoyo-case' || type === 'yoyo-wall') return 'yoyos';
  if (NOTE_BOARDS.has(type)) return 'notes';
  if (type === 'crate') return 'records'; // the player itself just plays
  if (BOOKSHELVES.has(type)) return 'books';
  return null;
}

// Pieces from the sprite pack, from its catalogue (manifest.json). A piece
// has one to four sprites (sides of it, or states of a hanging piece); the
// tiles each stands on come from its pixels. A floor piece with one or two
// sprites also turns to their mirror images.
let ART = [];
const registry = new Map(DRAWN.map((d) => [d.id, d]));

// Big rugs lie flat: things stand on them.
const FLAT = /Carpet|Rug|Bath_Carpet|Mat\b/i;

export function setArtItems(list) {
  ART = (list || []).map((e) => ({
    id: e.id,
    kind: e.cat,
    name: e.name,
    wall: Boolean(e.wall),
    flat: FLAT.test(e.views[0]),
    srcs: e.views.map((v) => (e.frame ? `${v}#${e.frame}` : v)),
    // States (a window's blinds, a lamp on, a door open) and animation:
    // loop plays a state's frames over and over; toggle plays the frames
    // between closed and open when the state changes.
    states: e.states ? e.states.map((s) => ({ name: s.name, srcs: s.views, frames: s.frames || null })) : null,
    mode: e.mode || null,
    frames: e.frames || null,
    // Televisions stand on something (a TV stand, a table): the pack draws
    // a thin set on little feet in a 2 x 2 cell; it takes two tiles in a row.
    ...(e.cat === 'Televisions TV' ? { fixed: true, w: 2, d: 1, onTop: true } : {}),
  }));
  registry.clear();
  for (const d of [...DRAWN, ...ART]) registry.set(d.id, d);
}

export const artItems = () => ART;
export const drawnItems = () => DRAWN;
export const itemDef = (type) => registry.get(type) || DRAWN[0];

// The sprites a piece may use, to load before drawing it: every state and
// every frame.
export const srcsOf = (type) => {
  const def = itemDef(type);
  const all = [...(def.srcs || [])];
  for (const s of def.states || []) all.push(...s.srcs, ...(s.frames || []));
  all.push(...(def.frames || []));
  all.push(...layerSrcs(type));
  return [...new Set(all)];
};

// The animation clock, set by whoever draws the room (ms).
export const FRAME_MS = 110;
let NOW = 0;
export const setNow = (t) => {
  NOW = t;
};

// A piece's states: [{ name }], or null when it has only one look.
export const statesOf = (type) => {
  const s = itemDef(type).states;
  return s && s.length > 1 ? s : null;
};

// The piece turned to its next state; toggles start their animation.
export function nextState(item, now) {
  const states = statesOf(item.type);
  if (!states) return item;
  const st = ((item.st || 0) + 1) % states.length;
  return itemDef(item.type).mode === 'toggle' ? { ...item, st, t0: now } : { ...item, st };
}

// Is something in the room moving at this moment?
export function animating(items, now) {
  return items.some((it) => {
    const def = itemDef(it.type);
    if (def.mode === 'loop') return Boolean(def.states?.[it.st || 0]?.frames);
    if (def.mode === 'toggle' && it.t0 != null) return now - it.t0 < (def.frames?.length || 0) * FRAME_MS;
    return false;
  });
}

// Views of a sprite piece; null for a drawn piece. Each view: { src, flip,
// w, d }.
export function viewsOf(def, st = 0) {
  if (!def?.srcs) return null;
  const srcs = def.states?.[st]?.srcs || def.srcs;
  const base = srcs.map((src) => {
    const s = sprite(src);
    if (def.fixed) return { src, flip: false, w: def.w, d: def.d, dy: def.dy || 0 };
    return { src, flip: false, w: s ? s.fw : def.w || 1, d: s ? s.fd : def.d || 1, dy: def.dy || 0 };
  });
  if (def.wall || base.length > 2) return base;
  return [...base, ...base.map((v) => ({ ...v, flip: true, w: v.d, d: v.w }))];
}

// Which way a piece faces when it is first set down and in the menu. The
// pack mostly draws a piece's front towards the viewer's left (sofas,
// cupboards, beds, a desk's drawers); the rest start at the view that faces
// that way: a view index into viewsOf (for one picture, 1 is it mirrored;
// for two, 1 is the B side and 2 the first mirrored; for four, 1 is B).
// The B sides the pack lacks are drawn by scripts/room-art/backs.mjs.
const REST_VIEW = {
  'sofa-sofa-3': 1,
  'chairs-chair-2': 1,
  'chairs-chair-3': 1,
  'chairs-chair-4': 1,
  'chairs-chair-5': 1,
  'chairs-chair-6': 1,
  'chairs-gchair-9': 1,
  'chairs-office-main-chair': 1,
  'school-teacher-chair': 2,
  'school-cozy-sofa': 2,
  'office-office-wood-closet-base': 1,
};
// The view a piece rests at, so every piece in the menu and new in the room
// faces the same way: its front down-left, towards 7-8 o'clock. The pack's
// first picture mostly does; the pieces it draws the other way are listed
// above (REST_VIEW) or turned in FLIP_REST to the other side. A carpet lies
// with its long side down-left; a wall piece is shown as hung on the right
// wall.
const FLIP_REST = new Set([
  'carpets-carpet-7',
  'clocks-clock',
  'lab-camera-1',
  'office-tv-off',
  'televisions-tv-tv',
  'living-room-speaker-6',
  'staircase-stairrailing-back',
  'staircase-staircase-front-1',
  'staircase-staircase-front-2',
  'school-chair-rotation-ani',
  'school-teacher-table',
  'school-table',
  'tables-office-kitchen-table',
  'tables-table-11',
  'tables-table-12',
  'tables-table-14',
  'japanese-room-japanese-table',
  'living-room-smalltable-5',
  'living-room-shelving-7',
  'office-long-rack',
  'office-office-wood-closet',
  'school-hanger',
  'computer-rotationscreen',
  'computer-vertical-screen',
]);
export function restRot(type) {
  const def = itemDef(type);
  const views = viewsOf(def);
  if (!views) return 0;
  if (REST_VIEW[type] != null) return REST_VIEW[type] < views.length ? REST_VIEW[type] : 0;
  if (def.wall) return 0;
  const mirror = views.findIndex((v) => v.flip && v.src === views[0].src);
  if (mirror < 0) return 0;
  const base = def.flat && views[0].w < views[0].d ? mirror : 0;
  return FLIP_REST.has(type) ? (base ? 0 : mirror) : base;
}
// The picture a piece shows in the menu: its rest view (a wall piece as it
// hangs on the right wall).
export function restView(type) {
  const def = itemDef(type);
  const views = viewsOf(def);
  if (!views) return null;
  const v = views[restRot(type)];
  if (def.wall) return { ...v, flip: sprite(v.src)?.faces === 'left' };
  return v;
}

// Sizes a carpet may be laid at, in tiles.
export const RUG_SIZES = [[2, 2], [3, 2], [4, 3], [5, 3], [6, 4], [8, 5]];
export const RUG_DEFAULT = '#8E2F2F';
export const isOwnRug = (type) => itemDef(type).kind === 'rug' && Boolean(itemDef(type).own);
// Any carpet may be laid at a size of its own: ours are woven to it, the
// pack's are stretched to it (their border kept, their middle repeated).
export const isCarpet = (type) => itemDef(type).flat && !itemDef(type).wall;

// The view a piece shows at its turn.
export function viewOf(item) {
  const def = itemDef(item.type);
  const views = viewsOf(def, item.st || 0);
  if (!views) return null;
  const v = views[(item.rot || 0) % views.length];
  // The frame of an animation playing now, where its picture has arrived.
  let src = null;
  const frames = def.states?.[item.st || 0]?.frames;
  if (def.mode === 'loop' && frames) src = frames[Math.floor(NOW / FRAME_MS) % frames.length];
  if (def.mode === 'toggle' && def.frames && item.t0 != null) {
    const i = Math.floor((NOW - item.t0) / FRAME_MS);
    const n = def.frames.length;
    if (i >= 0 && i < n) src = def.frames[item.st === 1 ? i : n - 1 - i];
  }
  let out = src && sprite(src) ? { ...v, src } : v;
  // A piece raised or lowered a few sprite pixels (the avatar sitting).
  if (item.dy) out = { ...out, dy: (out.dy || 0) + item.dy };
  // A pack carpet laid at a size of its own: its picture redrawn to that
  // size (in the picture's own turn: a mirrored view swaps the two sides).
  if (def.flat && !def.own && item.rw && sprite(out.src)) {
    const [w, d] = (item.rot || 0) % 2 ? [item.rd, item.rw] : [item.rw, item.rd];
    const name = out.flip ? stretchFlat(out.src, d, w) : stretchFlat(out.src, w, d);
    if (name) return { ...out, src: name, w, d };
  }
  return out;
}

// Small things (a mug, a book, a lamp) may stand on other pieces and are
// lifted to their tops.
export function isSmall(item) {
  const def = itemDef(item.type);
  if (!def.srcs || (def.own && !def.small) || def.wall || def.flat) return false;
  if (def.onTop) return true;
  const s = sprite(def.srcs[0]);
  if (!s) return false;
  if (s.fw === 1 && s.fd === 1 && s.y1 - s.y0 < 40) return true;
  // Desk things (screens, keyboards, printers) are bigger but still go on
  // a desk or a table: up to two tiles and not too tall.
  return DESK_KINDS.has(def.kind) && s.fw * s.fd <= 2 && s.y1 - s.y0 < 56;
}
const DESK_KINDS = new Set(['Computer', 'Office', 'Televisions TV']);

// Height of a piece's top, in pixels at density 2, to set small things on.
export function topOf(item) {
  const v = viewOf(item);
  const s = v && sprite(v.src);
  if (!s) return 0;
  return Math.max(0, s.y1 - s.y0 + 1 - (v.w + v.d) * 8 - 2);
}

// A warm palette: orange wood, red textile, cream thread, chrome.
const WOOD = '#C8763A';
const WOOD_SIDE = '#A65F2C';
const WOOD_DARK = '#7E4520';
const BRASS = '#EAD9A8';
const STEEL = '#D3D7DC';
const STEEL_DARK = '#8A9099';
const SOFA_FRAME = '#8A2E2C';
const SOFA_ARM = '#A63A36';
const SOFA_CUSHION = '#BD4A42';
export const RUG = '#9E3B3B';
const GARMENTS = ['#EDE6D8', '#2F3540', '#8FA3B8', '#C0574A', '#D9B95E'];
const VINYL = '#1A1A1A';
const SLEEVES = ['#D9B95E', '#2F3540', '#C0574A', '#8FA3B8', '#EDE6D8', '#5E7D4E'];

// A part in centimetres: a across the width, b across the depth (b = 0 at
// the back), z up from the floor.
const box = (a0, a1, b0, b1, z0, z1, color, extra) => ({
  a0: a0 / CM_PER_TILE,
  a1: a1 / CM_PER_TILE,
  b0: b0 / CM_PER_TILE,
  b1: b1 / CM_PER_TILE,
  z0: z0 * PX_PER_CM,
  z1: z1 * PX_PER_CM,
  color,
  ...extra,
});

function partsOf(type) {
  switch (type) {
    case 'sofa': {
      // 200 x 95 cm, seat at 45 cm, back at 85 cm, arms at 62 cm.
      const parts = [
        box(8, 14, 10, 16, 0, 9, WOOD_DARK),
        box(186, 192, 10, 16, 0, 9, WOOD_DARK),
        box(8, 14, 84, 90, 0, 9, WOOD_DARK),
        box(186, 192, 84, 90, 0, 9, WOOD_DARK),
        box(4, 196, 4, 96, 9, 32, SOFA_FRAME),
        box(4, 196, 4, 24, 32, 85, SOFA_FRAME),
        box(4, 24, 4, 96, 32, 62, SOFA_ARM),
        box(176, 196, 4, 96, 32, 62, SOFA_ARM),
      ];
      for (let i = 0; i < 3; i += 1) {
        const a = 24 + i * 50.67;
        parts.push(box(a, a + 50.67, 24, 40, 32, 80, SOFA_CUSHION)); // back cushion
        parts.push(box(a, a + 50.67, 40, 94, 32, 45, SOFA_CUSHION)); // seat cushion
      }
      return parts;
    }
    case 'desk':
      // 140 x 70 cm top at 75 cm; a leg panel on the left, three drawers on
      // the right.
      return [
        box(10, 16, 20, 82, 0, 72, WOOD_SIDE),
        box(100, 145, 20, 80, 0, 72, WOOD_SIDE),
        box(102, 143, 80, 82, 50, 70, WOOD),
        box(102, 143, 80, 82, 27, 48, WOOD),
        box(102, 143, 80, 82, 3, 25, WOOD),
        box(116, 129, 82, 84, 59, 61, BRASS),
        box(116, 129, 82, 84, 36, 38, BRASS),
        box(116, 129, 82, 84, 13, 15, BRASS),
        box(16, 100, 20, 23, 36, 72, WOOD_DARK), // back panel
        box(5, 145, 15, 85, 72, 76, WOOD),
      ];
    case 'coffee':
      // 96 x 46 cm, 42 cm high, with a shelf.
      return [
        box(6, 11, 6, 11, 0, 38, WOOD_DARK),
        box(89, 94, 6, 11, 0, 38, WOOD_DARK),
        box(6, 11, 39, 44, 0, 38, WOOD_DARK),
        box(89, 94, 39, 44, 0, 38, WOOD_DARK),
        box(11, 89, 11, 39, 10, 13, WOOD_SIDE),
        box(2, 98, 2, 48, 38, 42, WOOD),
      ];
    case 'rug':
      // 200 x 150 cm.
      return [box(0, 200, 0, 150, 0, 1, RUG, { rug: true })];
    case 'rail': {
      // 150 cm wide, 160 cm high, clothes 70 to 95 cm long.
      const parts = [
        box(4, 22, 12, 38, 0, 4, STEEL_DARK),
        box(128, 146, 12, 38, 0, 4, STEEL_DARK),
        box(11, 15, 23, 27, 4, 160, STEEL),
        box(135, 139, 23, 27, 4, 160, STEEL),
        box(11, 139, 22, 28, 154, 160, STEEL),
      ];
      GARMENTS.forEach((c, i) => {
        const a = 22 + i * 21.5;
        parts.push(box(a + 7, a + 10, 23, 27, 146, 154, STEEL_DARK)); // hanger hook
        parts.push(box(a, a + 17, 9, 41, i % 2 ? 60 : 75, 146, c));
      });
      // Drawn long along a; the sprite runs along b, so turn to match it.
      return parts.map((p) => ({ ...p, a0: p.b0, a1: p.b1, b0: p.a0, b1: p.a1 }));
    }
    case 'turntable':
      // A 100 x 45 cm cabinet, 55 cm high, the player on top.
      return [
        box(4, 96, 4, 44, 0, 4, WOOD_DARK),
        box(2, 98, 2, 46, 4, 55, WOOD),
        box(98, 99, 6, 42, 10, 50, WOOD_SIDE),
        box(14, 86, 8, 40, 55, 63, STEEL_DARK),
        box(24, 60, 10, 38, 63, 64, VINYL),
        box(68, 72, 30, 34, 63, 70, STEEL),
      ];
    case 'crate': {
      // A 40 x 40 cm crate, 32 cm high, records standing in it.
      const parts = [box(2, 48, 2, 48, 0, 32, WOOD_SIDE)];
      SLEEVES.forEach((c, i) => parts.push(box(6, 44, 8 + i * 6, 11 + i * 6, 32, 40 - (i % 2) * 3, c)));
      return parts;
    }
    default:
      return [];
  }
}

// Tiles the piece covers once turned: rot 1 and 3 swap width and depth.
export function footprint(item) {
  const v = viewOf(item);
  if (v) return { w: v.w, d: v.d };
  const def = itemDef(item.type);
  const w = item.rw || def.w;
  const d = item.rd || def.d;
  return item.rot % 2 ? { w: d, d: w } : { w, d };
}

// Turn a local point (a, b) inside a w x d piece by rot quarter turns.
function turn(a, b, w, d, rot) {
  switch (rot % 4) {
    case 1:
      return [d - b, a];
    case 2:
      return [w - a, d - b];
    case 3:
      return [b, w - a];
    default:
      return [a, b];
  }
}

// Boxes in floor tiles (u, v) and pixels up, ready to draw.
export function boxesOf(item, k) {
  const def = itemDef(item.type);
  if (def.srcs && !def.own) return [];
  if (isOwnRug(item.type)) {
    const f = footprint(item);
    return [{ u0: item.u, u1: item.u + f.w, v0: item.v, v1: item.v + f.d, z0: 0, z1: Math.max(1, Math.round(k / 2)), color: item.tint || RUG_DEFAULT, rug: item.pat || def.pat || 'persian' }];
  }
  return partsOf(item.type).map((p) => {
    const [ua, va] = turn(p.a0, p.b0, def.w, def.d, item.rot);
    const [ub, vb] = turn(p.a1, p.b1, def.w, def.d, item.rot);
    return {
      u0: item.u + Math.min(ua, ub),
      u1: item.u + Math.max(ua, ub),
      v0: item.v + Math.min(va, vb),
      v1: item.v + Math.max(va, vb),
      z0: Math.round(p.z0 * k),
      z1: Math.max(Math.round(p.z0 * k) + 1, Math.round(p.z1 * k)),
      color: p.color,
      rug: p.rug,
    };
  });
}

// Every tile the piece stands on.
export function tilesOf(item) {
  const { w, d } = footprint(item);
  const out = [];
  for (let i = 0; i < w; i += 1) for (let j = 0; j < d; j += 1) out.push([item.u + i, item.v + j]);
  return out;
}

// Can the piece stand here? Inside the floor, and not on another piece
// (a rug is flat: things may stand on it, it may lie under things).
export function fits(item, items, onTile) {
  const def = itemDef(item.type);
  if (def.wall) return true; // hanging pieces are checked against their wall
  if (isSmall(item)) {
    // A small thing stands on the floor or on a piece of furniture with a
    // top (a table, a shelf), never on our own pieces (the avatar, the rail,
    // the crate) and never on another small thing.
    const mine = tilesOf(item);
    if (!mine.every(([u, v]) => onTile(u, v))) return false;
    const here = new Set(mine.map(([u, v]) => `${u},${v}`));
    const onTop = new Set();
    for (const other of items) {
      if (other.id === item.id) continue;
      const od = itemDef(other.type);
      if (od.wall || od.flat) continue;
      const shared = tilesOf(other).filter(([u, v]) => here.has(`${u},${v}`));
      if (!shared.length) continue;
      if (isSmall(other) || (od.own && !od.surface) || topOf(other) <= 0) return false;
      for (const [u, v] of shared) onTop.add(`${u},${v}`);
    }
    // All on the floor, or all on furniture: not half off the edge.
    return onTop.size === 0 || onTop.size === here.size;
  }
  const flat = def.flat;
  const mine = tilesOf(item);
  if (!mine.every(([u, v]) => onTile(u, v))) return false;
  const taken = new Set();
  for (const other of items) {
    if (other.id === item.id || itemDef(other.type).wall || isSmall(other)) continue;
    if (Boolean(itemDef(other.type).flat) !== Boolean(flat)) continue;
    for (const [u, v] of tilesOf(other)) taken.add(`${u},${v}`);
  }
  return mine.every(([u, v]) => !taken.has(`${u},${v}`));
}

// The book or record under pixel i: the one pulled out keeps the pointer
// while the pointer is on it; otherwise the one that stands there at rest.
// This keeps a lifted record from flickering on and off.
export function partAt(ids, i, hot) {
  const id = ids?.[i] ?? 0;
  if (!(id > 0 && id < 1000) || !ids.parts) return null;
  const now = ids.parts[i] - 1;
  if (hot && hot.id === id && now === hot.part) return hot.part;
  const rest = ids.rest[i] - 1;
  return rest >= 0 ? rest : now >= 0 ? now : null;
}

// Things standing on a piece (a monitor and a mouse on a desk) travel with
// it: moved by the same step, and turned with it, each keeping its place on
// the top. before and after are the piece before and after the change.
export function carryAlong(items, before, after) {
  if (isSmall(before) || itemDef(before.type).wall) return items;
  const fb = footprint(before);
  const fa = footprint(after);
  // On it: standing on one of its tiles (lifted, so not on the floor).
  const inside = (it) =>
    tilesOf(it).some(([u, v]) => u >= before.u && u < before.u + fb.w && v >= before.v && v < before.v + fb.d);
  const turns = ((after.rot || 0) - (before.rot || 0) + 4) % 4;
  const top = topOf(after);
  return items.map((it) => {
    if (it.id === before.id || !isSmall(it) || !inside(it)) return it;
    let a = it.u - before.u;
    let b = it.v - before.v;
    let rot = it.rot || 0;
    let w = fb.w;
    let d = fb.d;
    for (let k = 0; k < turns; k += 1) {
      const f = footprint({ ...it, rot });
      // A quarter turn: (a, b) in a w x d top goes to (d - b - depth, a).
      [a, b] = [d - b - f.d, a];
      [w, d] = [d, w];
      rot = (rot + 1) % 4;
    }
    const f = footprint({ ...it, rot });
    a = Math.max(0, Math.min(a, fa.w - f.w));
    b = Math.max(0, Math.min(b, fa.d - f.d));
    return { ...it, u: after.u + a, v: after.v + b, rot, z: top || it.z };
  });
}
