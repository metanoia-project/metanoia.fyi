import { Link } from 'react-router-dom';
import MemberGate, { useMember } from '../MemberGate.jsx';
import Nav from '../Nav.jsx';
import { isFounder } from '../dao.js';
import { listTasks } from '../tasks.js';

function List() {
  const { address } = useMember();
  const rows = listTasks();

  return (
    <main className="cabinet">
      <Nav />
      {isFounder(address) ? (
        <Link className="join" to="/tasks/new">
          Task
        </Link>
      ) : null}
      <ul className="proposal-list">
        {rows.map((task) => (
          <li key={task.id}>
            <Link className="proposal-row" to={`/tasks/${task.id}`}>
              <span>{task.title}</span>
              <span className="soon">
                {task.role} · {task.status}
                {task.amount ? ` · ${task.amount} USDC` : ''}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

export default function Tasks() {
  return (
    <MemberGate>
      <List />
    </MemberGate>
  );
}
