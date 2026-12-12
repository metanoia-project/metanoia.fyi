import { Link } from 'react-router-dom';
import MemberGate from '../MemberGate.jsx';
import Nav from '../Nav.jsx';
import { fundedTotal, listRuns } from '../runs.js';

function List() {
  const rows = listRuns();

  return (
    <main className="cabinet">
      <Nav />
      <Link className="join" to="/projects/new">
        Run
      </Link>
      <ul className="proposal-list">
        {rows.map((run) => (
          <li key={run.id}>
            <Link className="proposal-row" to={`/projects/${run.id}`}>
              <span>{run.model}</span>
              <span className="soon">
                {run.kind} · {fundedTotal(run)}/{run.runSize} · {run.unitPrice} USDC
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

export default function Runs() {
  return (
    <MemberGate>
      <List />
    </MemberGate>
  );
}
