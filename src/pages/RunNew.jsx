import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import MemberGate, { useMember } from '../MemberGate.jsx';
import Nav from '../Nav.jsx';
import { SIGNATURE_MIN, createRun } from '../runs.js';

function Form() {
  const { address } = useMember();
  const [kind, setKind] = useState('signature');
  const [values, setValues] = useState({
    model: '',
    body: '',
    unitPrice: '',
    runSize: String(SIGNATURE_MIN),
    deadline: '',
  });
  const [created, setCreated] = useState(null);
  const [error, setError] = useState('');

  if (created) return <Navigate to={`/projects/${created}`} replace />;

  return (
    <main className="cabinet">
      <Nav />
      <form
        className="note-form"
        onSubmit={(event) => {
          event.preventDefault();
          const result = createRun(address, { ...values, kind });
          if (result.error) {
            setError(result.error);
            return;
          }
          setCreated(result.run.id);
        }}
      >
        <div className="vote-row">
          <button
            className={kind === 'signature' ? 'auth-primary' : 'auth-secondary'}
            type="button"
            onClick={() => setKind('signature')}
          >
            Signature
          </button>
          <button
            className={kind === 'crowd' ? 'auth-primary' : 'auth-secondary'}
            type="button"
            onClick={() => setKind('crowd')}
          >
            Crowd
          </button>
        </div>
        <label className="auth-field">
          Model
          <input
            className="auth-input"
            required
            value={values.model}
            onChange={(event) => setValues((prev) => ({ ...prev, model: event.target.value }))}
          />
        </label>
        <label className="auth-field">
          Unit USDC
          <input
            className="auth-input"
            required
            value={values.unitPrice}
            onChange={(event) => setValues((prev) => ({ ...prev, unitPrice: event.target.value }))}
          />
        </label>
        <label className="auth-field">
          Run
          <input
            className="auth-input"
            type="number"
            min={kind === 'signature' ? SIGNATURE_MIN : 1}
            required
            value={values.runSize}
            onChange={(event) => setValues((prev) => ({ ...prev, runSize: event.target.value }))}
          />
        </label>
        {kind === 'crowd' ? (
          <label className="auth-field">
            Deadline
            <input
              className="auth-input"
              type="date"
              required
              value={values.deadline}
              onChange={(event) => setValues((prev) => ({ ...prev, deadline: event.target.value }))}
            />
          </label>
        ) : null}
        <label className="auth-field">
          Body
          <textarea
            className="note-input"
            rows={4}
            value={values.body}
            onChange={(event) => setValues((prev) => ({ ...prev, body: event.target.value }))}
          />
        </label>
        {error ? <p className="auth-error">{error}</p> : null}
        <button className="auth-primary" type="submit">
          Run
        </button>
      </form>
    </main>
  );
}

export default function RunNew() {
  return (
    <MemberGate>
      <Form />
    </MemberGate>
  );
}
