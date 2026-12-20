// Projects: Prototype -> Production run, each split into tasks.
// Spec: docs/projects.md. Data lives in browser localStorage until contracts exist.
import { isFounder } from './dao.js';
import { hasVerifiedRole } from './roles.js';

const KEY = 'metanoia.projects';
const DAY = 24 * 60 * 60 * 1000;

export const TREASURY_FEE = 0.01;
export const PROTOTYPE_ROYALTY = 0.1;
export const REMIX_ROYALTY = 0.05;
export const CROWD_AUTHOR_SHARE = 0.2;
export const TASK_STAKE = 0.1;
export const PRODUCTION_UPFRONT = 0.3;
export const CONFIRM_MS = 14 * DAY;
export const NEWBIE_TASKS = 3;
export const NEWBIE_CAP = 400; // = the lowest Design, CAD and Sample pay
export const REGIONS = ['EU', 'US', 'World'];
export const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

const range = (from, to, step = 1) => {
  const out = [];
  for (let v = from; v <= to; v += step) out.push(String(v));
  return out;
};

// Each spec: [key, label, options]. Options: list for a drop-down, 'colour' for a picker.
// Empty choice means "the designer decides". No colours or finishes at the prototype stage (Timothy, 2026-12-17).
export const OBJECTS = {
  yoyo: {
    label: 'Yo-yo',
    specs: [
      ['material', 'Material', ['6061 aluminium', '7075 aluminium', 'Bi-metal (aluminium + steel rims)', 'Titanium', 'Stainless steel', 'Magnesium', 'Plastic (polycarbonate)', 'Delrin (POM)', 'Wood']],
      ['shape', 'Shape', ['Organic (O)', 'V-shape', 'H-shape', 'W-shape', 'Butterfly', 'Flat / modified']],
      ['diameter', 'Diameter, mm', range(48, 62)],
      ['width', 'Width, mm', range(36, 50)],
      ['weight', 'Weight, g', range(56, 74)],
      ['response', 'Response', ['Unresponsive', 'Semi-responsive', 'Responsive']],
      ['bearing', 'Bearing', ['Size C, flat', 'Size C, concave', 'Size C, centred', 'Size A', 'Size D']],
    ],
  },
  tshirt: {
    label: 'T-shirt',
    specs: [
      ['fit', 'Fit', ['Regular', 'Oversize', 'Boxy', 'Slim']],
      ['neck', 'Neckline', ['Crew', 'V-neck', 'Mock neck', 'Scoop']],
      ['sleeve', 'Sleeves', ['Short', 'Long', 'Drop shoulder', 'Sleeveless']],
      ['length', 'Length', ['Regular', 'Cropped', 'Longline']],
      ['fabric', 'Fabric', ['100% cotton', 'Organic cotton', 'Cotton / polyester', 'Heavyweight cotton']],
      ['density', 'Density, g/m²', ['160', '180', '200', '220', '240', '280']],
      ['print', 'Print method', ['Screen print', 'Embroidery', 'DTG', 'Puff print', 'No print']],
      ['placement', 'Print placement', ['Front centre', 'Left chest', 'Back', 'Front and back', 'Sleeve', 'All-over']],
      ['label', 'Label', ['Printed neck label', 'Woven neck label', 'Hem tag', 'No label']],
    ],
  },
};

// Task kinds. `cad` is "CAD" for a yo-yo and "Pattern" for a T-shirt.
// `min` is the lowest pay in USDC per person (Timothy, 2026-12-17); the form starts there.
export const TASK_KINDS = {
  design: { title: 'Design', role: 'Designer', min: 400 },
  cad: { title: 'CAD', role: 'Designer', min: 400 },
  sample: { title: 'Sample', role: 'Manufacturer', min: 400 },
  test: { title: 'Test', role: 'Player', seats: 3, min: 100 },
  media: { title: 'Photo and video', role: 'Editor', parallel: true, min: 100 },
  pack: { title: 'Packaging', role: 'Designer', parallel: true, min: 100 },
  production: { title: 'Production', role: 'Manufacturer' },
  shipping: { title: 'Shipping', role: 'Manufacturer' },
};

