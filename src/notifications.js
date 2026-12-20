import { isFounder, listProposals } from './dao.js';
import { getRole } from './roles.js';
import { listRuns } from './runs.js';
import { listTasks } from './tasks.js';
import { nickOf } from './world.js';

// Notifications are derived from what already exists (tasks, runs, votes,
// role, followers); nothing is stored for them. `action` marks the ones that
// wait for the member to do something.

// A member's nickname, or a short address when we don't know them.
function who(address) {
  const nick = nickOf(address);
  if (nick && nick !== 'unknown') return nick;
  const a = String(address || '');
  return `${a.slice(0, 6)}…${a.slice(-4)}`;
}

const CONFIRM_MS = 14 * 24 * 60 * 60 * 1000;

export function notificationsOf(address, followers = []) {
  if (!address) return [];
  const me = address.toLowerCase();
  const out = [];
  const role = getRole(me);

  if (role?.status === 'verified') {
    out.push({ key: 'role', at: role.verifiedAt, text: `Your role ${role.role} was confirmed`, to: '/settings' });
  } else if (role?.status === 'pending') {
    out.push({ key: 'role', at: role.requestedAt, text: `Your role ${role.role} is waiting for confirmation`, to: '/settings' });
  }

  for (const task of listTasks()) {
    const to = `/tasks/${task.id}`;
    if (task.assignee === me) {
      if (task.status === 'executed') {
        out.push({ key: `t-paid-${task.id}`, at: task.executedAt || task.createdAt, text: `Task “${task.title}” was accepted and paid`, to });
      } else if (task.status === 'assigned') {
        out.push({ key: `t-mine-${task.id}`, at: task.createdAt, text: `You are working on “${task.title}”`, to, action: 'Submit when done' });
      }
    } else if (task.author === me) {
      if (task.status === 'assigned') {
        out.push({ key: `t-taken-${task.id}`, at: task.createdAt, text: `${who(task.assignee)} took your task “${task.title}”`, to });
      } else if (task.status === 'done') {
        out.push({ key: `t-done-${task.id}`, at: task.createdAt, text: `“${task.title}” was submitted`, to, action: 'Review' });
      }
    } else if (task.status === 'open' && role?.status === 'verified' && role.role === task.role) {
      out.push({ key: `t-open-${task.id}`, at: task.createdAt, text: `New ${task.role} task: “${task.title}”`, to, action: 'Take it' });
    }
  }

  for (const run of listRuns()) {
    const to = `/projects/${run.id}`;
    const mine = (run.funders || []).find((f) => f.address === me);
    if (!mine) continue;
    if (run.status === 'done' && mine.status === 'locked') {
      out.push({
        key: `r-recv-${run.id}`,
        at: run.doneAt,
        text: `${run.model} is made. Confirm you received it`,
        to,
        action: `Confirm by ${new Date(run.doneAt + CONFIRM_MS).toLocaleDateString()}`,
      });
    } else if (run.status === 'cancelled') {
      out.push({ key: `r-cancel-${run.id}`, at: run.createdAt, text: `${run.model} was cancelled, your funds are refunded`, to });
    }
  }

  for (const proposal of listProposals()) {
    if (proposal.closed || proposal.status !== 'active') continue;
    if (proposal.votes?.[me]) continue;
    if (proposal.author === me && !isFounder(me)) continue;
    out.push({ key: `v-${proposal.id}`, at: proposal.createdAt, text: `Vote open: “${proposal.title}”`, to: `/vote/${proposal.id}`, action: 'Vote' });
  }

  for (const row of followers) {
    out.push({
      key: `f-${row.follower}`,
      at: Date.parse(row.created_at),
      text: `${who(row.follower)} followed you`,
      to: `/profile/${row.follower}`,
    });
  }

  return out.sort((a, b) => Boolean(b.action) - Boolean(a.action) || (b.at || 0) - (a.at || 0));
}
