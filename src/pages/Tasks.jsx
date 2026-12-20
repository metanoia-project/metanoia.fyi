// Task board: five contract-state columns of flat grey cards, plain page (the first, agreed look; notebook backing was tried and dropped, Timothy 2026-12-18).
// Columns are the contract states, buttons are the contract calls (docs/task-contract.md), via taskChain.js.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMember } from '../MemberGate.jsx';
import Nav from '../Nav.jsx';
import PixelText from '../PixelText.jsx';
import { listAllTasks, taskPay, taskTitle } from '../projects.js';
import { TaskState, accept, actionFor, assign, stakeOf, stateOf, submit } from '../taskChain.js';
import '../projects.css';

const COLS = [
  [TaskState.Locked, 'Backlog'],
  [TaskState.Open, 'Open'],
  [TaskState.Assigned, 'In progress'],
  [TaskState.Submitted, 'Review'],
  [TaskState.Accepted, 'Done'],
];
const LABEL = { assign: 'Assign', submit: 'Submit', accept: 'Accept' };

// Liquid-glass press: the card tilts toward the pointer and a highlight follows it.
function tilt(e) {
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width;
  const y = (e.clientY - r.top) / r.height;
  el.style.setProperty('--ry', `${((x - 0.5) * 6).toFixed(2)}deg`);
  el.style.setProperty('--rx', `${((0.5 - y) * 6).toFixed(2)}deg`);
  el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
  el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
}
function untilt(e) {
  ['--rx', '--ry'].forEach((k) => e.currentTarget.style.removeProperty(k));
}

function Task({ p, t, address, run }) {
  const act = actionFor(p, t, address);
  const [proof, setProof] = useState(null); // string while the proof field is open
  const go = () => {
    if (act.kind === 'assign') run(() => assign(p, t, address));
    else if (act.kind === 'accept') run(() => accept(p, t, address));
    else if (act.kind === 'submit') setProof('');
  };
  return (
    <article className="tk-card" onMouseMove={tilt} onMouseLeave={untilt}>
      <Link to={`/projects/${p.id}#task-${t.id}`} className="tk-name">
        <PixelText text={taskTitle(t.kind, p.object)} cell={2} />
      </Link>
      <span className="tk-line">
        <PixelText text={p.title} cell={1} />
      </span>
      <div className="tk-foot">
        <span>
          <PixelText text={`${taskPay(p, t)} USDC`} cell={1} />
        </span>
        {proof !== null ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run(() => submit(p, t, address, proof));
              setProof(null);
            }}
          >
            <input autoFocus placeholder="link" value={proof} onChange={(e) => setProof(e.target.value)} />
            <button type="submit">
              <PixelText text="Send" cell={1} />
            </button>
          </form>
        ) : act.kind && !act.blocked ? (
          <button type="button" onClick={go}>
            <PixelText text={LABEL[act.kind]} cell={1} />
            {act.kind === 'assign' ? <PixelText text={`stake ${stakeOf(p, t)}`} cell={1} /> : null}
          </button>
        ) : null}
      </div>
    </article>
  );
}

export default function Tasks() {
  const { address } = useMember();
  const [, bump] = useState(0);
  const [msg, setMsg] = useState('');

  const rows = listAllTasks().map((t) => ({ t, p: t.project, state: stateOf(t.project, t) }));
  const run = (action) => {
    const out = action();
    setMsg(out && out.error ? out.error : '');
    bump((n) => n + 1);
  };

  const page = (cols) =>
    cols.map(([state, label], i) => {
      const list = state === null ? [] : rows.filter((r) => r.state === state);
      return (
        <section key={label || `free${i}`} className="tk-col">
          {label ? (
            <h3>
              <PixelText text={label} cell={2} />
              <PixelText text={`/${String(list.length).padStart(2, '0')}`} cell={1} />
            </h3>
          ) : (
            <h3 aria-hidden="true" />
          )}
          {list.map((r) => (
            <Task key={r.t.id} p={r.p} t={r.t} address={address} run={run} />
          ))}
        </section>
      );
    });

  return (
    <main className="cabinet tk-page">
      <Nav />
      <div className="tk-cols" role="group" aria-label="Tasks">
        {page(COLS)}
      </div>
      {msg ? (
        <p className="tk-msg" role="status">
          {msg}
        </p>
      ) : null}
    </main>
  );
}
