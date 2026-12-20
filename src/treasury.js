// Treasury ledger, derived from the projects store until money moves on-chain (docs/protocol.md).
// In: 1% fee of every locked project budget, surplus of runs, lost executor stakes.
// Out: budgets of projects paid by a treasury grant.
import { marketSales } from './market.js';
import { budget, listProjects } from './projects.js';

const money = (n) => Math.round(n * 100) / 100;

export function ledger() {
  const rows = [];
  for (const p of listProjects()) {
    if (p.status === 'cancelled') continue;
    const at = p.startedAt || p.createdAt;
    if (p.locked) {
      rows.push({ id: `${p.id}-fee`, at, kind: 'Fee 1%', project: p, amount: budget(p).fee });
      if (p.grant) rows.push({ id: `${p.id}-grant`, at, kind: 'Grant paid', project: p, amount: -p.locked });
    }
    if (p.treasurySurplus) rows.push({ id: `${p.id}-sur`, at: p.deliveredAt || at, kind: 'Run surplus', project: p, amount: p.treasurySurplus });
    if (p.pot) rows.push({ id: `${p.id}-pot`, at, kind: 'Lost stakes', project: p, amount: p.pot });
  }
  for (const s of marketSales()) rows.push({ id: `${s.id}-fee`, at: s.at, kind: 'Market fee 1%', project: { id: s.projectId, title: s.title }, amount: s.fee });
  return rows.sort((a, b) => b.at - a.at);
}

export function pendingGrants() {
  return listProjects().filter((p) => p.status === 'grant');
}

export function balance(rows = ledger()) {
  return money(rows.reduce((s, r) => s + r.amount, 0));
}
