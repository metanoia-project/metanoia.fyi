import { verifyMessage } from 'viem';

const ADDR = /^0x[a-fA-F0-9]{40}$/;
const WALLS = new Set(['home', 'square']);
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

// Shows only the first letter and the domain's first letter: t•••@g•••.com
function maskEmail(email) {
  const [user, domain] = email.split('@');
  const dot = domain.lastIndexOf('.');
  return `${user[0]}•••@${domain[0]}•••${domain.slice(dot)}`;
}

// The signed text the client builds; the address and time inside it must
// match the request, and the time must be fresh (10 minutes).
async function signedBy(address, message, signature) {
  const m = /^Metanoia contact email\nAddress: (0x[a-fA-F0-9]{40})\nEmail: (.*)\nTime: (\d+)$/.exec(
    String(message || ''),
  );
  if (!m || m[1].toLowerCase() !== address) return null;
  if (Math.abs(Date.now() - Number(m[3])) > 10 * 60 * 1000) return null;
  const ok = await verifyMessage({ address, message, signature }).catch(() => false);
  return ok ? m[2] : null;
}

function headers(req, extra = {}) {
  return {
    'Access-Control-Allow-Origin': req.headers.get('Origin') || '*',
    'Access-Control-Allow-Headers': 'content-type',
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
    'Access-Control-Max-Age': '86400',
    ...extra,
  };
}

function json(req, data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: headers(req, { 'Content-Type': 'application/json' }),
  });
}

function text(req, message, status) {
  return new Response(message, { status, headers: headers(req) });
}

function wallOf(value) {
  const wall = String(value || 'home').toLowerCase();
  return WALLS.has(wall) ? wall : null;
}

function nickOf(value) {
  const nick = String(value || '').trim();
  if (!nick) return '';
  if (nick.length > 24) return nick.slice(0, 24);
  return nick;
}

// Rooms (docs/profile.md). For now only the empty room is kept: shape,
// size, floor, walls and windows; things in the room come later.
const ROOM_V = 1;
const ROOM_MAX = 128 * 1024; // books and records with notes
const ROOM_KEYS = new Set(['v', 'shape', 'size', 'floor', 'floorColor', 'wall', 'wallColor', 'floorArt', 'wallArt', 'floorTint', 'wallTint', 'windows', 'openings', 'things']);
const ROOM_ID = /^[\w./-]{1,64}$/;
const HEX = /^#[0-9a-fA-F]{6}$/;
const WIN_KEYS = new Set(['id', 'type', 'side', 'at']);
const OPENING_KEYS = new Set(['id', 'type', 'side', 'at', 'z', 'rot', 'st']);
const THING_KEYS = new Set(['id', 'type', 'u', 'v', 'side', 'at', 'z', 'rot', 'st', 'tint', 'pat', 'rw', 'rd', 'books', 'records', 'notes']);
const ENTRY_KEYS = new Set(['title', 'by', 'note', 'link', 'color', 'album', 'work', 'cover']);
const ENTRY_MAX = { title: 120, by: 120, note: 600, link: 300 };

// A book on a shelf or a record in a crate: short texts, an http(s) link
// or none, a colour.
function cleanEntries(list, max) {
  if (list === undefined) return true;
  if (!Array.isArray(list) || list.length > max) return false;
  for (const e of list) {
    if (!e || typeof e !== 'object') return false;
    for (const k of Object.keys(e)) if (!ENTRY_KEYS.has(k)) return false;
    for (const [k, n] of Object.entries(ENTRY_MAX)) if (typeof e[k] !== 'string' || e[k].length > n) return false;
    if (e.link && !/^https?:\/\/[^\s]+$/.test(e.link)) return false;
    if (!HEX.test(e.color)) return false;
    // A record picked from the album catalogue: its id there and its cover.
    if (e.album !== undefined && !(typeof e.album === 'string' && /^dz:\d{1,15}$/.test(e.album))) return false;
    if (e.work !== undefined && !(typeof e.work === 'string' && /^ol:OL\d{1,12}W$/.test(e.work))) return false;
    if (e.cover !== undefined && !(typeof e.cover === 'string' && (COVER.test(e.cover) || BOOK_COVER.test(e.cover)))) return false;
  }
  return true;
}
const BOOK_COVER = /^https:\/\/covers\.openlibrary\.org\/b\/id\/\d{1,12}-[SML]\.jpg$/;
const COVER = /^https:\/\/cdn-images\.dzcdn\.net\/images\/cover\/[0-9a-f]{32}\/\d{2,4}x\d{2,4}-[0-9a-z-]+\.jpg$/;

