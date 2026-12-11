import { useState } from 'react';
import MemberGate, { useMember } from '../MemberGate.jsx';
import Nav from '../Nav.jsx';
import { isFounder } from '../dao.js';
import { confirmRole, listRoles, revokeRole } from '../roles.js';

function Board() {
  const { address } = useMember();
  const [nonce, setNonce] = useState(0);
  const rows = listRoles();
  const founder = isFounder(address);
  void nonce;

  return (
    <main className="cabinet">
      <Nav />
      <ul className="proposal-list">
        {rows.map((row) => (
          <li key={row.address} className="proposal-row">
            <span>{row.role}</span>
            <span className="soon">{row.status}</span>
            {row.role === 'Manufacturer' ? (
              <span className="soon">
                {row.unitPrice} USDC · {row.minBatch}
              </span>
            ) : null}
            <span className="soon">{row.address}</span>
            {founder && row.status === 'pending' ? (
              <button
                className="join"
                type="button"
                onClick={() => {
                  confirmRole(address, row.address);
                  setNonce((n) => n + 1);
                }}
              >
                Confirm
              </button>
            ) : null}
            {founder && row.status === 'verified' ? (
              <button
                className="join"
                type="button"
                onClick={() => {
                  revokeRole(address, row.address);
                  setNonce((n) => n + 1);
                }}
              >
                Revoke
              </button>
            ) : null}
          </li>
        ))}
      </ul>
    </main>
  );
}

export default function Roles() {
  return (
    <MemberGate>
      <Board />
    </MemberGate>
  );
}