// What the author already has decides the prototype's tasks.
// For a T-shirt the "CAD" step is the pattern and tech pack.
export const STARTS = {
  idea: { label: 'Only an idea', tasks: ['design', 'cad', 'sample', 'test'] },
  sketch: { label: 'I have a sketch or design', tasks: ['cad', 'sample', 'test'], upload: 'Sketch or design' },
  cad: { label: 'I have a CAD', tshirt: 'I have a pattern / tech pack', tasks: ['sample', 'test'], upload: 'CAD file', tshirtUpload: 'Pattern or tech pack' },
};

export function startLabel(start, object) {
  const s = STARTS[start];
  return (object === 'tshirt' && s?.tshirt) || s?.label || start;
}

export function uploadLabel(start, object) {
  const s = STARTS[start];
  return (object === 'tshirt' && s?.tshirtUpload) || s?.upload || '';
}

// Who does the task. A T-shirt fit test is open to any member, no role needed.
export function taskRole(kind, object) {
  if (kind === 'test' && object === 'tshirt') return null;
  return TASK_KINDS[kind]?.role || null;
}

// Lowest pay for the whole task (all seats).
export function minPay(kind) {
  const def = TASK_KINDS[kind];
  return def?.min ? def.min * (def.seats || 1) : 0;
}

function tooLow(tasks) {
  const t = tasks.find((row) => row.kind !== 'production' && row.pay < minPay(row.kind));
  return t ? `${TASK_KINDS[t.kind].title}: at least ${minPay(t.kind)} USDC` : null;
}

export const RUN_TASKS = { required: ['production', 'shipping'], optional: ['media', 'pack'] };

export function taskTitle(kind, object) {
  if (kind === 'cad' && object === 'tshirt') return 'Pattern and tech pack';
  if (kind === 'test' && object === 'tshirt') return 'Fit test';
  return TASK_KINDS[kind]?.title || kind;
}

function readAll() {
  try {
    const rows = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}

function writeAll(rows) {
  localStorage.setItem(KEY, JSON.stringify(rows));
  return rows;
}

const lc = (address) => String(address || '').toLowerCase();
const num = (value) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
};
const money = (value) => Math.round(value * 100) / 100;

// ---------- reading ----------

export function listProjects() {
  const rows = readAll();
  let changed = false;
  for (const p of rows) changed = settle(p, rows) || changed;
  if (changed) writeAll(rows);
  return rows;
}

export function getProject(id) {
  return listProjects().find((p) => p.id === String(id)) || null;
}

export function acceptedPrototypes() {
  return listProjects().filter((p) => p.type === 'prototype' && p.status === 'done');
}

// Every task of every project, flat, with its project attached.
export function listAllTasks() {
  const out = [];
  for (const p of listProjects()) for (const t of p.tasks) out.push({ ...t, project: p });
  return out;
}

export function findTask(taskId) {
  for (const p of listProjects()) {
    const t = p.tasks.find((row) => row.id === String(taskId));
    if (t) return { project: p, task: t };
  }
  return null;
}

// ---------- money ----------

// Production is paid per unit actually made (the minimum until funding closes).
function taskPay(p, t, units = num(p.units) || num(p.min)) {
  if (t.kind === 'production') return money(num(p.producerUnit) * units);
  return num(t.pay);
}

export function budget(p, units) {
  const tasks = p.tasks.reduce((sum, t) => sum + taskPay(p, t, units), 0);
  const fee = money(tasks * TREASURY_FEE);
  return { tasks: money(tasks), fee, total: money(tasks + fee) };
}

// Royalties on a Production run: 10% to the prototype author if someone
// else runs it, 5% to the original author if the prototype is a remix.
export function royalties(p, rows = readAll()) {
  if (p.type !== 'run') return [];
  const proto = rows.find((row) => row.id === p.prototypeId);
  if (!proto) return [];
  const out = [];
  // A treasury grant splits the prototype royalty half and half.
  if (proto.grant) {
    out.push({ to: 'treasury', share: PROTOTYPE_ROYALTY / 2, why: 'grant' });
    if (proto.author !== p.author) out.push({ to: proto.author, share: PROTOTYPE_ROYALTY / 2, why: 'prototype' });
  } else if (proto.author !== p.author) {
    out.push({ to: proto.author, share: PROTOTYPE_ROYALTY, why: 'prototype' });
  }
  if (proto.remixOf) {
    const original = rows.find((row) => row.id === proto.remixOf);
    if (original) out.push({ to: original.author, share: REMIX_ROYALTY, why: 'remix' });
  }
  return out;
}

