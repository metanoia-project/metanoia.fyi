const ADDR = /^0x[a-fA-F0-9]{40}$/;
const WALLS = new Set(['home', 'square']);

function headers(req, extra = {}) {
  return {
    'Access-Control-Allow-Origin': req.headers.get('Origin') || '*',
    'Access-Control-Allow-Headers': 'content-type',
    'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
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

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: headers(req) });

    const url = new URL(req.url);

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
      const { results } = await env.DB.prepare(
        `select id, author, nick, body, wall, created_at
         from home_posts
         where author = ? and wall = 'home'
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
