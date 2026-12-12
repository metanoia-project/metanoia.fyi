import { Link } from 'react-router-dom';
import MemberGate, { useMember } from '../MemberGate.jsx';
import Nav from '../Nav.jsx';
import { listProposals, statusOf, tally } from '../dao.js';

function List() {
  const { members } = useMember();
  const rows = listProposals();

  return (
    <main className="cabinet">
      <Nav />
      <ul className="proposal-list">
        {rows.map((proposal) => {
          const counts = tally(proposal);
          const status = statusOf(proposal, members);
          return (
            <li key={proposal.id}>
              <Link className="proposal-row" to={`/proposals/${proposal.id}`}>
                <span>{proposal.title}</span>
                <span className="soon">
                  {status} · For {counts.for} · Against {counts.against}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
}

export default function Proposals() {
  return (
    <MemberGate>
      <List />
    </MemberGate>
  );
}