// Fixed price per unit, before shipping.
export function unitPrice(p, rows = readAll()) {
  if (p.type !== 'run' || !num(p.min)) return 0;
  const base = budget(p, num(p.min)).total / num(p.min);
  const extra = royalties(p, rows).reduce((sum, r) => sum + r.share, 0);
  return money(base * (1 + extra));
}

export function shippingFor(p, region) {
  return num(p.shipping?.[region]);
}

export function unitsTaken(p) {
  return p.buyers.filter((b) => b.status !== 'refunded').reduce((sum, b) => sum + b.units, 0);
}

export function authorUnits(p) {
  return Math.max(1, Math.ceil(num(p.min) * CROWD_AUTHOR_SHARE));
}

// ---------- reputation ----------

export function reputation(address) {
  const me = lc(address);
  const rep = { done: 0, failed: 0, lost: 0 };
  for (const p of readAll()) {
    for (const t of p.tasks) {
      for (const s of t.takers) {
        if (s.address !== me) continue;
        if (s.status === 'accepted') rep.done += 1;
        if (s.status === 'failed') {
          rep.failed += 1;
          rep.lost += s.stake;
        }
      }
    }
  }
  rep.lost = money(rep.lost);
  return rep;
}

// ---------- stage ----------

function openTasks(p) {
  return p.tasks.filter((t) => t.status !== 'accepted');
}

// Tasks open one after another; parallel ones (media, packaging) are always open.
export function isUnlocked(p, t) {
  if (p.status !== 'active') return false;
  if (TASK_KINDS[t.kind]?.parallel) return true;
  const chain = p.tasks.filter((row) => !TASK_KINDS[row.kind]?.parallel);
  const first = chain.find((row) => row.status !== 'accepted');
  return !first || first.id === t.id || t.status !== 'open';
}

export function stageLabel(p) {
  if (p.status === 'idea') return 'Idea';
  if (p.status === 'grant') return 'Waiting for grant';
  if (p.status === 'funding') return 'Funding';
  if (p.status === 'failed') return 'Not funded';
  if (p.status === 'cancelled') return 'Cancelled';
  if (p.status === 'done') return p.type === 'prototype' ? 'Prototype ready' : 'Done';
  if (p.status === 'delivered') return 'Delivered';
  const chain = p.tasks.filter((t) => !TASK_KINDS[t.kind]?.parallel);
  const next = chain.find((t) => t.status !== 'accepted');
  return next ? taskTitle(next.kind, p.object) : 'Finishing';
}

// ---------- settle (run on every read) ----------

function settle(p, rows) {
  let changed = false;
  const now = Date.now();

  // Crowd deadline passed below the minimum: everyone gets everything back.
  if (p.status === 'funding' && p.deadline && now > new Date(p.deadline).getTime() + DAY) {
    if (unitsTaken(p) < num(p.min)) {
      p.status = 'failed';
      for (const b of p.buyers) if (b.status === 'locked') b.status = 'refunded';
    } else {
      startWork(p);
    }
    changed = true;
  }

  // All tasks accepted.
  if (p.status === 'active' && p.tasks.length && openTasks(p).length === 0) {
    if (p.type === 'prototype') {
      p.status = 'done';
      p.nfts = Array.from({ length: num(p.samples) || 1 }, (_, i) => ({ name: `${p.title} Prototype #${i + 1}`, holder: p.author }));
    } else {
      p.status = 'delivered';
      p.deliveredAt = now;
      listLeftovers(p);
    }
    changed = true;
  }

  // Run delivered: buyers confirm within 14 days, then the 70% goes out.
  if (p.status === 'delivered') {
    const late = now > p.deliveredAt + CONFIRM_MS;
    for (const b of p.buyers) {
      if (b.status === 'locked' && late) {
        b.status = 'received';
        changed = true;
      }
    }
    if (!p.buyers.some((b) => b.status === 'locked' || b.status === 'dispute')) {
      payRest(p);
      p.status = 'done';
      changed = true;
    }
  }
  void rows;
  return changed;
}

