// Every room starts furnished (founder's decision 2026-12-17): the pieces
// that do something stand in it from the start, so a new member's profile
// already has a TV, a sofa, a record player with its crate, a bookshelf, a
// computer on a desk, the yo-yo case and the note board, windows and a door.
// Random builds the same set again in other pieces, colours and walls, like
// Random on the avatar. What the member put in them (records, books, notes)
// moves to the new pieces.

import { fits, footprint, itemDef, restRot, setArtItems, srcsOf, tilesOf, topOf, viewsOf } from './roomItems.js';
import { loadManifest, loadSprites, FLOOR_ART, WALL_ART } from './roomArt.js';
import { density, drawRoom, normalizeRoom, setDensity, onTile, ROOM_DEFAULTS, ROOM_PALETTES, withAvatar } from './room.js';

const one = (list) => list[Math.floor(Math.random() * list.length)];

// Each role: the pieces it may be (the first is the default), where it goes,
// and what it carries over from the old room.
// The plan is an interior, not a row along one wall (founder 2026-12-17).
// Wall A and wall B are the two back walls (Random may swap them).
// - Sitting place in the middle of the room: the sofa at the middle of
//   wall A with its back to it, the TV at the middle of wall B, both facing
//   into the room; the rug lies where their looks meet, the owner on it.
// - Music in the corner of wall B: the record player on its stand, the crate
//   of records beside it.
// - A plant in the back corner (anything taller there would stand in front
//   of what is on the other wall), the yo-yo case over it, the bookshelf
//   beside it.
// - A work place at the far end of wall A: the desk, the computer on it, the
//   chair pulled up to it, the note board over it.
// - The door at the far end of wall B, the clothes rail by it, a plant
//   under the second window between the TV and the rail.
// - A window over the sofa for light; none behind the TV.
// Every piece stands with its back to a wall and faces into the room; at
// is its place along that wall as a share of the wall's length. The pieces
// that do something are placed first, the plants last, so in a small room
// it is a plant that is left out. A small room takes the armchair and the
// small desk (small: the picks for it), packs the walls tighter (smallAt),
// puts the record player and the crate on the ends of the TV stand and the
// rail wherever it hides nothing, or leaves it out.
const ROLES = [
  { role: 'bookshelf', pick: ['living-room-shelving-7'], wall: 'A', at: 0.22, smallAt: 0.17, keep: 'books' },
  { role: 'door', pick: ['doors-door-2-brown', 'doors-door-1-beige', 'doors-door-5-green', 'doors-door-7-black', 'doors-door-6-blue'], hang: 'B', at: 0.93, z: 0 },
  { role: 'tv-stand', pick: ['tv-stand'], wall: 'B', at: 0.46, smallAt: 0.3 },
  { role: 'tv', pick: ['televisions-tv-tv', 'televisions-tv-bigtv'], on: 'tv-stand' },
  { role: 'sofa', pick: ['sofa-sofa-4', 'sofa-sofa-3', 'sofa-sofa-2', 'sofa-sofa-1'], small: ['sofa-sofa-1'], wall: 'A', at: 0.52, smallAt: 0.88 },
  { role: 'desk', pick: ['desks-desk-1', 'desks-desk-2', 'desks-desk-3'], small: ['desks-desk-2'], wall: 'A', at: 0.84, smallAt: 0.55 },
  { role: 'computer', pick: ['computer-newimac', 'computer-oldimac', 'computer-macbook-1', 'computer-oldpc'], on: 'desk' },
  { role: 'chair', pick: ['chairs-office-main-chair', 'chairs-basic-office-chair', 'chairs-gchair-9'], at: 'desk' },
  { role: 'record-stand', pick: ['record-stand'], wall: 'B', at: 0.16, smallAt: 0.62 },
  { role: 'turntable', pick: ['turntable', 'turntable-black', 'turntable-white'], on: 'record-stand' },
  { role: 'crate', pick: ['crate'], wall: 'B', at: 0.24, keep: 'records' },
  { role: 'rail', pick: ['rail'], wall: 'B', at: 0.78 },
  { role: 'plant', pick: ['plants-plant-1', 'plants-plant-2', 'plants-plant-3', 'plants-plant-5'], wall: 'A', at: 0.02 },
  { role: 'plant2', pick: ['plants-plant-3', 'plants-plant-5', 'plants-cactus-1', 'plants-sun-flower'], wall: 'B', at: 0.64 },
  { role: 'rug', pick: ['rug', 'rug-kilim', 'rug-soviet', 'rug-plain'], at: 'rug' },
  { role: 'notes', pick: ['office-corkboard-2', 'office-corkboard-1', 'note-board'], hang: 'A', at: 'desk', z: 60, keep: 'notes' },
  { role: 'yoyo', pick: ['yoyo-wall'], hang: 'A', at: 'plant', z: 56 },
  { role: 'window', pick: ['windows-window-7', 'windows-window-8', 'windows-window-11'], hang: 'A', at: 'sofa', z: 40 },
  { role: 'window2', pick: ['windows-window-7', 'windows-window-8', 'windows-window-11'], hang: 'B', at: 'plant2', z: 40 },
];
const KINDS_OF = new Map(ROLES.map((r) => [r.role, new Set(r.pick)]));

