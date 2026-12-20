// Old flat "task" shape, read from the tasks inside projects (docs/projects.md).
// Kept so the room computer, profile activity and notifications keep working.
import { listProjects, taskPay, taskTitle } from './projects.js';

function statusOf(t) {
  if (t.status === 'accepted') return 'executed';
  const live = t.takers.filter((s) => s.status !== 'failed');
  if (live.some((s) => s.status === 'submitted')) return 'done';
  if (live.length) return 'assigned';
  return 'open';
}

export function listTasks() {
  const out = [];
  for (const p of listProjects()) {
    for (const t of p.tasks) {
      const s = t.takers.find((row) => row.status !== 'failed');
      const accepted = t.takers.filter((row) => row.acceptedAt).map((row) => row.acceptedAt);
      out.push({
        id: t.id,
        projectId: p.id,
        title: `${taskTitle(t.kind, p.object)} · ${p.title}`,
        role: t.role || 'Any member',
        amount: String(taskPay(p, t) || ''),
        author: p.author,
        assignee: s ? s.address : null,
        status: statusOf(t),
        createdAt: p.createdAt,
        executedAt: accepted.length ? Math.max(...accepted) : null,
      });
    }
  }
  return out;
}