function startWork(p) {
  p.status = 'active';
  p.startedAt = Date.now();
  p.units = p.type === 'run' ? Math.min(unitsTaken(p), num(p.max) || unitsTaken(p)) : 0;
}

// Surplus over the minimum goes to the treasury; price stays fixed.
function surplus(p) {
  if (p.type !== 'run') return 0;
  const units = unitsTaken(p);
  const base = budget(p, num(p.min)).total / num(p.min);
  return money(Math.max(0, units * base - budget(p, units).total));
}

function listLeftovers(p) {
  const left = Math.max(0, num(p.max) - unitsTaken(p));
  const share = p.funding === 'crowd' ? authorUnits(p) : 0;
  p.market = { author: share, leftover: p.funding === 'crowd' ? left : 0 };
}

function payRest(p) {
  const t = p.tasks.find((row) => row.kind === 'production');
  if (!t) return;
  for (const s of t.takers) if (s.status === 'accepted' && !s.restPaid) s.restPaid = true;
  p.treasurySurplus = surplus(p);
}

// ---------- creating ----------

function makeTask(kind, fields = {}, object) {
  const def = TASK_KINDS[kind];
  return {
    id: `${Date.now()}${Math.floor(Math.random() * 1e6)}`,
    kind,
    role: taskRole(kind, object),
    seats: def.seats || 1,
    pay: kind === 'production' ? 0 : num(fields.pay) || minPay(kind),
    days: num(fields.days) || 14,
    invite: lc(fields.invite) || '',
    status: 'open',
    takers: [],
  };
}

function cleanSpecs(object, specs = {}) {
  const out = {};
  for (const [key] of OBJECTS[object].specs) {
    const value = String(specs[key] || '').trim();
    if (value) out[key] = value;
  }
  return out;
}

// fields: { title, body, object, start, upload, samples, remixOf, tasks: {kind: {on, pay, days, invite}},
//           funding: 'self'|'grant'|'idea' }
export function createPrototype(address, fields) {
  const object = OBJECTS[fields.object] ? fields.object : null;
  const start = STARTS[fields.start] ? fields.start : null;
  const title = String(fields.title || '').trim();
  if (!object) return { error: 'Choose an object' };
  if (!start) return { error: 'Choose where you start' };
  if (!title) return { error: 'Name the project' };
  if (STARTS[start].upload && !fields.upload) return { error: `Attach the ${uploadLabel(start, object).toLowerCase()}` };
  const tasks = STARTS[start].tasks.map((kind) => makeTask(kind, fields.tasks?.[kind], object));
  for (const extra of ['media', 'pack']) if (fields.tasks?.[extra]?.on) tasks.push(makeTask(extra, fields.tasks[extra], object));
  if (fields.funding !== 'idea' && tasks.some((t) => !t.pay)) return { error: 'Set a payment for every task' };
  if (tooLow(tasks)) return { error: tooLow(tasks) };
  const p = {
    id: `${Date.now()}${Math.floor(Math.random() * 1000)}`,
    type: 'prototype',
    object,
    start,
    title,
    body: String(fields.body || '').trim(),
    specs: cleanSpecs(object, fields.specs),
    upload: fields.upload || null,
    samples: Math.min(3, Math.max(1, num(fields.samples) || 1)),
    remixOf: fields.remixOf || null,
    author: lc(address),
    grant: fields.funding === 'grant',
    tasks,
    buyers: [],
    interest: [],
    pot: 0,
    status: fields.funding === 'idea' ? 'idea' : fields.funding === 'grant' ? 'grant' : 'active',
    createdAt: Date.now(),
  };
  if (p.status === 'active') {
    p.locked = budget(p).total;
    p.startedAt = Date.now();
  }
  writeAll([p, ...readAll()]);
  return { project: p };
}

