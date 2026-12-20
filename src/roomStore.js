// A member's room in the warehouse (docs/profile.md). Anyone reads it; the
// owner saves it with a wallet signature over the room's hash: shape, size,
// floor, walls, windows and doors, and the things in it, with what a shelf
// holds (books) and a crate (records).

import { itemDef } from './roomItems.js';

export const ROOM_V = 1;

// Windows and doors belong to the room itself and are saved with it.
export const OPENINGS = ['Windows', 'Doors'];
export const isOpening = (item) => OPENINGS.includes(itemDef(item.type).kind);

function base() {
  return (import.meta.env.VITE_WAREHOUSE_URL || '/warehouse').replace(/\/$/, '');
}

// The part of the builder's room that is saved, as one JSON text.
export function roomLayout(room) {
  return JSON.stringify({
    v: ROOM_V,
    shape: room.shape,
    size: room.size,
    floor: room.floor,
    floorColor: room.floorColor,
    wall: room.wall,
    wallColor: room.wallColor,
    floorArt: room.floorArt ?? null,
    wallArt: room.wallArt ?? null,
    floorTint: room.floorTint ?? null,
    wallTint: room.wallTint ?? null,
    windows: (room.windows || []).map(({ id, type, side, at }) => ({ id, type, side, at })),
    openings: (room.items || []).filter(isOpening).map(({ id, type, side, at, z, rot, st }) => ({ id, type, side, at, z: z || 0, rot: rot || 0, st: st || 0 })),
    things: (room.items || []).filter((i) => !isOpening(i)).map(thingOf),
  });
}

// A thing as saved: where it stands (a tile, or a place on a wall), its
// turn and state, and what it holds.
function thingOf(i) {
  const t = { id: i.id, type: i.type, z: i.z || 0, rot: i.rot || 0, st: i.st || 0 };
  if (i.side) Object.assign(t, { side: i.side, at: i.at });
  else Object.assign(t, { u: i.u, v: i.v });
  if (/^#[0-9A-Fa-f]{6}$/.test(i.tint || '')) t.tint = i.tint;
  if (i.pat) t.pat = i.pat;
  if (i.rw) Object.assign(t, { rw: i.rw, rd: i.rd });
  if (i.books?.length) t.books = i.books.map(entryOf);
  if (i.records?.length) t.records = i.records.map(entryOf);
  if (i.notes?.length) t.notes = i.notes.map(entryOf);
  return t;
}
const entryOf = ({ title, by, note, link, color, album, work, cover }) => ({
  title: title || '',
  by: by || '',
  note: note || '',
  link: link || '',
  color: color || '#888888',
  ...(album && cover ? { album, cover } : {}),
  ...(work && cover ? { work, cover } : {}),
});

// Everything placed in a saved room: its doors, windows and things.
// Older names of pieces, read as the piece they became.
const RENAMED = { 'yoyo-table': 'yoyo-case' };
export const itemsOf = (layout) =>
  [...(layout?.openings || []), ...(layout?.things || [])].map((i) => (RENAMED[i.type] ? { ...i, type: RENAMED[i.type] } : i));

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function roomMessage(address, layout) {
  return `Metanoia room\nAddress: ${String(address).toLowerCase()}\nRoom: ${await sha256(layout)}\nTime: ${Date.now()}`;
}

// { room, updated_at } or { room: null } when the member has not saved one.
export async function readRoom(address) {
  const res = await fetch(`${base()}/room?address=${encodeURIComponent(String(address).toLowerCase())}`);
  if (!res.ok) throw new Error((await res.text()) || `HTTP ${res.status}`);
  return res.json();
}

export async function saveRoom(address, layout, message, signature) {
  const res = await fetch(`${base()}/room`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ address: String(address).toLowerCase(), layout, message, signature }),
  });
  if (!res.ok) throw new Error((await res.text()) || `HTTP ${res.status}`);
  return res.json();
}
