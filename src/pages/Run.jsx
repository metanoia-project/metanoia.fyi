import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import MemberGate, { useMember } from '../MemberGate.jsx';
import Nav from '../Nav.jsx';
import { isFounder } from '../dao.js';
import { hasVerifiedRole } from '../roles.js';
import {
  acceptShortfall,
  assignDesigner,
  assignManufacturer,
  cancelRun,
  confirmSlice,
  disputeSlice,
  fundRun,
  fundedTotal,
  getRun,
  manufacturerDone,
  resolveDispute,
} from '../runs.js';

function Card() {
  const { id } = useParams();
  const { address } = useMember();
  const [nonce, setNonce] = useState(0);
  const [units, setUnits] = useState('1');
  const run = useMemo(() => getRun(id), [id, nonce]);
  const key = address ? address.toLowerCase() : '';

  if (!run) return <Navigate to="/projects" replace />;

  const mine = run.funders.find((row) => row.address === key);
  const got = fundedTotal(run);
  const short = run.kind === 'crowd' && got < run.runSize;
  const refresh = () => setNonce((n) => n + 1);

  return (
    <main className="cabinet">
      <Nav />
      <p className="soon">{run.kind}</p>
      <h1 className="proposal-title">{run.model}</h1>
      {run.body ? <p className="note">{run.body}</p> : null}
      <dl className="proposal-meta">
        <div>
          <dt>Unit</dt>
          <dd>{run.unitPrice} USDC</dd>
        </div>
        <div>
          <dt>Run</dt>
          <dd>
            {got}/{run.runSize}
          </dd>
        </div>
        {run.deadline ? (
          <div>
            <dt>Deadline</dt>
            <dd>{run.deadline}</dd>
          </div>
        ) : null}
        {run.designer ? (
          <div>
            <dt>Designer</dt>
            <dd>{run.designer}</dd>
          </div>
        ) : null}
        {run.manufacturer ? (
          <div>
            <dt>Manufacturer</dt>
            <dd>{run.manufacturer}</dd>
          </div>
        ) : null}
      </dl>
      <ul className="proposal-list">
        {run.funders.map((row) => (
          <li key={row.address} className="proposal-row">
            <span>
              {row.units} · {row.amount} USDC
            </span>
            <span className="soon">{row.status}</span>
            {isFounder(address) && row.status === 'dispute' ? (
              <>
                <button
                  className="join"
                  type="button"
                  onClick={() => {
                    resolveDispute(id, row.address, address, true);
                    refresh();
                  }}
                >
                  Release
                </button>
                <button
                  className="join"
                  type="button"
                  onClick={() => {
                    resolveDispute(id, row.address, address, false);
                    refresh();
                  }}
                >
                  Refund
                </button>
              </>
            ) : null}
          </li>
        ))}
      </ul>
      {run.status !== 'cancelled' && run.status !== 'done' ? (
        <form
          className="note-form"
          onSubmit={(event) => {
            event.preventDefault();
            fundRun(id, address, units);
            refresh();
          }}
        >
          <label className="auth-field">
            Units
            <input
              className="auth-input"
              type="number"
              min="1"
              value={units}
              onChange={(event) => setUnits(event.target.value)}
            />
          </label>
          <button className="auth-primary" type="submit">
            Escrow
          </button>
        </form>
      ) : null}
      {!run.designer && hasVerifiedRole(address, 'Designer') ? (
        <button
          className="join"
          type="button"
          onClick={() => {
            assignDesigner(id, address);
            refresh();
          }}
        >
          Assign Designer
        </button>
      ) : null}
      {!run.manufacturer && hasVerifiedRole(address, 'Manufacturer') ? (
        <button
          className="join"
          type="button"
          onClick={() => {
            assignManufacturer(id, address);
            refresh();
          }}
        >
          Assign Manufacturer
        </button>
      ) : null}
      {short && (key === run.designer || key === run.manufacturer) ? (
        <button
          className="join"
          type="button"
          onClick={() => {
            acceptShortfall(id, address);
            refresh();
          }}
        >
          Accept
        </button>
      ) : null}
      {key === run.manufacturer && run.status !== 'done' && run.status !== 'cancelled' ? (
        <button
          className="join"
          type="button"
          onClick={() => {
            manufacturerDone(id, address);
            refresh();
          }}
        >
          Done
        </button>
      ) : null}
      {run.doneAt && mine?.status === 'locked' ? (
        <>
          <button
            className="join"
            type="button"
            onClick={() => {
              confirmSlice(id, address);
              refresh();
            }}
          >
            Confirm
          </button>
          <button
            className="join"
            type="button"
            onClick={() => {
              disputeSlice(id, address);
              refresh();
            }}
          >
            Dispute
          </button>
        </>
      ) : null}
      {run.status !== 'cancelled' &&
      (isFounder(address) || key === run.designer || key === run.manufacturer) ? (
        <button
          className="join"
          type="button"
          onClick={() => {
            cancelRun(id, address);
            refresh();
          }}
        >
          Cancel
        </button>
      ) : null}
      <p className="soon">{run.status} · escrow USDC</p>
      <Link className="join" to="/projects">
        Runs
      </Link>
    </main>
  );
}

export default function Run() {
  return (
    <MemberGate>
      <Card />
    </MemberGate>
  );
}