// fields: { prototypeId, funding: 'self'|'crowd', min, max, deadline, producerUnit, sizes, shipping, tasks }
export function createRun(address, fields) {
  const rows = readAll();
  const proto = rows.find((row) => row.id === fields.prototypeId && row.type === 'prototype' && row.status === 'done');
  if (!proto) return { error: 'Choose a finished prototype' };
  const funding = fields.funding === 'crowd' ? 'crowd' : 'self';
  const min = Math.floor(num(fields.min));
  const max = funding === 'self' ? min : Math.floor(num(fields.max)) || min;
  if (!min) return { error: 'Set the run size' };
  if (max < min) return { error: 'Maximum is below minimum' };
  if (!num(fields.producerUnit)) return { error: 'Set the production price per unit' };
  if (funding === 'crowd' && !fields.deadline) return { error: 'Set a deadline' };
  const tasks = RUN_TASKS.required.map((kind) => makeTask(kind, fields.tasks?.[kind], proto.object));
  for (const extra of RUN_TASKS.optional) if (fields.tasks?.[extra]?.on) tasks.push(makeTask(extra, fields.tasks[extra], proto.object));
  if (tasks.some((t) => t.kind !== 'production' && !t.pay)) return { error: 'Set a payment for every task' };
  if (tooLow(tasks)) return { error: tooLow(tasks) };
  const shipping = {};
  for (const r of REGIONS) shipping[r] = num(fields.shipping?.[r]);
  const p = {
    id: `${Date.now()}${Math.floor(Math.random() * 1000)}`,
    type: 'run',
    object: proto.object,
    prototypeId: proto.id,
    title: String(fields.title || '').trim() || proto.title,
    body: String(fields.body || '').trim(),
    specs: proto.specs,
    funding,
    min,
    max,
    deadline: funding === 'crowd' ? String(fields.deadline) : '',
    producerUnit: num(fields.producerUnit),
    sizes: proto.object === 'tshirt' ? (fields.sizes || []).filter((s) => SIZES.includes(s)) : [],
    shipping,
    author: lc(address),
    tasks,
    buyers: [],
    interest: [],
    pot: 0,
    status: funding === 'crowd' ? 'funding' : 'active',
    createdAt: Date.now(),
  };
  if (proto.object === 'tshirt' && !p.sizes.length) return { error: 'Pick at least one size' };
  const price = unitPrice(p, rows);
  // Self-paid: the author buys the whole run. Crowd: the author pays 20% and gets 20% of units.
  const own = funding === 'self' ? min : authorUnits(p);
  p.buyers.push({
    address: p.author,
    units: own,
    size: p.sizes[0] || '',
    region: fields.region || 'EU',
    amount: money(own * (price + shippingFor(p, fields.region || 'EU'))),
    status: 'locked',
    author: true,
    at: Date.now(),
  });
  if (funding === 'self') startWork(p);
  writeAll([p, ...rows]);
  return { project: p };
}

// ---------- actions ----------

function mutate(id, fn) {
  const rows = readAll();
  const p = rows.find((row) => row.id === String(id));
  if (!p) return { error: 'Not found' };
  const out = fn(p, rows);
  if (out?.error) return out;
  settle(p, rows);
  writeAll(rows);
  return { project: p };
}

export function toggleInterest(id, address) {
  return mutate(id, (p) => {
    const me = lc(address);
    p.interest = p.interest.includes(me) ? p.interest.filter((a) => a !== me) : [...p.interest, me];
  });
}

// An idea becomes a real prototype once the author locks the budget.
export function lockBudget(id, address, pays = {}) {
  return mutate(id, (p) => {
    if (p.author !== lc(address)) return { error: 'Only the author' };
    if (p.status !== 'idea') return { error: 'Already started' };
    for (const t of p.tasks) if (pays[t.id]) t.pay = num(pays[t.id]);
    if (p.tasks.some((t) => !t.pay)) return { error: 'Set a payment for every task' };
    if (tooLow(p.tasks)) return { error: tooLow(p.tasks) };
    p.locked = budget(p).total;
    p.status = 'active';
    p.startedAt = Date.now();
    return null;
  });
}

// Stand-in for a treasury vote until grants go through Voting.
export function approveGrant(id, founder) {
  return mutate(id, (p) => {
    if (!isFounder(founder)) return { error: 'Only the treasury' };
    if (p.status !== 'grant') return { error: 'Not a grant request' };
    p.locked = budget(p).total;
    p.status = 'active';
    p.startedAt = Date.now();
    return null;
  });
}

