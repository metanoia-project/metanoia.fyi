import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import MemberGate, { useMember } from '../MemberGate.jsx';
import Nav from '../Nav.jsx';
import { getRole, requestRole, ROLES } from '../roles.js';

function Picker() {
  const { address } = useMember();
  const [record, setRecord] = useState(() => getRole(address));
  const [pick, setPick] = useState(record?.role || '');
  const [unitPrice, setUnitPrice] = useState('');
  const [minBatch, setMinBatch] = useState('');

  if (record) return <Navigate to="/" replace />;

  return (
    <main className="cabinet">
      <Nav />
      <p className="soon">role</p>
      <form
        className="note-form"
        onSubmit={(event) => {
          event.preventDefault();
          const result = requestRole(address, pick, { unitPrice, minBatch });
          if (result.record) setRecord(result.record);
        }}
      >
        <div className="auth-social">
          {ROLES.map((role) => (
            <button
              key={role}
              className={pick === role ? 'auth-primary' : 'auth-secondary'}
              type="button"
              onClick={() => setPick(role)}
            >
              {role}
            </button>
          ))}
        </div>
        {pick === 'Manufacturer' ? (
          <>
            <label className="auth-field">
              Unit USDC
              <input
                className="auth-input"
                required
                value={unitPrice}
                onChange={(event) => setUnitPrice(event.target.value)}
              />
            </label>
            <label className="auth-field">
              Run
              <input
                className="auth-input"
                type="number"
                min="1"
                required
                value={minBatch}
                onChange={(event) => setMinBatch(event.target.value)}
              />
            </label>
          </>
        ) : null}
        <button className="join" type="submit" disabled={!pick}>
          Role
        </button>
      </form>
    </main>
  );
}

export default function Role() {
  return (
    <MemberGate action="pick a role">
      <Picker />
    </MemberGate>
  );
}
