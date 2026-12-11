import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import MemberGate, { useMember } from '../MemberGate.jsx';
import Nav from '../Nav.jsx';
import { isFounder } from '../dao.js';
import { hasVerifiedRole } from '../roles.js';
import { assignTask, completeTask, executeTask, getTask } from '../tasks.js';

function Card() {
  const { id } = useParams();
  const { address } = useMember();
  const [nonce, setNonce] = useState(0);
  const task = useMemo(() => getTask(id), [id, nonce]);

  if (!task) return <Navigate to="/tasks" replace />;

  const canAssign = task.status === 'open' && hasVerifiedRole(address, task.role);
  const canComplete = task.status === 'assigned' && address && address.toLowerCase() === task.assignee;
  const canExecute = isFounder(address) && task.status === 'done';

  return (
    <main className="cabinet">
      <Nav />
      <p className="soon">{task.status}</p>
      <h1 className="proposal-title">{task.title}</h1>
      {task.body ? <p className="note">{task.body}</p> : null}
      <dl className="proposal-meta">
        <div>
          <dt>Role</dt>
          <dd>{task.role}</dd>
        </div>
        {task.amount ? (
          <div>
            <dt>Amount</dt>
            <dd>{task.amount} USDC</dd>
          </div>
        ) : null}
        {task.assignee ? (
          <div>
            <dt>Assign</dt>
            <dd>{task.assignee}</dd>
          </div>
        ) : null}
      </dl>
      {canAssign ? (
        <button
          className="join"
          type="button"
          onClick={() => {
            assignTask(id, address);
            setNonce((n) => n + 1);
          }}
        >
          Assign
        </button>
      ) : null}
      {canComplete ? (
        <button
          className="join"
          type="button"
          onClick={() => {
            completeTask(id, address);
            setNonce((n) => n + 1);
          }}
        >
          Done
        </button>
      ) : null}
      {canExecute ? (
        <button
          className="join"
          type="button"
          onClick={() => {
            executeTask(id, address);
            setNonce((n) => n + 1);
          }}
        >
          Execution
        </button>
      ) : null}
      <Link className="join" to="/tasks">
        Tasks
      </Link>
    </main>
  );
}

export default function Task() {
  return (
    <MemberGate>
      <Card />
    </MemberGate>
  );
}