export function preorder(id, address, { units, size, region }) {
  return mutate(id, (p, rows) => {
    if (p.status !== 'funding') return { error: 'Funding is closed' };
    const n = Math.floor(num(units));
    if (!n) return { error: 'How many?' };
    if (unitsTaken(p) + n > num(p.max)) return { error: 'Not that many left' };
    if (p.sizes.length && !p.sizes.includes(size)) return { error: 'Pick a size' };
    const reg = REGIONS.includes(region) ? region : 'EU';
    p.buyers.push({
      address: lc(address),
      units: n,
      size: size || '',
      region: reg,
      amount: money(n * (unitPrice(p, rows) + shippingFor(p, reg))),
      status: 'locked',
      at: Date.now(),
    });
    // Max reached: start right away.
    if (unitsTaken(p) >= num(p.max)) startWork(p);
    return null;
  });
}

export function canTake(p, t, address) {
  const me = lc(address);
  if (!me) return 'Sign in';
  if (!isUnlocked(p, t)) return 'Not open yet';
  if (t.takers.filter((s) => s.status !== 'failed').length >= t.seats) return 'Taken';
  if (t.takers.some((s) => s.address === me && s.status !== 'failed')) return 'Already yours';
  if (t.invite) return t.invite === me ? null : 'Invite only';
  if (t.role && !hasVerifiedRole(address, t.role)) return `Needs a confirmed ${t.role} role`;
  const seatPay = taskPay(p, t) / t.seats;
  if (reputation(address).done < NEWBIE_TASKS && seatPay > NEWBIE_CAP) {
    return `New members take tasks up to ${NEWBIE_CAP} USDC`;
  }
  return null;
}

export function takeTask(id, taskId, address) {
  return mutate(id, (p) => {
    const t = p.tasks.find((row) => row.id === String(taskId));
    if (!t) return { error: 'No task' };
    const why = canTake(p, t, address);
    if (why) return { error: why };
    const seatPay = taskPay(p, t) / t.seats;
    t.takers.push({
      address: lc(address),
      stake: money(seatPay * TASK_STAKE),
      takenAt: Date.now(),
      status: 'taken',
      upfront: t.kind === 'production' ? money(seatPay * PRODUCTION_UPFRONT) : 0,
      note: '',
    });
    t.status = 'taken';
    return null;
  });
}

export function submitTask(id, taskId, address, note) {
  return mutate(id, (p) => {
    const t = p.tasks.find((row) => row.id === String(taskId));
    const s = t?.takers.find((row) => row.address === lc(address) && row.status === 'taken');
    if (!s) return { error: 'Not your task' };
    s.status = 'submitted';
    s.note = String(note || '').trim();
    s.submittedAt = Date.now();
    return null;
  });
}

function refreshTask(t) {
  const live = t.takers.filter((s) => s.status !== 'failed');
  if (live.length >= t.seats && live.every((s) => s.status === 'accepted')) t.status = 'accepted';
  else if (live.length) t.status = 'taken';
  else t.status = 'open';
}

export function acceptTask(id, taskId, address, taker) {
  return mutate(id, (p) => {
    if (p.author !== lc(address)) return { error: 'Only the author accepts' };
    const t = p.tasks.find((row) => row.id === String(taskId));
    const s = t?.takers.find((row) => row.address === lc(taker) && row.status === 'submitted');
    if (!s) return { error: 'Nothing to accept' };
    s.status = 'accepted';
    s.acceptedAt = Date.now();
    refreshTask(t);
    return null;
  });
}

// Missed deadline: the stake goes into the project, the seat opens again.
export function reopenTask(id, taskId, address, taker) {
  return mutate(id, (p) => {
    if (p.author !== lc(address) && !isFounder(address)) return { error: 'Only the author' };
    const t = p.tasks.find((row) => row.id === String(taskId));
    const s = t?.takers.find((row) => row.address === lc(taker) && row.status === 'taken');
    if (!s) return { error: 'Nothing to reopen' };
    if (Date.now() < s.takenAt + t.days * DAY) return { error: 'Deadline not passed yet' };
    s.status = 'failed';
    p.pot = money(num(p.pot) + s.stake);
    refreshTask(t);
    return null;
  });
}

export function isLate(t, s) {
  return s.status === 'taken' && Date.now() > s.takenAt + t.days * DAY;
}

export function confirmReceipt(id, address) {
  return mutate(id, (p) => {
    const mine = p.buyers.filter((b) => b.address === lc(address) && b.status === 'locked');
    if (!mine.length || p.status !== 'delivered') return { error: 'Nothing to confirm' };
    for (const b of mine) b.status = 'received';
    return null;
  });
}

