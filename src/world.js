const KEY = 'metanoia.world';

function uid(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}-${Date.now().toString(36)}`;
}

function empty() {
  return { inhabitants: [], things: [], posts: [], tasks: [], votes: [] };
}

function idOf(address) {
  return String(address || '').toLowerCase();
}

export function loadWorld() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (!raw || typeof raw !== 'object') return empty();
    return {
      inhabitants: raw.inhabitants || [],
      things: raw.things || [],
      posts: raw.posts || [],
      tasks: raw.tasks || [],
      votes: raw.votes || [],
    };
  } catch {
    return empty();
  }
}

function save(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
  return state;
}

export function inhabitant(address) {
  const id = idOf(address);
  return loadWorld().inhabitants.find((person) => person.id === id) || null;
}

export function nickOf(address) {
  return inhabitant(address)?.nick || 'unknown';
}

export function ensurePerson(address, extra = {}) {
  if (!address) return null;
  const id = idOf(address);
  const state = loadWorld();
  let person = state.inhabitants.find((row) => row.id === id);
  if (!person) {
    person = {
      id,
      nick: extra.username || extra.nick || 'inhabitant',
      avatar: extra.avatar || null,
      createdAt: Date.now(),
    };
    state.inhabitants.push(person);
  } else {
    if (extra.username || extra.nick) person.nick = extra.username || extra.nick;
    if (extra.avatar) person.avatar = extra.avatar;
  }
  save(state);
  return person;
}

function remember(thing, kind, text, actorId) {
  thing.history = thing.history || [];
  thing.history.push({ at: Date.now(), kind, actorId, text });
}

export function statusLabel(status) {
  return (
    {
      project: 'project',
      craft: 'in craft',
      held: 'held',
      listed: 'listed',
      archived: 'remembered',
    }[status] || status
  );
}

export function thingsOf(address) {
  const id = idOf(address);
  return loadWorld().things.filter((thing) => thing.holderId === id && thing.status !== 'archived');
}

export function listedThings() {
  return loadWorld().things.filter((thing) => thing.status === 'listed');
}

export function listThing(address, thingId, price) {
  const id = idOf(address);
  const state = loadWorld();
  const thing = state.things.find((row) => row.id === thingId);
  if (!thing || thing.holderId !== id || thing.status !== 'held') return null;
  thing.status = 'listed';
  thing.listedPrice = String(price || '').trim();
  remember(thing, 'list', `Listed${thing.listedPrice ? ` for ${thing.listedPrice}` : ''}.`, id);
  save(state);
  return thing;
}

export function takeThing(address, thingId) {
  const id = idOf(address);
  const state = loadWorld();
  const thing = state.things.find((row) => row.id === thingId);
  if (!thing || thing.status !== 'listed' || thing.holderId === id) return null;
  const from = thing.holderId;
  thing.holderId = id;
  thing.status = 'held';
  remember(thing, 'buy', `Passed from ${nickOf(from)} to ${nickOf(id)}.`, id);
  save(state);
  return thing;
}

export function addPost(address, body, { thingId, wall } = {}) {
  const id = idOf(address);
  const text = String(body || '').trim();
  if (!id || !text) return loadWorld().posts;
  const state = loadWorld();
  state.posts.unshift({
    id: uid('post'),
    body: text,
    thingId: thingId || null,
    wall: wall || 'square',
    authorId: id,
    at: Date.now(),
  });
  save(state);
  return state.posts;
}

export function postsOf(address, wall) {
  const id = idOf(address);
  return loadWorld().posts.filter((post) => post.authorId === id && (post.wall || 'square') === wall);
}

export function squarePosts() {
  return loadWorld().posts.filter((post) => (post.wall || 'square') !== 'home');
}

export function addTask(address, title) {
  const id = idOf(address);
  const name = String(title || '').trim();
  if (!id || !name) return loadWorld().tasks;
  const state = loadWorld();
  state.tasks.unshift({
    id: uid('task'),
    title: name,
    thingId: null,
    authorId: id,
    done: false,
    at: Date.now(),
  });
  save(state);
  return state.tasks;
}

export function listTasksWorld() {
  return loadWorld().tasks;
}

export function latestVote() {
  return loadWorld().votes[0] || null;
}

export function askOrYes(address, question) {
  const id = idOf(address);
  const state = loadWorld();
  const existing = state.votes[0];
  const q = String(question || '').trim();
  if (q) {
    state.votes.unshift({
      id: uid('vote'),
      question: q,
      yes: [],
      no: [],
      at: Date.now(),
    });
  } else if (existing) {
    existing.yes = existing.yes.filter((row) => row !== id);
    existing.no = existing.no.filter((row) => row !== id);
    existing.yes.push(id);
  }
  save(state);
  return state.votes[0] || null;
}

export function voteNo(address) {
  const id = idOf(address);
  const state = loadWorld();
  const existing = state.votes[0];
  if (!existing) return null;
  existing.yes = existing.yes.filter((row) => row !== id);
  existing.no = existing.no.filter((row) => row !== id);
  existing.no.push(id);
  save(state);
  return existing;
}
