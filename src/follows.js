// Followers and following, stored in the warehouse (Cloudflare D1).
// Writes are not signed yet, like posts: see docs/open-questions.md Q13.

function base() {
  return (import.meta.env.VITE_WAREHOUSE_URL || '/warehouse').replace(/\/$/, '');
}

const id = (a) => String(a || '').toLowerCase();

export async function readFollows(address, viewer) {
  const q = new URLSearchParams({ address: id(address) });
  if (viewer) q.set('viewer', id(viewer));
  const res = await fetch(`${base()}/follows?${q}`);
  if (!res.ok) throw new Error((await res.text()) || `HTTP ${res.status}`);
  return res.json();
}

export async function setFollow(follower, followee, on) {
  const res = await fetch(`${base()}/follows`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ follower: id(follower), followee: id(followee), on: Boolean(on) }),
  });
  if (!res.ok) throw new Error((await res.text()) || `HTTP ${res.status}`);
  return res.json();
}

export async function listFollowers(address) {
  const q = new URLSearchParams({ address: id(address), list: 'followers' });
  const res = await fetch(`${base()}/follows?${q}`);
  if (!res.ok) throw new Error((await res.text()) || `HTTP ${res.status}`);
  return res.json();
}