export function disputeReceipt(id, address) {
  return mutate(id, (p) => {
    const mine = p.buyers.filter((b) => b.address === lc(address) && b.status === 'locked');
    if (!mine.length || p.status !== 'delivered') return { error: 'Nothing to dispute' };
    for (const b of mine) b.status = 'dispute';
    return null;
  });
}

export function resolveDispute(id, founder, buyer, release) {
  return mutate(id, (p) => {
    if (!isFounder(founder)) return { error: 'Only the founder for now' };
    for (const b of p.buyers) if (b.address === lc(buyer) && b.status === 'dispute') b.status = release ? 'received' : 'refunded';
    return null;
  });
}

// Before funding closes anyone involved may cancel with full refunds.
// After funding the author who walks away gives their 20% to the buyers.
export function cancelProject(id, address) {
  return mutate(id, (p) => {
    const me = lc(address);
    if (p.author !== me && !isFounder(address)) return { error: 'Only the author' };
    if (['done', 'cancelled', 'failed', 'delivered'].includes(p.status)) return { error: 'Already closed' };
    const funded = p.type === 'run' && p.funding === 'crowd' && p.status === 'active';
    p.status = 'cancelled';
    const others = p.buyers.filter((b) => !b.author && b.status === 'locked');
    const pool = funded && p.author === me ? p.buyers.filter((b) => b.author).reduce((s, b) => s + b.amount, 0) : 0;
    const otherUnits = others.reduce((s, b) => s + b.units, 0);
    for (const b of p.buyers) {
      if (b.status !== 'locked') continue;
      if (b.author && pool) {
        b.status = 'forfeit';
      } else {
        b.status = 'refunded';
        if (pool && otherUnits) b.compensation = money((pool * b.units) / otherUnits);
      }
    }
    return null;
  });
}

// Delete only what touched nobody else: no other buyers, no one ever took a task.
// Everything else stays for the record and can only be archived (hidden from the list).
export function canDelete(p, address) {
  const me = lc(address);
  if (p.author !== me && !isFounder(address)) return false;
  if (p.buyers.some((b) => !b.author)) return false;
  if (p.tasks.some((t) => t.takers.length)) return false;
  return true;
}

export function canArchive(p, address) {
  if (p.author !== lc(address) && !isFounder(address)) return false;
  return ['done', 'cancelled', 'failed'].includes(p.status);
}

export function deleteProject(id, address) {
  const rows = readAll();
  const p = rows.find((row) => row.id === String(id));
  if (!p) return { error: 'Not found' };
  if (!canDelete(p, address)) return { error: 'Other people are involved: cancel and archive it instead' };
  if (rows.some((row) => row.prototypeId === p.id || row.remixOf === p.id)) return { error: 'Other projects are built on it' };
  writeAll(rows.filter((row) => row !== p));
  return { deleted: true };
}

export function toggleArchive(id, address) {
  return mutate(id, (p) => {
    if (!canArchive(p, address)) return { error: 'Only closed projects can be archived' };
    p.archived = !p.archived;
    return null;
  });
}

export { taskPay, surplus };

// Demo rows to look at the pages (open /projects?demo once). Local only, nothing is paid.
export function seedDemo(address) {
  const make = (fields, patch) => {
    const r = createPrototype(address, { funding: 'idea', ...fields });
    if (r.error) return r;
    const rows = readAll().map((p) => {
      if (p.id !== r.project.id) return p;
      const next = { ...p, ...patch };
      if (next.status === 'active') {
        next.locked = budget(next).total;
        next.startedAt = Date.now();
      }
      return next;
    });
    writeAll(rows);
    return r;
  };
  make({ object: 'yoyo', start: 'idea', title: 'Metanoia blank #1', body: 'First plain blank yo-yo.' }, { status: 'active' });
  make({ object: 'yoyo', start: 'cad', upload: 'demo.step', title: 'Sonus Mk2', body: 'CAD is ready, need a sample.' }, { status: 'active' });
  make({ object: 'tshirt', start: 'idea', title: 'Iacta tee', body: 'Boxy tee, front print.' }, {});
  make({ object: 'tshirt', start: 'sketch', upload: 'demo.png', title: 'Anima hoodie tee', body: 'From a sketch.' }, {});
}
