// Members: everyone with a profile, what they spent in the protocol and how many votes that gives (protocol.js).
import { Link } from 'react-router-dom';
import ProtocolShell from '../ProtocolShell.jsx';
import { HANDOVER_MEMBERS, spendForVotes, spentBy, votesFor } from '../protocol.js';
import { listProfiles } from '../username.js';
import { loadWorld } from '../world.js';
import '../projects.css';

function people() {
  const world = loadWorld().inhabitants;
  const seen = new Set(world.map((p) => p.id));
  const extra = listProfiles()
    .filter((p) => p.username && !seen.has(p.address))
    .map((p) => ({ id: p.address, nick: p.username }));
  return [...world, ...extra].map((p) => {
    const spent = spentBy(p.id);
    return { id: p.id, nick: p.nick || p.id.slice(0, 8), spent, votes: votesFor(spent) };
  });
}

export default function Members() {
  const rows = people().sort((a, b) => b.votes - a.votes || b.spent - a.spent);
  return (
    <ProtocolShell title="Members" lead={`${rows.length} of ${HANDOVER_MEMBERS} members. At ${HANDOVER_MEMBERS} the founder hands power to member voting. Votes come from what you spent in Metanoia.`}>
      <table className="pr-table">
        <thead>
          <tr>
            <th>Member</th>
            <th>Votes</th>
            <th>Spent</th>
            <th>Next vote at</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>
                <Link to={`/profile/${r.id}`}>{r.nick}</Link>
              </td>
              <td>{r.votes}</td>
              <td>{r.spent.toFixed(2)} USDC</td>
              <td>{spendForVotes(r.votes + 1).toFixed(0)} USDC</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ProtocolShell>
  );
}