// Everything a starter room may use, to load before placing (the tops of
// tables and the size of small things come from their pictures).
async function ready() {
  const list = await loadManifest();
  if (list) setArtItems(list);
  await loadSprites([...new Set(ROLES.flatMap((r) => r.pick.flatMap((t) => srcsOf(t))))]);
}

// The turn that puts a piece's back to a wall. Pictures face down-left at
// rest (back to the right wall); their mirror faces down-right (back to the
// left wall). Our own pieces turn a quarter for the left wall.
export function faceRot(type, side) {
  const views = viewsOf(itemDef(type));
  const rest = restRot(type);
  if (!views) return side === 'right' ? 0 : 1;
  const r = views[rest];
  const j = views.findIndex((v) => v.src === r.src && Boolean(v.flip) !== Boolean(r.flip));
  const pair = j >= 0 ? [rest, j] : [rest];
  // A long piece faces across its length: along the right wall it is
  // longer in u, along the left wall longer in v.
  const along = (i) => (side === 'right' ? views[i].w - views[i].d : views[i].d - views[i].w);
  const best = pair.reduce((a, b) => (along(b) > along(a) ? b : a));
  if (along(best) > 0) return best;
  return side === 'right' ? rest : pair[1] ?? rest;
}

// What the old room's pieces held, by role, to move into the new ones.
function heldBy(items) {
  const out = {};
  for (const it of items || []) {
    for (const r of ROLES) {
      if (!r.keep || !it[r.keep]?.length) continue;
      if (KINDS_OF.get(r.role).has(it.type) || (r.keep === 'notes' && it.notes?.length)) out[r.keep] = it[r.keep];
    }
  }
  return out;
}

// Is a piece at least `gap` tiles from every other piece standing on the
// floor (rugs and things on top of others aside)?
function apart(it, items, gap) {
  const mine = tilesOf(it);
  return items.every((o) => {
    if (o.id === it.id || o.side || itemDef(o.type).flat || (o.z || 0) > 0) return true;
    return tilesOf(o).every(([u, v]) => mine.every(([a, b]) => Math.max(Math.abs(a - u), Math.abs(b - v)) > gap));
  });
}

