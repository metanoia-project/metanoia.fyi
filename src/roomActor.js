// The avatar in the room as someone who moves (docs/room-interaction.md,
// tasks A2 to A5): a click on him throws the yo-yo, a click on a chair or
// the sofa sends him there on foot and sits him down, a click on him while
// he sits stands him up. Pure state and arithmetic: the room view asks
// `apply` for the avatar piece of each frame and draws it.

import { isSmall, itemDef, tilesOf, viewOf } from './roomItems.js';
import { onTile } from './room.js';

const TILE_MS = 240; // one tile of walking
const STEP_MS = 120; // one frame of the walk (four of them)
// How he sits on each kind of seat, measured on the pack's pictures (one
// tile is 64 sprite pixels across; one pixel of the token is two): `lift`,
// how high the sitting surface is above the floor, sprite pixels; `back`,
// how far behind the seat's middle his hips are, tiles; `long`, the thighs
// from the hips to the seat's front edge, and `shin`, the shins from the
// knees down to the floor, token pixels.
const SEATS = {
  chair: { lift: 22, back: 0, long: 10, shin: 6 },
  'sofa-sofa-1': { lift: 14, back: 0.2, long: 9, shin: 5 },
  sofa: { lift: 12, back: 0.2, long: 9, shin: 5 },
};
// The near armrest of a seat, drawn again over him as he sits in it: a
// part of its picture, [x0, y0, x1, y1], by the picture's file.
const COVER = {
  'Sofa/Sofa_1.png': [64, 58, 127, 127],
};
const seatOf = (it) => SEATS[it?.type] || (/^sofa-/.test(it?.type || '') ? SEATS.sofa : SEATS.chair);
const THROW_MS = 55; // one frame of the throw

// The pieces he can sit on.
export const isSeat = (it) => {
  const def = itemDef(it.type);
  return def.kind === 'Chairs' || /^sofa-sofa-/.test(it.type);
};

// Tiles he cannot walk through: every piece that stands on the floor, except
// flat ones (rugs) and the small things that stand on others.
function blockedTiles(room) {
  const blocked = new Set();
  for (const it of room.items || []) {
    if (it.type === 'avatar') continue;
    const def = itemDef(it.type);
    if (def.wall || def.flat || isSmall(it)) continue;
    for (const [u, v] of tilesOf(it)) blocked.add(`${u},${v}`);
  }
  return blocked;
}

// Shortest way over free tiles (four neighbours) from (a, b): the distance
// to every tile reached, and the tile each was reached from.
function reach(room, blocked, a, b) {
  const free = (u, v) => onTile(room, u, v) && !blocked.has(`${u},${v}`);
  const from = new Map([[`${a},${b}`, null]]);
  const dist = new Map([[`${a},${b}`, 0]]);
  const queue = [[a, b]];
  for (let i = 0; i < queue.length; i += 1) {
    const [u, v] = queue[i];
    for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const key = `${u + du},${v + dv}`;
      if (dist.has(key) || !free(u + du, v + dv)) continue;
      dist.set(key, dist.get(`${u},${v}`) + 1);
      from.set(key, `${u},${v}`);
      queue.push([u + du, v + dv]);
    }
  }
  return { dist, from };
}

