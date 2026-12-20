import { Link } from 'react-router-dom';
import { listProposals } from './dao.js';
import { fundedTotal, listRuns } from './runs.js';
import { listTasks } from './tasks.js';

// What a member takes part in: projects (runs) they fund, design, make or
// started, tasks they took or set, and proposals they voted on.

const RUN_STATUS = { open: 'Funding', done: 'Done', cancelled: 'Cancelled' };
const TASK_STATUS = { open: 'Open', assigned: 'In progress', done: 'Submitted', executed: 'Paid' };
const VOTE = { for: 'For', against: 'Against', abstain: 'Abstain' };

export function activityOf(owner) {
  if (!owner) return { rows: [], projects: 0, tasks: 0 };
  const me = owner.toLowerCase();
  const rows = [];

  for (const run of listRuns()) {
    const funder = (run.funders || []).find((f) => f.address === me);
    const part = funder
      ? `${funder.units} unit${Number(funder.units) === 1 ? '' : 's'}`
      : run.designer === me
        ? 'Designer'
        : run.manufacturer === me
          ? 'Manufacturer'
          : run.author === me
            ? 'Started'
            : null;
    if (!part) continue;
    rows.push({
      key: `run-${run.id}`,
      kind: 'Project',
      to: `/projects/${run.id}`,
      title: run.model,
      detail: `${part} · ${fundedTotal(run)}/${run.runSize} funded`,
      status: RUN_STATUS[run.status] || run.status,
      at: run.createdAt,
    });
  }
  const projects = rows.length;

  for (const task of listTasks()) {
    const part = task.assignee === me ? 'Taken' : task.author === me ? 'Set' : null;
    if (!part) continue;
    rows.push({
      key: `task-${task.id}`,
      kind: 'Task',
      to: `/tasks/${task.id}`,
      title: task.title,
      detail: `${part} · ${task.role}${task.amount ? ` · ${task.amount}` : ''}`,
      status: TASK_STATUS[task.status] || task.status,
      at: task.createdAt,
    });
  }
  const tasks = rows.length - projects;

  for (const proposal of listProposals()) {
    const choice = proposal.votes?.[me];
    if (!choice) continue;
    rows.push({
      key: `vote-${proposal.id}`,
      kind: 'Vote',
      to: `/vote/${proposal.id}`,
      title: proposal.title,
      detail: VOTE[choice] || choice,
      status: proposal.closed ? 'Closed' : 'Open',
      at: proposal.createdAt,
    });
  }

  rows.sort((a, b) => (b.at || 0) - (a.at || 0));
  return { rows, projects, tasks };
}

export default function ProfileActivity({ rows }) {
  if (!rows.length) return <p className="profile-empty">Nothing yet.</p>;
  return (
    <ul className="profile-activity">
      {rows.map((row) => (
        <li key={row.key}>
          <Link to={row.to}>
            <span className="profile-activity-kind">{row.kind}</span>
            <span className="profile-activity-title">{row.title}</span>
            <span className="profile-activity-detail">{row.detail}</span>
            <span className="profile-activity-status">{row.status}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
