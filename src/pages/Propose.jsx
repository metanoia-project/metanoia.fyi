import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import MemberGate, { useMember } from '../MemberGate.jsx';
import Nav from '../Nav.jsx';
import { createProposal } from '../dao.js';

const FIELDS = [
  ['title', 'Title', true],
  ['model', 'Model', false],
  ['run', 'Run', false],
  ['budget', 'Budget', false],
  ['form', 'Form', false],
  ['recipient', 'Recipient', false],
  ['amount', 'Amount USDC', false],
];

function Form() {
  const { address } = useMember();
  const [values, setValues] = useState({
    title: '',
    body: '',
    model: '',
    run: '',
    budget: '',
    form: '',
    recipient: '',
    amount: '',
  });
  const [created, setCreated] = useState(null);
  const [error, setError] = useState('');

  if (created) return <Navigate to={`/vote/${created}`} replace />;

  return (
    <main className="cabinet">
      <Nav />
      <form
        className="note-form"
        onSubmit={(event) => {
          event.preventDefault();
          const result = createProposal(address, values);
          if (result.error) {
            setError(result.error);
            return;
          }
          setCreated(result.proposal.id);
        }}
      >
        {FIELDS.map(([name, label, required]) => (
          <label key={name} className="auth-field">
            {label}
            <input
              className="auth-input"
              name={name}
              required={required}
              value={values[name]}
              onChange={(event) => {
                setValues((prev) => ({ ...prev, [name]: event.target.value }));
                setError('');
              }}
            />
          </label>
        ))}
        <label className="auth-field">
          Body
          <textarea
            className="note-input"
            name="body"
            rows={4}
            value={values.body}
            onChange={(event) => setValues((prev) => ({ ...prev, body: event.target.value }))}
          />
        </label>
        <p className="soon">Fee → Treasury · Bond held until after the vote · USDC</p>
        {error ? <p className="auth-error">{error}</p> : null}
        <button className="auth-primary" type="submit">
          Propose
        </button>
      </form>
    </main>
  );
}

export default function Propose() {
  return (
    <MemberGate action="make a proposal">
      <Form />
    </MemberGate>
  );
}
