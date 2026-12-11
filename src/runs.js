import { isFounder } from './dao.js';
import { getRole, hasVerifiedRole } from './roles.js';

const KEY = 'metanoia.runs';
export const SIGNATURE_MIN = 13;
const CONFIRM_MS = 14 * 24 * 60 * 60 * 1000;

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

function keyOf(address) {
  return String(address).toLowerCase();
}

function fundedUnits(run) {
  return (run.funders || []).reduce((sum, row) => sum + Number(row.units || 0), 0);
}

export function settleRun(run) {
  if (!run || !run.doneAt) return run;
  const until = run.doneAt + CONFIRM_MS;
  if (Date.now() < until) return run;
  run.funders = (run.funders || []).map((row) => {
    if (row.status === 'locked') return { ...row, status: 'released' };
    return row;
  });
  return run;
}

export function listRuns() {
  const rows = readAll().map(settleRun);
  writeAll(rows);
  return rows;
}

export function getRun(id) {
  const rows = listRuns();
  return rows.find((row) => row.id === String(id)) || null;
}

export function createRun(address, fields) {
  const kind = fields.kind === 'crowd' ? 'crowd' : 'signature';
  const model = String(fields.model || '').trim();
  const unitPrice = String(fields.unitPrice || '').trim();
  const runSize = Number(fields.runSize);
  if (!model) return { error: 'model' };
  if (!unitPrice) return { error: 'price' };
  if (!Number.isFinite(runSize) || runSize < 1) return { error: 'run' };
  if (kind === 'signature' && runSize < SIGNATURE_MIN) return { error: 'run' };
  if (kind === 'crowd' && !fields.deadline) return { error: 'deadline' };
  const run = {
    id: String(Date.now()),
    kind,
    model,
    body: String(fields.body || '').trim(),
    unitPrice,
    runSize,
    deadline: kind === 'crowd' ? String(fields.deadline) : '',
    author: keyOf(address),
    designer: null,
    manufacturer: null,
    funders: [],
    shortfall: { designer: false, manufacturer: false },
    status: 'open',
    createdAt: Date.now(),
    doneAt: null,
  };
  writeAll([run, ...readAll()]);
  return { run };
}

export function fundRun(id, address, units) {
  const n = Number(units);
  if (!Number.isFinite(n) || n < 1) return { error: 'run' };
  const rows = readAll();
  const run = rows.find((row) => row.id === String(id));
  if (!run || run.status === 'cancelled' || run.status === 'done') return { error: 'closed' };
  if (run.kind === 'crowd' && run.deadline && Date.now() > new Date(run.deadline).getTime()) {
    return { error: 'deadline' };
  }
  if (run.kind === 'signature') {
    if (run.funders.length) return { error: 'closed' };
    if (n < SIGNATURE_MIN || n < run.runSize) return { error: 'run' };
  }
  const left = run.runSize - fundedUnits(run);
  if (n > left) return { error: 'run' };
  const key = keyOf(address);
  const prev = run.funders.find((row) => row.address === key);
  if (prev) {
    prev.units += n;
    prev.amount = String(Number(prev.units) * Number(run.unitPrice));
  } else {
    run.funders.push({
      address: key,
      units: n,
      amount: String(n * Number(run.unitPrice)),
      status: 'locked',
      fundedAt: Date.now(),
    });
  }
  writeAll(rows);
  return { run };
}

export function assignDesigner(id, address) {
  const rows = readAll();
  const run = rows.find((row) => row.id === String(id));
  if (!run || run.designer || run.status === 'cancelled') return { error: 'closed' };
  if (!hasVerifiedRole(address, 'Designer')) return { error: 'role' };
  run.designer = keyOf(address);
  writeAll(rows);
  return { run };
}

export function assignManufacturer(id, address) {
  const rows = readAll();
  const run = rows.find((row) => row.id === String(id));
  if (!run || run.manufacturer || run.status === 'cancelled') return { error: 'closed' };
  if (!hasVerifiedRole(address, 'Manufacturer')) return { error: 'role' };
  const profile = getRole(address);
  if (Number(profile.minBatch) > run.runSize) return { error: 'run' };
  if (Number(run.unitPrice) < Number(profile.unitPrice)) return { error: 'price' };
  run.manufacturer = keyOf(address);
  writeAll(rows);
  return { run };
}

export function acceptShortfall(id, address) {
  const rows = readAll();
  const run = rows.find((row) => row.id === String(id));
  if (!run || run.kind !== 'crowd') return { error: 'closed' };
  const key = keyOf(address);
  if (key === run.designer) run.shortfall.designer = true;
  else if (key === run.manufacturer) run.shortfall.manufacturer = true;
  else return { error: 'role' };
  writeAll(rows);
  return { run };
}

export function cancelRun(id, address) {
  const rows = readAll();
  const run = rows.find((row) => row.id === String(id));
  if (!run) return { error: 'closed' };
  const key = keyOf(address);
  const may = key === run.designer || key === run.manufacturer || isFounder(address);
  if (!may) return { error: 'role' };
  run.status = 'cancelled';
  run.funders = (run.funders || []).map((row) =>
    row.status === 'locked' ? { ...row, status: 'refunded' } : row,
  );
  writeAll(rows);
  return { run };
}

export function manufacturerDone(id, address) {
  const rows = readAll();
  const run = rows.find((row) => row.id === String(id));
  if (!run || keyOf(address) !== run.manufacturer) return { error: 'role' };
  if (run.status === 'cancelled') return { error: 'closed' };
  const got = fundedUnits(run);
  if (got < run.runSize && run.kind === 'crowd') {
    if (!run.shortfall.designer || !run.shortfall.manufacturer) return { error: 'run' };
  }
  if (run.kind === 'signature' && got < SIGNATURE_MIN) return { error: 'run' };
  run.status = 'done';
  run.doneAt = Date.now();
  writeAll(rows);
  return { run };
}

export function confirmSlice(id, address) {
  const rows = listRuns();
  const run = rows.find((row) => row.id === String(id));
  if (!run || !run.doneAt) return { error: 'closed' };
  const row = run.funders.find((item) => item.address === keyOf(address));
  if (!row || row.status !== 'locked') return { error: 'author' };
  row.status = 'released';
  writeAll(rows);
  return { run };
}

export function disputeSlice(id, address) {
  const rows = listRuns();
  const run = rows.find((row) => row.id === String(id));
  if (!run || !run.doneAt) return { error: 'closed' };
  const row = run.funders.find((item) => item.address === keyOf(address));
  if (!row || row.status !== 'locked') return { error: 'author' };
  row.status = 'dispute';
  writeAll(rows);
  return { run };
}

export function resolveDispute(id, payer, founder, release) {
  if (!isFounder(founder)) return { error: 'execution' };
  const rows = listRuns();
  const run = rows.find((row) => row.id === String(id));
  if (!run) return { error: 'closed' };
  const row = run.funders.find((item) => item.address === keyOf(payer));
  if (!row || row.status !== 'dispute') return { error: 'closed' };
  row.status = release ? 'released' : 'refunded';
  writeAll(rows);
  return { run };
}

export function fundedTotal(run) {
  return fundedUnits(run);
}