export function createActor() {
  const a = {
    x: null, // where he stands, in tiles (the middle of his feet)
    y: null,
    flip: false,
    mode: 'stand', // stand | walk | throw | sit
    names: null,
    path: [],
    seat: null, // the piece he walks to or sits on
    back: null, // the tile he stood on before sitting
    t0: 0,
    last: 0,
  };

  const busy = () => a.mode === 'walk' || a.mode === 'throw';

  function face(dx, dy) {
    // The picture looks down and to the right; moving left and up turns it.
    if (dx - dy > 0) a.flip = false;
    else if (dx - dy < 0) a.flip = true;
  }

  return {
    busy,
    sitting: () => a.mode === 'sit',
    setPoses(names) {
      a.names = names;
    },
    // Put him where the room has its avatar piece, once.
    place(room) {
      if (a.x !== null) return;
      const me = (room.items || []).find((i) => i.type === 'avatar');
      if (me) {
        a.x = me.u + 1;
        a.y = me.v + 1;
      }
    },
    reset() {
      a.x = null;
      a.mode = 'stand';
      a.path = [];
      a.seat = null;
    },
    // Throw the yo-yo once.
    play(now) {
      if (!a.names || a.mode !== 'stand') return false;
      a.mode = 'throw';
      a.t0 = now;
      return true;
    },
    // Walk to a seat and sit down. False when there is no way there.
    sit(room, seat, now) {
      if (!a.names || a.x === null || a.mode === 'walk' || a.mode === 'throw') return false;
      if (a.mode === 'sit' && a.seat?.id === seat.id) return this.stand(now);
      const blocked = blockedTiles(room);
      const onSeat = new Set(tilesOf(seat).map(([u, v]) => `${u},${v}`));
      // From where he is (from the seat he sits on: the tile he left).
      const from = a.mode === 'sit' && a.back ? a.back : [Math.floor(a.x), Math.floor(a.y)];
      const start = [...from];
      if (blocked.has(`${start[0]},${start[1]}`)) return false;
      const { dist, from: via } = reach(room, blocked, start[0], start[1]);
      let best = null;
      for (const [su, sv] of tilesOf(seat)) {
        for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const key = `${su + du},${sv + dv}`;
          if (onSeat.has(key) || !dist.has(key)) continue;
          if (!best || dist.get(key) < dist.get(best)) best = key;
        }
      }
      if (!best) return false;
      const tiles = [];
      for (let k = best; k; k = via.get(k)) tiles.unshift(k.split(',').map(Number));
      a.path = tiles.map(([u, v]) => ({ x: u + 0.5, y: v + 0.5 }));
      const fp = tilesOf(seat);
      const u0 = Math.min(...fp.map((t) => t[0]));
      const v0 = Math.min(...fp.map((t) => t[1]));
      const u1 = Math.max(...fp.map((t) => t[0])) + 1;
      const v1 = Math.max(...fp.map((t) => t[1])) + 1;
      a.path.push({ x: (u0 + u1) / 2, y: (v0 + v1) / 2, seat: true });
      a.back = tiles[tiles.length - 1];
      a.seat = seat;
      a.mode = 'walk';
      a.t0 = now;
      a.last = now;
      return true;
    },
    // Get up from the seat and stand on the tile he came from.
    stand(now) {
      if (a.mode !== 'sit' || !a.back) return false;
      a.path = [{ x: a.back[0] + 0.5, y: a.back[1] + 0.5 }];
      a.seat = null;
      a.mode = 'walk';
      a.t0 = now;
      a.last = now;
      return true;
    },
    // Move on to `now`.
    update(now) {
      if (a.mode === 'throw') {
        if (Math.floor((now - a.t0) / THROW_MS) >= (a.names?.throw.length || 0)) a.mode = 'stand';
        return;
      }
      if (a.mode !== 'walk') return;
      let left = (now - a.last) / TILE_MS;
      a.last = now;
      while (left > 0 && a.path.length) {
        const to = a.path[0];
        const dx = to.x - a.x;
        const dy = to.y - a.y;
        const len = Math.hypot(dx, dy);
        face(dx, dy);
        if (len <= left) {
          a.x = to.x;
          a.y = to.y;
          left -= len;
          a.path.shift();
          if (to.seat) {
            a.mode = 'sit';
            const v = a.seat ? viewOf(a.seat) : null;
            // A seat that faces down-right (its mirror view) takes the picture as it is.
            a.flip = !v?.flip;
          }
        } else {
          a.x += (dx / len) * left;
          a.y += (dy / len) * left;
          left = 0;
        }
      }
      if (!a.path.length && a.mode === 'walk') a.mode = 'stand';
    },
    // The sprite to draw now, or null for the one he stands in.
    sprite(now) {
      const n = a.names;
      if (!n) return null;
      if (a.mode === 'throw') return n.throw[Math.min(n.throw.length - 1, Math.floor((now - a.t0) / THROW_MS))];
      if (a.mode === 'walk') return n.walk[Math.floor((now - a.t0) / STEP_MS) % n.walk.length];
      if (a.mode === 'sit') {
        const m = seatOf(a.seat);
        return n.sit(m.long, m.shin);
      }
      return n.stand;
    },
    // The room with its avatar piece where he is now.
    apply(room) {
      if (a.x === null) return room;
      const m = a.mode === 'sit' ? seatOf(a.seat) : null;
      const back = m ? m.back : 0;
      const cover = m && a.seat ? COVER[viewOf(a.seat)?.src] : null;
      // Seated, his hips (the sit picture's anchor) are on the point (x, y),
      // lifted to the seat.
      return {
        ...room,
        // (the near armrest goes last, so the pieces keep their places)
        items: [
          ...room.items.map((i) => (i.type === 'avatar' ? { ...i, u: a.x - 1 - (a.flip ? 0 : back), v: a.y - 1 - (a.flip ? back : 0), rot: a.flip ? 1 : 0, dy: m ? -m.lift : 0, front: Boolean(m) } : i)),
          ...(cover ? [{ ...a.seat, front: true, clip: cover }] : []),
        ],
      };
    },
  };
}
