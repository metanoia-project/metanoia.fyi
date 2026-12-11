import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import MemberGate, { useMember } from '../MemberGate.jsx';
import Nav from '../Nav.jsx';
import { isFounder } from '../dao.js';
import { ROLES } from '../roles.js';
import { createTask } from '../tasks.js';

function Form() {
  const { address } = useMember();
  const [values, setValues] = useState({ title: '', body: '', role: '', amount: '' });
  const [created, setCreated] = useState(null);
  const [error, setError] = useState('');

  if (!isFounder(address)) return <Navigate to="/tasks" replace />;
  if (created) return <Navigate to={`/tasks/${created}`} replace />;

  return (
    <main className="cabinet">
      <Nav />
      <form
        className="note-form"
        onSubmit={(event) => {
          event.preventDefault();
          const result = createTask(address, values);
          if (result.error) {
            setError(result.error);
            return;
          }
          setCreated(result.task.id);
        }}
      >
        <label className="auth-field">
          Title
          <input
            className="auth-input"
            name="title"
            required
            value={values.title}
            onChange={(event) => setValues((prev) => ({ ...prev, title: event.target.value }))}
          />
        </label>
        <label className="auth-field">
          Role
          <select
            className="auth-input"
            name="role"
            required
            value={values.role}
            onChange={(event) => setValues((prev) => ({ ...prev, role: event.target.value }))}
          >
            <option value="" />
            {ROLES.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>
        </label>
        <label className="auth-field">
          Amount USDC
          <input
            className="auth-input"
            name="amount"
            value={values.amount}
            onChange={(event) => setValues((prev) => ({ ...prev, amount: event.target.value }))}
          />
        </label>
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
        {error ? <p className="auth-error">{error}</p> : null}
        <button className="auth-primary" type="submit">
          Task
        </button>
      </form>
    </main>
  );
}

export default function TaskNew() {
  return (
    <MemberGate>
      <Form />
    </MemberGate>
  );
}