// How much of a piece shows (0..1) when it joins the room: its pixels
// drawn alone against those still its own with everything else there.
const scratch = typeof document !== 'undefined' ? document.createElement('canvas') : null;
// news: the piece, or a piece with what stands on it; pass: pieces it may
// stand in front of (the desk behind its chair).
export function seen(room, items, news, pass = []) {
  // At one pixel a pixel: the same picture, a quarter of the work.
  const k = density();
  setDensity(1);
  try {
    return seenAt(room, items, [].concat(news), pass);
  } finally {
    setDensity(k);
  }
}
function seenAt(room, items, news, pass) {
  const alone = drawRoom(scratch, { ...room, items: news }, {});
  const before = drawRoom(scratch, { ...room, items }, {});
  const all = drawRoom(scratch, { ...room, items: [...items, ...news] }, {});
  const first = items.length + 1;
  let n = 0;
  let k = 0;
  // Each piece already there: how much of it shows, and how much of that
  // the new pieces would hide.
  const had = new Map();
  const lost = new Map();
  // Ids past the pieces are walls, windows and the like.
  const piece = (x) => (x > 0 && x < 1000 ? x : 0);
  for (let p = 0; p < alone.length; p += 1) {
    const b = piece(before[p]);
    if (b) had.set(b, (had.get(b) || 0) + 1);
    if (!piece(alone[p])) continue;
    n += 1;
    if (piece(all[p]) < first) continue;
    k += 1;
    if (b) lost.set(b, (lost.get(b) || 0) + 1);
  }
  let worst = 0;
  for (const [b, m] of lost) {
    const was = items[b - 1];
    if (itemDef(was.type).flat || pass.includes(was)) continue;
    worst = Math.max(worst, m / had.get(b));
  }
  // What shows of it, and the most it takes from a piece already there,
  // counted three times: a new piece may show a little less of itself, but
  // should hardly hide anything.
  seen.harm = worst;
  return n ? Math.min(k / n, 1 - 3 * worst) : 1 - 3 * worst;
}

// Half the width of a hanging piece along its wall, in tiles.
function hangHalf(type) {
  const def = itemDef(type);
  return def.kind === 'Doors' ? 1 : def.kind === 'Windows' ? 1.25 : 1;
}

// The pieces of a laid-out room by role, to lay them out again, and which
// wall the sofa is on.
function rolesIn(items) {
  const out = {};
  if (!items) return out;
  for (const it of items) {
    const r = ROLES.find((x) => x.pick.includes(it.type) && !out[x.role]);
    if (r) out[r.role] = it.type;
    if (r?.role === 'sofa') out.swap = !(it.v === 0);
  }
  return out;
}

// Is this room still the starter plan (every piece one of its roles)?
export function isStarterLike(room) {
  const items = (room?.items || []).filter((i) => i.type !== 'avatar');
  return items.length > 4 && items.every((i) => ROLES.some((r) => r.pick.includes(i.type)));
}

// A piece set in the middle of another's top, turned the same way. room:
// to find the middle by the pictures.
export function onTopOf(under, type, face, room = null) {
  const top = footprint(under);
  const views = viewsOf(itemDef(type));
  const z = topOf(under);
  // The turns it may take: those that fit on the top (the one it faces at
  // that wall first).
  const first = faceRot(type, face);
  let rots = views ? views.map((_, i) => i).filter((i) => views[i].w <= top.w && views[i].d <= top.d) : [first];
  if (!rots.length) rots = [first];
  rots.sort((a, b) => (b === first) - (a === first));
  const spotsOf = (rot) => {
    const mine = footprint({ type, rot });
    const out = [];
    for (let u = under.u; u + mine.w <= under.u + top.w; u += 1) {
      for (let v = under.v; v + mine.d <= under.v + top.d; v += 1) out.push({ type, u, v, rot, z });
    }
    return out.length ? out : [{ type, u: under.u, v: under.v, rot, z }];
  };
  if (!room) return spotsOf(rots[0])[0];
  // By the pictures (the tiles a picture claims do not always match the
  // way it is drawn: Big TV's do not): the turn whose picture runs the
  // same way as the stand's, then the place where its picture is in the
  // middle of the stand's.
  const k = density();
  setDensity(1);
  try {
    const shape = (items) => {
      const ids = drawRoom(scratch, { ...room, items }, {});
      const W = scratch.width;
      let n = 0;
      let sx = 0;
      let sy = 0;
      let sxy = 0;
      let x0 = Infinity;
      let x1 = -Infinity;
      for (let p = 0; p < ids.length; p += 1) {
        if (ids[p] !== items.length) continue;
        const x = p % W;
        const y = Math.floor(p / W);
        n += 1;
        sx += x;
        sy += y;
        sxy += x * y;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
      }
      // Down to the right (along u) or down to the left (along v).
      const slope = n ? sxy / n - (sx / n) * (sy / n) : 0;
      return { mid: (x0 + x1) / 2, runs: Math.sign(slope) };
    };
    const stand = shape([under]);
    let best = null;
    for (const rot of rots) {
      for (const spot of spotsOf(rot)) {
        const me = shape([under, spot]);
        const score = (me.runs === stand.runs ? 0 : 1000) + (rot === first ? 0 : 3) + Math.abs(me.mid - stand.mid);
        if (!best || score < best.score) best = { score, spot };
      }
    }
    return best.spot;
  } finally {
    setDensity(k);
  }
}

