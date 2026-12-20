// Checks the starter room in the browser (founder's ask 2026-12-17: no
// piece standing on or in front of another). Open the dev site, then in the
// console: (await import('/scripts/check-starter-room.js')).run()
// For every room size it lays out random rooms and reports a piece that
// shows less than it should, a thing not on its stand, or a piece missing.

import { starterRoom } from '/src/roomStarter.js';
import { density, drawRoom, setDensity } from '/src/room.js';
import { itemDef, setArtItems, tilesOf } from '/src/roomItems.js';
import { loadManifest } from '/src/roomArt.js';

const NEED = ['sofa', 'tv-', 'record-stand', 'crate', 'shelving', 'desk', 'rail', 'avatar', 'computer', 'turntable', 'window', 'door', 'yoyo'];

export function check(room) {
  const canvas = document.createElement('canvas');
  const k0 = density();
  setDensity(1);
  const ids = drawRoom(canvas, room, {});
  const items = room.items;
  const same = (a, b) => a[0] === b[0] && a[1] === b[1];
  // Things standing on others go with them.
  const baseOf = items.map((it, i) => {
    if (!(it.z > 0) || it.side) return i;
    const j = items.findIndex(
      (o) => o !== it && !o.side && !(o.z > 0) && !itemDef(o.type).flat && tilesOf(it).every((t) => tilesOf(o).some((x) => same(t, x))),
    );
    return j;
  });
  const bad = [];
  items.forEach((it, i) => {
    if (baseOf[i] === -1) bad.push(`not on its stand: ${it.type}`);
  });
  for (let i = 0; i < items.length; i += 1) {
    const it = items[i];
    if (baseOf[i] !== i || itemDef(it.type).flat) continue;
    const group = items.map((_, k) => k).filter((k) => baseOf[k] === i);
    const alone = drawRoom(canvas, { ...room, items: group.map((k) => items[k]) }, {});
    let all = 0;
    let shown = 0;
    for (let p = 0; p < alone.length; p += 1) {
      const x = alone[p];
      if (!(x > 0 && x < 1000)) continue;
      all += 1;
      if (ids[p] === group[x - 1] + 1) shown += 1;
    }
    // A desk is behind its chair; a window may be behind a low sofa.
    const need = /desk/.test(it.type) ? 0.75 : /window/.test(it.type) ? 0.78 : 0.88;
    if (all && shown / all < need) bad.push(`${it.type} shows ${Math.round((100 * shown) / all)}%`);
  }
  // Things on a stand lie along it, not across it, and in its middle: by
  // their pictures (down to the right or down to the left, and where).
  const shape = (list) => {
    const ids2 = drawRoom(canvas, { ...room, items: list }, {});
    const W = canvas.width;
    let n = 0, sx = 0, sy = 0, sxy = 0, x0 = Infinity, x1 = -Infinity;
    for (let p = 0; p < ids2.length; p += 1) {
      if (ids2[p] !== list.length) continue;
      const x = p % W;
      const y = Math.floor(p / W);
      n += 1; sx += x; sy += y; sxy += x * y;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x);
    }
    return { runs: Math.sign(sxy / n - (sx / n) * (sy / n)), mid: (x0 + x1) / 2 };
  };
  items.forEach((it, i) => {
    const b = baseOf[i];
    if (b < 0 || b === i || !/televisions/.test(it.type)) return;
    const st = shape([items[b]]);
    const me = shape([items[b], it]);
    if (st.runs !== me.runs) bad.push(`across its stand: ${it.type}`);
    if (Math.abs(st.mid - me.mid) > 4) bad.push(`off the middle by ${Math.round(Math.abs(st.mid - me.mid))} px: ${it.type}`);
  });
  const have = items.map((i) => i.type).join(' ');
  // A small room may have the record player on the desk, without its stand.
  for (const n of NEED) if (!have.includes(n) && !(n === 'record-stand' && room.size === 's')) bad.push(`missing ${n}`);
  setDensity(k0);
  return bad;
}

export async function run(n = 6) {
  const list = await loadManifest();
  if (list) setArtItems(list);
  const out = {};
  for (const size of ['s', 'm', 'l', 'xl']) {
    out[size] = [];
    for (let k = 0; k < n; k += 1) {
      const room = await starterRoom({ random: k > 0, size });
      const bad = check(room);
      if (bad.length) out[size].push(bad.join(', '));
    }
  }
  return out;
}
