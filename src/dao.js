import { DEMO } from './demo.js';

const KEY = 'metanoia.proposals';

export const FOUNDER = '0x26eA25B402106Ea440Cb6f7AD7583963e3AABc43';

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

export function isFounder(address) {
  if (DEMO) return true;
  return Boolean(address) && keyOf(address) === FOUNDER.toLowerCase();
}

export function listProposals() {
  return readAll();
}

export function getProposal(id) {
  return readAll().find((row) => row.id === String(id)) || null;
}

export function tally(proposal) {
  const votes = Object.values(proposal?.votes || {});
  let forCount = 0;
  let against = 0;
  let abstain = 0;
  for (const vote of votes) {
    if (vote === 'for') forCount += 1;
    else if (vote === 'against') against += 1;
    else if (vote === 'abstain') abstain += 1;
  }
  return { for: forCount, against, abstain, voters: votes.length };
}

export function quorumMet(counts, members) {
  if (!members) return false;
  return counts.voters * 3 >= members;
}

export function majorityMet(counts) {
  return counts.for > counts.against;
}

export function statusOf(proposal, members) {
  if (!proposal) return 'active';
  if (proposal.status === 'withdrawn' || proposal.status === 'executed') return proposal.status;
  const counts = tally(proposal);
  if (quorumMet(counts, members) && majorityMet(counts)) return 'passed';
  if (proposal.closed) {
    if (!quorumMet(counts, members)) return 'no-quorum';
    return 'failed';
  }
  return 'active';
}

export function createProposal(address, fields) {
  const author = keyOf(address);
  const id = String(Date.now());
  const proposal = {
    id,
    author,
    title: String(fields.title || '').trim(),
    body: String(fields.body || '').trim(),
    model: String(fields.model || '').trim(),
    run: String(fields.run || '').trim(),
    budget: String(fields.budget || '').trim(),
    form: String(fields.form || '').trim(),
    recipient: String(fields.recipient || '').trim(),
    amount: String(fields.amount || '').trim(),
    createdAt: Date.now(),
    votes: {},
    status: 'active',
    closed: false,
  };
  if (!proposal.title) return { error: 'title' };
  writeAll([proposal, ...readAll()]);
  return { proposal };
}

export function voteOn(id, address, choice) {
  if (!['for', 'against', 'abstain'].includes(choice)) return { error: 'vote' };
  const rows = readAll();
  const proposal = rows.find((row) => row.id === String(id));
  if (!proposal || proposal.closed || proposal.status === 'withdrawn' || proposal.status === 'executed') {
    return { error: 'closed' };
  }
  proposal.votes = { ...proposal.votes, [keyOf(address)]: choice };
  writeAll(rows);
  return { proposal };
}

export function withdrawProposal(id, address) {
  const rows = readAll();
  const proposal = rows.find((row) => row.id === String(id));
  if (!proposal || keyOf(address) !== proposal.author) return { error: 'author' };
  if (proposal.status === 'executed') return { error: 'closed' };
  proposal.status = 'withdrawn';
  proposal.closed = true;
  writeAll(rows);
  return { proposal };
}

export function deleteProposal(id, address) {
  const rows = readAll();
  const proposal = rows.find((row) => row.id === String(id));
  if (!proposal) return { error: 'closed' };
  const mine = keyOf(address) === proposal.author;
  if (!mine && !isFounder(address)) return { error: 'author' };
  writeAll(rows.filter((row) => row.id !== String(id)));
  return { ok: true };
}

export function executeProposal(id, address) {
  if (!isFounder(address)) return { error: 'execution' };
  const rows = readAll();
  const proposal = rows.find((row) => row.id === String(id));
  if (!proposal || proposal.status === 'withdrawn') return { error: 'closed' };
  proposal.status = 'executed';
  proposal.closed = true;
  proposal.executedAt = Date.now();
  writeAll(rows);
  return { proposal };
}