// A chair at a desk turns its back to the room: the view a half turn from
// the way it would face standing at that wall, where it has one.
function chairRot(type, side) {
  const views = viewsOf(itemDef(type));
  const f = faceRot(type, side);
  if (!views || views.length < 4) return f;
  return (f + 2) % views.length;
}

// A furnished room. random: other pieces, colours and walls each time;
// from: the room it replaces, whose records, books and notes it keeps;
// size: the room's size; keepLook: lay out from's own pieces again in from's
// floor, walls and size (after the member changes the room's size).
export async function starterRoom({ random = false, from = null, size = null, keepLook = false } = {}) {
  await ready();
  const look = keepLook && from ? { ...from, items: [], windows: from.windows || [] } : null;
  const base = look || (random
    ? {
        ...ROOM_DEFAULTS,
        shape: 'square',
        size: one(['m', 'l']),
        floorArt: one(FLOOR_ART).id,
        wallArt: one(WALL_ART).id,
        floorColor: one(ROOM_PALETTES.floor),
        wallColor: one(ROOM_PALETTES.wall),
      }
    : { ...ROOM_DEFAULTS, size: 'm' });
  const room = normalizeRoom({ ...base, ...(size ? { size } : {}), items: [] });
  const typeOf = rolesIn(keepLook ? from?.items : null);
  const held = heldBy(from?.items);
  const items = [];
  const placed = new Map();
  let n = 0;
  const onT = (u, v) => onTile(room, u, v);
  let nu = 0;
  let nv = 0;
  while (onT(nu, 0)) nu += 1;
  while (onT(0, nv)) nv += 1;
  // Random may swap the walls, so the sofa is on the left one.
  const swap = typeOf.swap ?? (random && Math.random() < 0.5);
  const sideOf = (w) => ((w === 'A') !== swap ? 'right' : 'left');
  const lenOf = (side) => (side === 'right' ? nu : nv);
  // (u, v) of a spot along a wall, `along` tiles from the back corner, `out`
  // tiles into the room.
  const at = (side, along, out) => (side === 'right' ? [along, out] : [out, along]);
  const centreAlong = (it, side) => {
    const { w, d } = footprint(it);
    return side === 'right' ? it.u + w / 2 : it.v + d / 2;
  };
  const small = Math.min(nu, nv) <= 12;
  const chosen = {};
  for (const r of ROLES) {
    const picks = small && r.small ? r.small : r.pick;
    chosen[r.role] = (typeOf[r.role] && picks.includes(typeOf[r.role]) ? typeOf[r.role] : null) || (random ? one(picks) : picks[0]);
  }
  // In a small room the desk goes before the armchair: the computer does
  // something, the armchair can stand where there is room.
  const order = small ? [...ROLES.filter((r) => r.role !== 'sofa'), ROLES.find((r) => r.role === 'sofa')] : ROLES;
  for (const r of order) {
    // A small room has no wall for the record player's own stand: the player
    // and the crate stand on the two free ends of the TV stand.
    if (small && (r.role.startsWith('plant') || r.role === 'record-stand')) continue;
    const type = chosen[r.role];
    const def = itemDef(type);
    if (!def || (!def.srcs?.length && !def.own)) continue;
    const id = `s${(n += 1)}`;
    const keep = r.keep && held[r.keep] ? { [r.keep]: held[r.keep] } : {};
    const add = (it) => {
      items.push(it);
      placed.set(r.role, it);
    };
    if (r.hang) {
      // On the wall over a piece, or at a share of the wall; clear of what
      // already hangs there and not behind a piece that would hide it (a
      // bookshelf in front of a window). A low sofa may stand in front of a
      // window's sill; a board, the yo-yo case and the door show whole. If
      // its wall has no such place, higher up, then on the other wall
      // (never the door: it stays at the end of its wall).
      const half = hangHalf(type);
      const need = itemDef(type).kind === 'Windows' ? 0.8 : 0.9;
      const sides = r.z > 0 ? [sideOf(r.hang), sideOf(r.hang === 'A' ? 'B' : 'A')] : [sideOf(r.hang)];
      const heights = r.z > 0 ? [r.z, r.z + 16, r.z + 32, r.z + 48] : [0];
      let done = null;
      for (const side of sides) {
        const len = lenOf(side);
        const over = typeof r.at === 'string' ? placed.get(r.at) : null;
        const want = side !== sides[0] ? len / 2 : over ? centreAlong(over, side) : typeof r.at === 'number' ? r.at * len : len / 4;
        const spots = [];
        for (let a = 1.5; a <= len - 1.5; a += 0.5) spots.push(a);
        spots.sort((a, b) => Math.abs(a - want) - Math.abs(b - want));
        const hung = items.filter((i) => i.side === side);
        for (const z of heights) {
          for (const x of spots) {
            if (!hung.every((t) => Math.abs(t.at - x) >= half + hangHalf(t.type) + 0.25)) continue;
            const it = { id, type, side, at: x, z, rot: 0, ...keep };
            if (seen(room, items, it) < need || seen.harm > 0.02) continue;
            done = it;
            break;
          }
          if (done) break;
        }
        if (done) break;
      }
      if (done) add(done);
      continue;
    }
    if (r.on) {
      // On top of its stand or desk, turned the same way.
      const under = placed.get(r.on);
      if (under) {
        add({ id, ...onTopOf(under, type, under.face, room) });
        continue;
      }
      // A small room with no stand for the record player: the player on a
      // free end of the TV stand (it is three tiles long) or the desk.
      if (r.role !== 'turntable') continue;
      let done = null;
      for (const host of [placed.get('tv-stand'), placed.get('desk')]) {
        if (!host) continue;
        const busy = new Set(items.filter((o) => o.z > 0 && !o.side).flatMap((o) => tilesOf(o).map((t) => `${t}`)));
        for (const [u, v] of [...tilesOf(host)].reverse()) {
          const it = { id, type, u, v, rot: faceRot(type, host.face), z: topOf(host) };
          if (!tilesOf(it).every((t) => !busy.has(`${t}`))) continue;
          if (seen(room, items, it) < 0.9) continue;
          done = { ...it, host };
          break;
        }
        if (done) break;
      }
      if (done) {
        placed.set('player-host', done.host);
        delete done.host;
        add(done);
      }
      continue;
    }
    if (r.wall) {
      // Back to its wall, as near its place along it as there is room; if
      // its wall is full, on the other one.
      const sides = [sideOf(r.wall), sideOf(r.wall === 'A' ? 'B' : 'A')];
      const up = ROLES.find((x) => x.on === r.role);
      // A tile of floor between it and its neighbours, so nothing stands
      // in front of anything. Where there is no such room (a small room), a
      // piece that does something stands right beside its neighbour, then
      // a little off the wall; a plant is left out. The crate stands right
      // beside the record player.
      const gaps = r.role.startsWith('plant') ? [[1, 0]] : r.role === 'crate' || small ? [[0, 0], [1, 0]] : [[1, 0], [0, 0]];
      let done = null;
      for (const side of sides) {
        const rot = faceRot(type, side);
        const len = lenOf(side);
        const want = (side === sides[0] ? (small && r.smallAt != null ? r.smallAt : r.at) : 0.5) * len;
        const { w, d } = footprint({ type, rot });
        const size = side === 'right' ? w : d;
        const tries = [];
        for (let a = 0; a + size <= len; a += 1) tries.push(a);
        tries.sort((x, y) => Math.abs(x + size / 2 - want) - Math.abs(y + size / 2 - want));
        for (const [gap, out] of gaps) {
          for (const x of tries) {
            const [u, v] = at(side, x, out);
            const it = { id, type, u, v, rot };
            if (!fits(it, items, onT) || !apart(it, items, gap)) continue;
            // With what will stand on it (the TV on its stand).
            const news = up ? [it, { id: 'top', ...onTopOf(it, chosen[up.role], side, room) }] : [it];
            // A plant hides nothing at all.
            if (seen(room, items, news) <= (r.role.startsWith('plant') ? 0.97 : 0.9)) continue;
            done = { ...it, z: 0, face: side, ...keep };
            break;
          }
          if (done) break;
        }
        if (done) break;
      }
      // The crate on the record player's stand, beside the player.
      if (!done && r.role === 'crate') {
        const stand = placed.get('record-stand') || placed.get('player-host');
        if (stand) {
          const busy = new Set(items.filter((o) => o.z > 0 && !o.side).flatMap((o) => tilesOf(o).map((t) => `${t}`)));
          for (const [u, v] of tilesOf(stand).reverse()) {
            if (busy.has(`${u},${v}`)) continue;
            done = { id, type, u, v, rot: faceRot(type, stand.face), z: topOf(stand), ...keep };
            break;
          }
        }
      }
      // The rail anywhere on the floor with room around it, near the door;
      // the armchair of a small room near the TV.
      if (!done && (r.role === 'rail' || r.role === 'sofa')) {
        const door = placed.get('door');
        const tv = placed.get('tv-stand');
        const near =
          r.role === 'sofa' && tv
            ? [tv.u + footprint(tv).w + 2, tv.v + footprint(tv).d + 2]
            : door
              ? door.side === 'right'
                ? [door.at, 2]
                : [2, door.at]
              : [nu / 2, nv / 2];
        const side = sides[0];
        const rot = faceRot(type, side);
        const spots = [];
        for (let u = 0; u < nu; u += 1) for (let v = 0; v < nv; v += 1) spots.push([u, v]);
        spots.sort((p, q) => Math.hypot(p[0] - near[0], p[1] - near[1]) - Math.hypot(q[0] - near[0], q[1] - near[1]));
        for (const [u, v] of spots) {
          const it = { id, type, u, v, rot };
          if (!fits(it, items, onT) || !apart(it, items, 1) || seen(room, items, it) <= 0.9) continue;
          done = { ...it, z: 0, face: side, ...keep };
          break;
        }
      }
      if (done) add(done);
      // A small room with no stand: the record player on the crate.
      if (done && r.role === 'crate' && !placed.get('turntable')) {
        const player = { id: `s${(n += 1)}`, type: chosen.turntable, u: done.u, v: done.v, rot: faceRot(chosen.turntable, done.face), z: topOf(done) };
        items.push(player);
        placed.set('turntable', player);
      }
      continue;
    }
    if (r.at === 'rug' || r.at === 'table') {
      // The rug where the sofa and the TV look, sized to the room; the low
      // table in the middle of it.
      const sofa = placed.get('sofa');
      const tv = placed.get('tv-stand');
      const rug = placed.get('rug');
      const mid = (it, side) => (it ? centreAlong(it, side) : null);
      const sofaSide = sofa?.face || sideOf('A');
      // Along wall A is u when A is the right wall.
      const a = mid(sofa, sofaSide) ?? nu / 2;
      const b = mid(tv, tv?.face || sideOf('B')) ?? nv / 2;
      let [cu, cv] = sofaSide === 'right' ? [a, b] : [b, a];
      const big = Math.min(nu, nv) >= 14;
      const size = r.at === 'rug' ? (big ? [6, 4] : [5, 3]) : null;
      if (r.at === 'table' && rug) {
        const f = footprint(rug);
        [cu, cv] = [rug.u + f.w / 2, rug.v + f.d / 2];
      }
      const rot = r.at === 'table' ? faceRot(type, sofaSide) : 0;
      const probe = { type, rot, ...(size ? { rw: size[0], rd: size[1] } : {}) };
      const { w, d } = footprint(probe);
      const tries = [];
      for (let u = 0; u + w <= nu; u += 1) for (let v = 0; v + d <= nv; v += 1) tries.push([u, v]);
      tries.sort((p, q) => Math.hypot(p[0] + w / 2 - cu, p[1] + d / 2 - cv) - Math.hypot(q[0] + w / 2 - cu, q[1] + d / 2 - cv));
      const spot = tries.find(([u, v]) => fits({ ...probe, id, u, v }, items, onT));
      if (spot) add({ ...probe, id, u: spot[0], v: spot[1], z: 0 });
      continue;
    }
    if (r.at === 'desk') {
      // The chair pulled up to the desk, facing it.
      const desk = placed.get('desk');
      if (!desk) continue;
      const side = desk.face;
      const rot = chairRot(type, side);
      const { w, d } = footprint(desk);
      const along = side === 'right' ? desk.u + Math.floor(w / 2) : desk.v + Math.floor(d / 2);
      const out = side === 'right' ? desk.v + d : desk.u + w;
      const pass = [desk, ...items.filter((o) => o.z > 0)];
      for (const da of [0, -1, 1, -2, 2]) {
        const [u, v] = at(side, along + da, out);
        const it = { id, type, u, v, rot, z: 0 };
        if (fits(it, items, onT) && seen(room, items, it, pass) > 0.85) {
          add(it);
          break;
        }
      }
    }
  }
  for (const it of items) delete it.face;
  // The owner on the rug.
  const rug = placed.get('rug');
  if (rug) {
    const f = footprint(rug);
    for (let u = rug.u; u < rug.u + f.w; u += 1) {
      for (let v = rug.v + f.d - 1; v >= rug.v; v -= 1) {
        const me = { id: 'avatar', type: 'avatar', u, v, z: 0, rot: 0 };
        if (fits(me, items, onT) && apart(me, items, 1) && seen(room, items, me) > 0.95) return { ...room, items: [...items, me] };
      }
    }
  }
  // Else the free tile nearest the middle where he hides nothing and shows.
  const tiles = [];
  for (let u = 0; u < nu; u += 1) for (let v = 0; v < nv; v += 1) tiles.push([u, v]);
  tiles.sort((p, q) => Math.hypot(p[0] - nu / 2, p[1] - nv / 2) - Math.hypot(q[0] - nu / 2, q[1] - nv / 2));
  for (const [u, v] of tiles) {
    const me = { id: 'avatar', type: 'avatar', u, v, z: 0, rot: 0 };
    if (fits(me, items, onT) && apart(me, items, 1) && seen(room, items, me) > 0.95) return { ...room, items: [...items, me] };
  }
  return withAvatar({ ...room, items });
}
