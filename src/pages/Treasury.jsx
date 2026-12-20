// Treasury: what came in from projects, what went out as grants, and grant requests waiting.
// Money is derived from the projects store for now (docs/protocol.md).
import { useState } from 'react';
import { Link } from 'react-router-dom';
import MemberGate, { useMember } from '../MemberGate.jsx';
import ProtocolShell from '../ProtocolShell.jsx';
import { isFounder } from '../dao.js';
import { approveGrant, budget } from '../projects.js';
import { balance, ledger, pendingGrants } from '../treasury.js';
import '../projects.css';

const when = (t) => new Date(t).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' });
const sign = (n) => `${n > 0 ? '+' : ''}${n.toFixed(2)} USDC`;

function Board() {
  const { address } = useMember();
  const [, bump] = useState(0);
  const [error, setError] = useState('');
  const rows = ledger();
  const pending = pendingGrants();
  const signer = isFounder(address);

  return (
    <ProtocolShell
      title="Treasury"
      lead="Money that belongs to everyone: 1% of every sale, surplus of runs and stakes lost on missed deadlines. Until power moves to members, the founder spends it."
      action={
        <Link to="/vote" className="pr-link">
          Voting &gt;
        </Link>
      }
    >
      <p className="pr-balance">
        <span>Balance</span>
        <strong>{balance(rows).toFixed(2)} USDC</strong>
      </p>
      <table className="pr-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Kind</th>
            <th>Project</th>
            <th className="pr-num">Amount</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={4}>No movements yet</td>
            </tr>
          ) : (
            rows.map((r) => (
              <tr key={r.id}>
                <td>{when(r.at)}</td>
                <td>{r.kind}</td>
                <td>
                  <Link to={r.project.id ? `/projects/${r.project.id}` : '/market'}>{r.project.title}</Link>
                </td>
                <td className="pr-num">{sign(r.amount)}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {pending.length ? (
        <>
          <h2 className="pr-h2">Grant requests</h2>
          <table className="pr-table">
            <tbody>
              {pending.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link to={`/projects/${p.id}`}>{p.title}</Link>
                  </td>
                  <td>{budget(p).total} USDC</td>
                  <td>10% of future runs, half to treasury</td>
                  <td className="pr-num">
                    {signer ? (
                      <button
                        type="button"
                        className="pr-btn"
                        onClick={() => {
                          const out = approveGrant(p.id, address);
                          if (out.error) setError(out.error);
                          else bump((n) => n + 1);
                        }}
                      >
                        Approve
                      </button>
                    ) : (
                      <span>Needs a vote</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : null}
      {error ? <p className="auth-error">{error}</p> : null}
    </ProtocolShell>
  );
}

export default function Treasury() {
  return (
    <MemberGate>
      <Board />
    </MemberGate>
  );
}
