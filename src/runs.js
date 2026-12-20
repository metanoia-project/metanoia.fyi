// Old "run" shape, read from the new projects store (docs/projects.md).
// Kept so the room computer, profile activity, wallet and notifications
// keep working without changes.
import { listProjects, taskTitle, unitPrice, unitsTaken } from './projects.js';

const STATUS = { done: 'done', delivered: 'done', cancelled: 'cancelled', failed: 'cancelled' };
const BUYER = { locked: 'locked', received: 'released', refunded: 'refunded', forfeit: 'refunded', dispute: 'dispute' };

function takerOf(p, kinds) {
  for (const t of p.tasks) {
    if (!kinds.includes(t.kind)) continue;
    const s = t.takers.find((row) => row.status !== 'failed');
    if (s) return s.address;
  }
  return null;
}

function toRun(p, rows) {
  return {
    id: p.id,
    kind: p.type === 'prototype' ? 'prototype' : p.funding,
    model: p.title,
    body: p.body,
    status: STATUS[p.status] || 'open',
    author: p.author,
    designer: takerOf(p, ['design', 'cad']),
    manufacturer: takerOf(p, ['sample', 'production']),
    funders: p.buyers.map((b) => ({
      address: b.address,
      units: b.units,
      amount: String(b.amount),
      status: BUYER[b.status] || b.status,
    })),
    runSize: p.type === 'run' ? p.max : p.samples,
    funded: p.type === 'run' ? unitsTaken(p) : 0,
    unitPrice: String(unitPrice(p, rows)),
    stage: p.tasks.length ? taskTitle(p.tasks[0].kind, p.object) : '',
    createdAt: p.createdAt,
    doneAt: p.deliveredAt || null,
  };
}

export function listRuns() {
  const rows = listProjects();
  return rows.map((p) => toRun(p, rows));
}

export function fundedTotal(run) {
  return run.funded || 0;
}
