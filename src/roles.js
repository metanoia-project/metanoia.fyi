import { isFounder } from './dao.js';

const KEY = 'metanoia.roles';

export const ROLES = ['Designer', 'Player', 'Coder', 'Visionary', 'Editor', 'Manufacturer'];

function readAll() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
}

function writeAll(all) {
  localStorage.setItem(KEY, JSON.stringify(all));
  return all;
}

function keyOf(address) {
  return String(address).toLowerCase();
}

export function getRole(address) {
  if (!address) return null;
  return readAll()[keyOf(address)] || null;
}

export function listRoles() {
  return Object.values(readAll());
}

export function requestRole(address, role, extra = {}) {
  if (!ROLES.includes(role)) return { error: 'role' };
  const all = readAll();
  const key = keyOf(address);
  const prev = all[key];
  if (prev?.status === 'verified') return { error: 'verified' };
  const record = {
    address: key,
    role,
    status: 'pending',
    requestedAt: Date.now(),
  };
  if (role === 'Manufacturer') {
    const unitPrice = String(extra.unitPrice || '').trim();
    const minBatch = Number(extra.minBatch);
    if (!unitPrice || !Number.isFinite(minBatch) || minBatch < 1) return { error: 'price' };
    record.unitPrice = unitPrice;
    record.minBatch = minBatch;
  }
  all[key] = record;
  writeAll(all);
  return { record };
}

export function confirmRole(founder, address) {
  if (!isFounder(founder)) return { error: 'confirm' };
  const all = readAll();
  const key = keyOf(address);
  const prev = all[key];
  if (!prev) return { error: 'role' };
  all[key] = {
    ...prev,
    status: 'verified',
    verifiedAt: Date.now(),
    verifier: keyOf(founder),
  };
  writeAll(all);
  return { record: all[key] };
}

export function revokeRole(founder, address) {
  if (!isFounder(founder)) return { error: 'confirm' };
  const all = readAll();
  const key = keyOf(address);
  if (!all[key]) return { error: 'role' };
  delete all[key];
  writeAll(all);
  return { ok: true };
}

export function hasVerifiedRole(address, role) {
  const record = getRole(address);
  return Boolean(record && record.status === 'verified' && record.role === role);
}
