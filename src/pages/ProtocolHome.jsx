// Protocol overview: how decisions are made and where to go (plan: protocol-pages.md).
import { Link } from 'react-router-dom';
import ProtocolShell from '../ProtocolShell.jsx';
import { listProposals } from '../dao.js';
import { HANDOVER_MEMBERS, PROPOSAL_SUPPORT, VOTE_BASE, VOTE_RATIO } from '../protocol.js';
import { balance, ledger } from '../treasury.js';
import { listProfiles } from '../username.js';
import { loadWorld } from '../world.js';
import '../projects.css';

function memberCount() {
  const ids = new Set(loadWorld().inhabitants.map((p) => p.id));
  for (const p of listProfiles()) if (p.username) ids.add(p.address);
  return ids.size;
}

export default function ProtocolHome() {
  const members = memberCount();
  const open = listProposals().filter((p) => !p.status || p.status === 'open').length;
  const rows = [
    ['Voting', '/vote', String(open), `Proposals need ${PROPOSAL_SUPPORT} people to start`],
    ['Treasury', '/treasury', `${balance(ledger()).toFixed(0)} USDC`, 'Fees, surplus and lost stakes'],
    ['Members', '/members', String(members), `Power moves to members at ${HANDOVER_MEMBERS}`],
    ['Roles', '/roles', '', 'Who can do which tasks'],
  ];
  return (
    <ProtocolShell
      title="Protocol"
      lead="Metanoia is a protocol for a brand. It starts from one point, a yo-yo, and as it grows it becomes governed by the people who make, buy and use it."
    >
      <section className="pr-text">
        <h2 className="pr-h2">How it works</h2>
        <ol>
          <li>Anyone can start a project: a prototype first, then a production run. Work is split into tasks, and people take tasks with a stake.</li>
          <li>Every unit made is an NFT, a claim on a real item. Units can be resold on the Market.</li>
          <li>{`1% of every sale goes to the treasury, which belongs to all members.`}</li>
          <li>{`Decisions are made by vote. To vote you need a passport and ${VOTE_BASE} USDC spent in Metanoia. The more you spend, the more votes you get, but each next vote costs ${VOTE_RATIO} times more, so nobody can buy control.`}</li>
          <li>{`Until there are ${HANDOVER_MEMBERS} members the founder decides, then power moves to member voting.`}</li>
        </ol>
        <h2 className="pr-h2">No limits</h2>
        <p>
          A yo-yo is only the starting point. The same rules fit any product and any maker, so the brand has no boundary except what its members choose to build. More in the{' '}
          <Link to="/docs">Whitepaper</Link>.
        </p>
      </section>
      <ul className="pr-cards">
        {rows.map(([name, to, n, note]) => (
          <li key={name}>
            <Link to={to} className="pr-card">
              <strong>{name}</strong>
              <b>{n}</b>
              <span>{note}</span>
            </Link>
          </li>
        ))}
      </ul>
    </ProtocolShell>
  );
}
