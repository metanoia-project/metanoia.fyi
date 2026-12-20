// Marketplace: units of delivered runs (author's 20%, leftovers) and resale of units people own.
// Every sale pays 1% to the treasury (ADR 0004). Local store until units are NFTs on-chain (docs/projects.md).
import { isFounder } from './dao.js';
import { TREASURY_FEE, listProjects, unitPrice } from './projects.js';

const KEY = 'metanoia.market';
const money = (n) => Math.round(n * 100) / 100;
const lc = (a) => String(a || '').toLowerCase();

function read() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { sold: v.sold || {}, resale: v.resale || [], sales: v.sales || [] };
  } catch {
    return { sold: {}, resale: [], sales: [] };
  }
}
const write = (v) => localStorage.setItem(KEY, JSON.stringify(v));

export function listings() {
  const store = read();
  const all = listProjects();
  const out = [];
  for (const p of all) {
    if (p.type !== 'run' || !p.market) continue;
    const price = unitPrice(p, all);
    if (p.market.author) out.push({ id: `${p.id}:author`, projectId: p.id, title: p.title, object: p.object, kind: 'Author units', qty: p.market.author, price, seller: p.author });
    if (p.market.leftover) out.push({ id: `${p.id}:left`, projectId: p.id, title: p.title, object: p.object, kind: 'Leftover', qty: p.market.leftover, price, seller: p.author });
  }
  for (const r of store.resale.filter((x) => !x.status || x.status === 'approved')) out.push({ ...r, kind: r.used ? `Used · ${r.condition}` : 'Resale' });
  return out.map((l) => ({ ...l, qty: l.qty - (store.sold[l.id] || 0) })).filter((l) => l.qty > 0);
}

export function buy(address, id) {
  const me = lc(address);
  if (!me) return { error: 'Sign in' };
  const store = read();
  const l = listings().find((x) => x.id === id);
  if (!l) return { error: 'Sold out' };
  if (lc(l.seller) === me) return { error: 'This is your own listing' };
  store.sold[id] = (store.sold[id] || 0) + 1;
  store.sales.unshift({ id: `${id}:${Date.now()}`, listing: id, projectId: l.projectId || '', title: l.title, buyer: me, seller: lc(l.seller), price: l.price, fee: money(l.price * TREASURY_FEE), at: Date.now() });
  write(store);
  return { ok: true };
}

// Units a person owns from delivered or running runs, minus what is already listed.
export function owned(address) {
  const me = lc(address);
  if (!me) return [];
  const store = read();
  const all = listProjects();
  return all
    .filter((p) => p.type === 'run' && ['delivered', 'done', 'active'].includes(p.status))
    .map((p) => {
      const have = p.buyers.filter((b) => lc(b.address) === me && ['locked', 'received'].includes(b.status)).reduce((s, b) => s + b.units, 0);
      const listed = store.resale.filter((r) => r.projectId === p.id && lc(r.seller) === me).reduce((s, r) => s + r.qty, 0);
      return { p, qty: have - listed, price: unitPrice(p, all) };
    })
    .filter((r) => r.qty > 0);
}

export function sell(address, { projectId, title, object, qty, price }) {
  const me = lc(address);
  const n = Math.floor(Number(qty));
  const cost = Number(price);
  if (!me || !n || !(cost > 0)) return { error: 'Set a price' };
  const store = read();
  store.resale.unshift({ id: `r${Date.now()}${Math.floor(Math.random() * 1000)}`, projectId: projectId || '', title, object, qty: n, price: money(cost), seller: me, at: Date.now() });
  write(store);
  return { ok: true };
}

// A used item (not from a Metanoia run): any member lists it with a condition, a price and optionally a photo.
export function sellUsed(address, { title, object, condition, price, photo }) {
  const me = lc(address);
  const cost = Number(price);
  if (!me) return { error: 'Sign in' };
  if (!String(title || '').trim()) return { error: 'Add a name' };
  if (!(cost > 0)) return { error: 'Set a price' };
  const store = read();
  store.resale.unshift({ id: `u${Date.now()}${Math.floor(Math.random() * 1000)}`, projectId: '', title: String(title).trim().slice(0, 40), object: object || 'other', qty: 1, price: money(cost), seller: me, used: true, status: 'pending', condition: condition || 'Good', photo: photo || '', at: Date.now() });
  try {
    write(store);
  } catch {
    return { error: 'Photo is too big' };
  }
  return { ok: true };
}

// Moderation: a used item stays hidden until a founder approves it.
export const pendingListings = (address) => {
  const me = lc(address);
  return read().resale.filter((r) => r.status === 'pending' && (isFounder(address) || lc(r.seller) === me));
};
export function reviewListing(address, id, approve) {
  if (!isFounder(address)) return { error: 'Only a founder can approve' };
  const store = read();
  const r = store.resale.find((x) => x.id === id);
  if (!r) return { error: 'Not found' };
  r.status = approve ? 'approved' : 'rejected';
  write(store);
  return { ok: true };
}

export function marketSales() {
  return read().sales;
}

// Local demo rows to look at the page (open /market?demo while the store is empty).
export function seedMarketDemo() {
  const store = read();
  if (store.resale.length) return;
  const demo = [
    ['Sonus Mk2', 'yoyo', 3, 64],
    ['Metanoia blank #1', 'yoyo', 2, 58],
    ['Iacta tee', 'tshirt', 5, 32],
  ];
  store.resale = demo.map(([title, object, qty, price], i) => ({ id: `demo${i}`, projectId: '', title, object, qty, price, seller: '0xdemo00000000000000000000000000000000dead', at: Date.now() - i * 1000 }));
  write(store);
}
