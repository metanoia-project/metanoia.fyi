// Protocol rules in numbers (docs: protocol.md). Parameters live here until a Parameter proposal can change them.
import { listProjects } from './projects.js';
import { marketSales } from './market.js';

export const VOTE_BASE = 100; // USDC spent in the protocol for the first vote
export const VOTE_RATIO = 1.5; // each next vote costs 1.5x the previous
export const PROPOSAL_SUPPORT = 4; // author + 3 supporters
export const HANDOVER_MEMBERS = 50; // founder hands power to member voting at this many passports (open, proposed)

const lc = (a) => String(a || '').toLowerCase();
const money = (n) => Math.round(n * 100) / 100;

// USDC a person spent in the protocol: run purchases and Crowd contributions that were not refunded, plus Market purchases.
export function spentBy(address) {
  const me = lc(address);
  if (!me) return 0;
  let sum = 0;
  for (const p of listProjects()) for (const b of p.buyers || []) if (lc(b.address) === me && b.status !== 'refunded') sum += Number(b.amount) || 0;
  for (const s of marketSales()) if (lc(s.buyer) === me) sum += Number(s.price) || 0;
  return money(sum);
}

// votes = floor(log_ratio(spent / k + 1)) where k = base / (ratio - 1) makes the first vote cost exactly `base`.
export function votesFor(spent) {
  const k = VOTE_BASE / (VOTE_RATIO - 1);
  const n = Math.floor(Math.log(Number(spent) / k + 1) / Math.log(VOTE_RATIO) + 1e-9);
  return Math.max(0, n);
}

// Total spend needed to hold n votes.
export const spendForVotes = (n) => money((VOTE_BASE / (VOTE_RATIO - 1)) * (VOTE_RATIO ** n - 1));
