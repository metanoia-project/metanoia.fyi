// The guestbook on the computer in a member's room, stored in the
// warehouse. Writes are not signed yet, like posts: docs/open-questions.md Q13.

function base() {
  return (import.meta.env.VITE_WAREHOUSE_URL || '/warehouse').replace(/\/$/, '');
}
const id = (a) => String(a || '').toLowerCase();

async function call(path, init) {
  const res = await fetch(`${base()}${path}`, init);
  if (!res.ok) throw new Error((await res.text()) || `HTTP ${res.status}`);
  return res.json();
}

// [{ id, author, body, hidden, created_at }], newest first. The owner sees
// hidden entries too.
export const readGuestbook = (room, { owner = false } = {}) =>
  call(`/guestbook?${new URLSearchParams({ address: id(room), ...(owner ? { owner: '1' } : {}) })}`);

export const writeGuestbook = (room, author, body) =>
  call('/guestbook', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ room: id(room), author: id(author), body }) });

export const hideGuestbook = (room, entryId, hidden) =>
  call('/guestbook', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ room: id(room), id: entryId, hidden }) });

// Whom the member follows: [{ followee, created_at }].
export const listFollowing = (address) => call(`/follows?${new URLSearchParams({ address: id(address), list: 'following' })}`);