// Album search for the record crate (docs/room-functions.md). Deezer's open
// search needs no key but sends no CORS headers, so the room asks here.
// Answers are cached for a day at the edge.
async function albumSearch(req, url, ctx) {
  const q = String(url.searchParams.get('q') || '').trim().slice(0, 100);
  if (q.length < 2) return json(req, { albums: [] });
  const key = new Request(`https://cache.metanoia/albums?q=${encodeURIComponent(q.toLowerCase())}`);
  const cache = caches.default;
  let hit = await cache.match(key);
  if (!hit) {
    const res = await fetch(`https://api.deezer.com/search/album?limit=12&q=${encodeURIComponent(q)}`);
    if (!res.ok) return text(req, 'Search failed', 502);
    const data = await res.json().catch(() => ({}));
    const albums = (data.data || [])
      .map((a) => ({ album: `dz:${a.id}`, title: String(a.title || ''), by: String(a.artist?.name || ''), cover: String(a.cover_medium || '') }))
      .filter((a) => a.title && COVER.test(a.cover));
    hit = new Response(JSON.stringify({ albums }), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=86400' } });
    ctx?.waitUntil?.(cache.put(key, hit.clone()));
  }
  return json(req, await hit.json());
}

// A room as the client sent it, or null when anything is off. The client
// normalises ids against its own lists when it draws the room.
function cleanRoom(text) {
  if (typeof text !== 'string' || text.length > ROOM_MAX) return null;
  let r;
  try {
    r = JSON.parse(text);
  } catch {
    return null;
  }
  if (!r || typeof r !== 'object' || Array.isArray(r) || r.v !== ROOM_V) return null;
  for (const k of Object.keys(r)) if (!ROOM_KEYS.has(k)) return null;
  for (const k of ['shape', 'size', 'floor', 'wall']) if (typeof r[k] !== 'string' || !ROOM_ID.test(r[k])) return null;
  for (const k of ['floorColor', 'wallColor']) if (typeof r[k] !== 'string' || !HEX.test(r[k])) return null;
  for (const k of ['floorTint', 'wallTint']) if (r[k] != null && (typeof r[k] !== 'string' || !HEX.test(r[k]))) return null;
  for (const k of ['floorArt', 'wallArt']) if (r[k] !== null && (typeof r[k] !== 'string' || !ROOM_ID.test(r[k]))) return null;
  if (!Array.isArray(r.windows) || r.windows.length > 40) return null;
  for (const w of r.windows) {
    if (!w || typeof w !== 'object') return null;
    for (const k of Object.keys(w)) if (!WIN_KEYS.has(k)) return null;
    if (!['left', 'right'].includes(w.side) || !Number.isInteger(w.at * 2) || w.at < 0 || w.at > 64) return null;
    if (typeof w.type !== 'string' || !ROOM_ID.test(w.type)) return null;
    if (!(typeof w.id === 'string' || Number.isInteger(w.id)) || String(w.id).length > 32) return null;
  }
  if (r.openings !== undefined) {
    if (!Array.isArray(r.openings) || r.openings.length > 40) return null;
    for (const o of r.openings) {
      if (!o || typeof o !== 'object') return null;
      for (const k of Object.keys(o)) if (!OPENING_KEYS.has(k)) return null;
      if (!['left', 'right'].includes(o.side) || typeof o.type !== 'string' || !ROOM_ID.test(o.type)) return null;
      for (const k of ['at', 'z']) if (typeof o[k] !== 'number' || !Number.isFinite(o[k]) || o[k] < 0 || o[k] > 256) return null;
      if (!Number.isInteger(o.rot) || o.rot < 0 || o.rot > 7) return null;
      if (o.st !== undefined && (!Number.isInteger(o.st) || o.st < 0 || o.st > 63)) return null;
      if (!(typeof o.id === 'string' || Number.isInteger(o.id)) || String(o.id).length > 32) return null;
    }
  }
  if (r.things !== undefined) {
    if (!Array.isArray(r.things) || r.things.length > 200) return null;
    for (const o of r.things) {
      if (!o || typeof o !== 'object') return null;
      for (const k of Object.keys(o)) if (!THING_KEYS.has(k)) return null;
      if (typeof o.type !== 'string' || !ROOM_ID.test(o.type)) return null;
      if (!(typeof o.id === 'string' || Number.isInteger(o.id)) || String(o.id).length > 32) return null;
      const place = o.side !== undefined ? ['at', 'z'] : ['u', 'v', 'z'];
      if (o.side !== undefined && !['left', 'right'].includes(o.side)) return null;
      for (const k of place) if (typeof o[k] !== 'number' || !Number.isFinite(o[k]) || o[k] < 0 || o[k] > 256) return null;
      if (!Number.isInteger(o.rot) || o.rot < 0 || o.rot > 7) return null;
      if (o.st !== undefined && (!Number.isInteger(o.st) || o.st < 0 || o.st > 63)) return null;
      if (o.tint !== undefined && (typeof o.tint !== 'string' || !HEX.test(o.tint))) return null;
      if (o.pat !== undefined && (typeof o.pat !== 'string' || !/^[a-z]{1,16}$/.test(o.pat))) return null;
      for (const k of ['rw', 'rd']) if (o[k] !== undefined && (!Number.isInteger(o[k]) || o[k] < 1 || o[k] > 16)) return null;
      if (!cleanEntries(o.books, 60) || !cleanEntries(o.records, 60) || !cleanEntries(o.notes, 60)) return null;
    }
  }
  return r;
}

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// The owner signs the room's hash, so nobody can save a room for someone else.
async function roomSignedBy(address, layout, message, signature) {
  const m = /^Metanoia room\nAddress: (0x[a-fA-F0-9]{40})\nRoom: ([0-9a-f]{64})\nTime: (\d+)$/.exec(String(message || ''));
  if (!m || m[1].toLowerCase() !== address) return false;
  if (Math.abs(Date.now() - Number(m[3])) > 10 * 60 * 1000) return false;
  if (m[2] !== (await sha256(layout))) return false;
  return verifyMessage({ address, message, signature }).catch(() => false);
}

export default {
  async fetch(req, env, ctx) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: headers(req) });

    const url = new URL(req.url);

    if (url.pathname === '/albums' && req.method === 'GET') return albumSearch(req, url, ctx);

    // Guestbook on the computer in a member's room (docs/room-functions.md).
    // GET ?address= lists entries (the owner adds &owner=1 to see hidden
    // ones too); POST {room, author, body} writes one; PATCH {room, id,
    // hidden} hides or shows one. Not signed yet, like posts (Q13).
    if (url.pathname === '/guestbook') {
      if (req.method === 'GET') {
        const room = String(url.searchParams.get('address') || '').toLowerCase();
        if (!ADDR.test(room)) return text(req, 'Address required', 400);
        const all = url.searchParams.get('owner') === '1';
        const { results } = await env.DB.prepare(
          `select id, author, body, hidden, created_at from guestbook where room = ? ${all ? '' : 'and hidden = 0'} order by created_at desc limit 100`,
        )
          .bind(room)
          .all();
        return json(req, results || []);
      }
      if (req.method === 'POST' || req.method === 'PATCH') {
        const b = await req.json().catch(() => null);
        const room = String(b?.room || '').toLowerCase();
        if (!ADDR.test(room)) return text(req, 'Room required', 400);
        if (req.method === 'PATCH') {
          if (typeof b.id !== 'string' || b.id.length > 64) return text(req, 'Id required', 400);
          await env.DB.prepare(`update guestbook set hidden = ? where id = ? and room = ?`)
            .bind(b.hidden ? 1 : 0, b.id, room)
            .run();
          return json(req, { ok: true });
        }
        const author = String(b?.author || '').toLowerCase();
        const body = String(b?.body || '').trim();
        if (!ADDR.test(author)) return text(req, 'Author required', 400);
        if (!body || body.length > 500) return text(req, 'Write 1 to 500 characters', 400);
        const entry = { id: crypto.randomUUID(), author, body, hidden: 0, created_at: new Date().toISOString() };
        await env.DB.prepare(`insert into guestbook (id, room, author, body, hidden, created_at) values (?, ?, ?, ?, 0, ?)`)
          .bind(entry.id, room, author, body, entry.created_at)
          .run();
        return json(req, entry, 201);
      }
      return text(req, 'Method not allowed', 405);
    }

    // A member's room: anyone reads it; only the owner saves it, signed.
    if (url.pathname === '/room') {
      if (req.method === 'GET') {
        const address = String(url.searchParams.get('address') || '').toLowerCase();
        if (!ADDR.test(address)) return text(req, 'Address required', 400);
        const row = await env.DB.prepare(`select layout, updated_at from rooms where address = ?`)
          .bind(address)
          .first();
        if (!row) return json(req, { room: null });
        return json(req, { room: JSON.parse(row.layout), updated_at: row.updated_at });
      }
      if (req.method === 'POST') {
        let body;
        try {
          body = await req.json();
        } catch {
          return text(req, 'Invalid JSON', 400);
        }
        const address = String(body.address || '').toLowerCase();
        if (!ADDR.test(address)) return text(req, 'Address required', 400);
        const room = cleanRoom(body.layout);
        if (!room) return text(req, 'Invalid room', 400);
        if (!(await roomSignedBy(address, body.layout, body.message, body.signature))) {
          return text(req, 'Signature required', 401);
        }
        const at = new Date().toISOString();
        await env.DB.prepare(
          `insert into rooms (address, layout, v, updated_at) values (?, ?, ?, ?)
           on conflict(address) do update set layout = excluded.layout, v = excluded.v, updated_at = excluded.updated_at`,
        )
          .bind(address, body.layout, ROOM_V, at)
          .run();
        return json(req, { room, updated_at: at });
      }
      return text(req, 'Method not allowed', 405);
    }

    if (url.pathname === '/vote' && req.method === 'POST') {
      let body;
      try {
        body = await req.json();
      } catch {
        return text(req, 'Invalid JSON', 400);
      }
      const id = String(body.id || '');
      const author = String(body.author || '').toLowerCase();
      const side = String(body.side || '').toLowerCase();
      if (!id || !ADDR.test(author) || (side !== 'yes' && side !== 'no')) {
        return text(req, 'Vote required', 400);
      }
      const post = await env.DB.prepare(
        `select id, wall from home_posts where id = ?`,
      )
        .bind(id)
        .first();
      if (!post || post.wall !== 'square') return text(req, 'Not found', 404);
      await env.DB.prepare(
        `insert into square_ballots (post_id, voter, side) values (?, ?, ?)
         on conflict(post_id, voter) do update set side = excluded.side`,
      )
        .bind(id, author, side)
        .run();
      const counts = await env.DB.prepare(
        `select
           coalesce(sum(case when side = 'yes' then 1 else 0 end), 0) as yes,
           coalesce(sum(case when side = 'no' then 1 else 0 end), 0) as no
         from square_ballots
         where post_id = ?`,
      )
        .bind(id)
        .first();
      const yes = Number(counts?.yes || 0);
      const no = Number(counts?.no || 0);
      await env.DB.prepare(`update home_posts set yes = ?, no = ? where id = ?`)
        .bind(yes, no, id)
        .run();
      return json(req, { id, yes, no, side });
    }

    // Contact email. The address is never returned in full: GET gives a
    // masked form. Writes need a wallet signature (EIP-191) by the owner.
    if (url.pathname === '/contact') {
      if (req.method === 'GET') {
        const address = String(url.searchParams.get('address') || '').toLowerCase();
        if (!ADDR.test(address)) return text(req, 'Address required', 400);
        const row = await env.DB.prepare(`select email, verified from contacts where address = ?`)
          .bind(address)
          .first();
        if (!row) return json(req, { set: false });
        return json(req, { set: true, masked: maskEmail(row.email), verified: Boolean(row.verified) });
      }
      if (req.method === 'POST') {
        let body;
        try {
          body = await req.json();
        } catch {
          return text(req, 'Invalid JSON', 400);
        }
        const address = String(body.address || '').toLowerCase();
        if (!ADDR.test(address)) return text(req, 'Address required', 400);
        const email = await signedBy(address, body.message, body.signature);
        if (email === null) return text(req, 'Signature required', 401);
        if (email === '') {
          await env.DB.prepare(`delete from contacts where address = ?`).bind(address).run();
          return json(req, { set: false });
        }
        const clean = email.trim().toLowerCase();
        if (!EMAIL.test(clean)) return text(req, 'Invalid email', 400);
        await env.DB.prepare(
          `insert into contacts (address, email, verified, updated_at) values (?, ?, 0, ?)
           on conflict(address) do update set email = excluded.email, verified = 0, updated_at = excluded.updated_at`,
        )
          .bind(address, clean, new Date().toISOString())
          .run();
        return json(req, { set: true, masked: maskEmail(clean), verified: false });
      }
      return text(req, 'Method not allowed', 405);
    }

    // Follows: GET ?address=&viewer= gives counts and whether viewer follows;
    // POST {follower, followee, on} follows or unfollows.
    if (url.pathname === '/follows') {
      if (req.method === 'GET') {
        const address = String(url.searchParams.get('address') || '').toLowerCase();
        const viewer = String(url.searchParams.get('viewer') || '').toLowerCase();
        if (!ADDR.test(address)) return text(req, 'Address required', 400);
        // ?list=following gives whom the member follows.
        if (url.searchParams.get('list') === 'following') {
          const { results } = await env.DB.prepare(
            `select followee, created_at from follows where follower = ? order by created_at desc limit 100`,
          )
            .bind(address)
            .all();
          return json(req, results || []);
        }
        // ?list=followers gives the latest followers with the time they followed.
        if (url.searchParams.get('list') === 'followers') {
          const { results } = await env.DB.prepare(
            `select follower, created_at from follows where followee = ? order by created_at desc limit 100`,
          )
            .bind(address)
            .all();
          return json(req, results || []);
        }
        const counts = await env.DB.prepare(
          `select
             (select count(*) from follows where followee = ?1) as followers,
             (select count(*) from follows where follower = ?1) as following`,
        )
          .bind(address)
          .first();
        let followed = false;
        if (ADDR.test(viewer)) {
          const row = await env.DB.prepare(
            `select 1 as yes from follows where follower = ? and followee = ?`,
          )
            .bind(viewer, address)
            .first();
          followed = Boolean(row);
        }
        return json(req, {
          followers: Number(counts?.followers || 0),
          following: Number(counts?.following || 0),
          followed,
        });
      }
      if (req.method === 'POST') {
        let body;
        try {
          body = await req.json();
        } catch {
          return text(req, 'Invalid JSON', 400);
        }
        const follower = String(body.follower || '').toLowerCase();
        const followee = String(body.followee || '').toLowerCase();
        if (!ADDR.test(follower) || !ADDR.test(followee) || follower === followee) {
          return text(req, 'Follower and followee required', 400);
        }
        if (body.on) {
          await env.DB.prepare(
            `insert into follows (follower, followee, created_at) values (?, ?, ?)
             on conflict(follower, followee) do nothing`,
          )
            .bind(follower, followee, new Date().toISOString())
            .run();
        } else {
          await env.DB.prepare(`delete from follows where follower = ? and followee = ?`)
            .bind(follower, followee)
            .run();
        }
        return json(req, { ok: true });
      }
      return text(req, 'Method not allowed', 405);
    }

    if (url.pathname !== '/posts') return text(req, 'Not found', 404);

    if (req.method === 'GET') {
      const wall = wallOf(url.searchParams.get('wall') || 'home');
      if (!wall) return text(req, 'Wall required', 400);
      if (wall === 'square') {
        const { results } = await env.DB.prepare(
          `select id, author, nick, body, wall, yes, no, created_at
           from home_posts
           where wall = 'square'
           order by created_at desc
           limit 1000`,
        ).all();
        return json(req, results || []);
      }
      const author = String(url.searchParams.get('author') || '').toLowerCase();
      if (!ADDR.test(author)) return text(req, 'Author required', 400);
      // Archived posts are left out unless asked for (the owner's archive view).
      const withArchived = url.searchParams.get('archived') === '1';
      const { results } = await env.DB.prepare(
        `select id, author, nick, body, wall, created_at, archived
         from home_posts
         where author = ? and wall = 'home' ${withArchived ? '' : 'and archived = 0'}
         order by created_at desc
         limit 1000`,
      )
        .bind(author)
        .all();
      return json(req, results || []);
    }

    if (req.method === 'POST') {
      let body;
      try {
        body = await req.json();
      } catch {
        return text(req, 'Invalid JSON', 400);
      }
      const author = String(body.author || '').toLowerCase();
      const note = String(body.body || '').trim();
      const wall = wallOf(body.wall || 'home');
      const nick = nickOf(body.nick);
      if (!ADDR.test(author)) return text(req, 'Author required', 400);
      if (!wall) return text(req, 'Wall required', 400);
      if (note.length < 1 || note.length > 500) return text(req, 'Body must be 1–500 characters', 400);
      const row = {
        id: crypto.randomUUID(),
        author,
        nick,
        body: note,
        wall,
        created_at: new Date().toISOString(),
      };
      await env.DB.prepare(
        `insert into home_posts (id, author, nick, body, wall, created_at) values (?, ?, ?, ?, ?, ?)`,
      )
        .bind(row.id, row.author, row.nick, row.body, row.wall, row.created_at)
        .run();
      return json(req, row, 201);
    }

    // Archive or unarchive a home post: {id, author, archived}.
    if (req.method === 'PATCH') {
      let body;
      try {
        body = await req.json();
      } catch {
        return text(req, 'Invalid JSON', 400);
      }
      const id = String(body.id || '');
      const author = String(body.author || '').toLowerCase();
      if (!ADDR.test(author) || !id) return text(req, 'Author and id required', 400);
      const result = await env.DB.prepare(
        `update home_posts set archived = ? where id = ? and author = ? and wall = 'home'`,
      )
        .bind(body.archived ? 1 : 0, id, author)
        .run();
      if (!result.meta?.changes) return text(req, 'Not found', 404);
      return json(req, { id, archived: Boolean(body.archived) });
    }

    if (req.method === 'DELETE') {
      const id = String(url.searchParams.get('id') || '');
      const author = String(url.searchParams.get('author') || '').toLowerCase();
      if (!ADDR.test(author) || !id) return text(req, 'Author and id required', 400);
      const result = await env.DB.prepare(
        `delete from home_posts where id = ? and author = ?`,
      )
        .bind(id, author)
        .run();
      if (!result.meta?.changes) return text(req, 'Not found', 404);
      return json(req, { ok: true });
    }

    return text(req, 'Method not allowed', 405);
  },
};
