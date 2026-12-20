// One project: stage, description, money, tasks, buyers. Logic: docs/projects.md.
import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { SignInLink, useMember } from '../MemberGate.jsx';
import Nav from '../Nav.jsx';
import PixelMat from '../PixelMat.jsx';
import PixelText from '../PixelText.jsx';
import { isFounder } from '../dao.js';
import {
  CONFIRM_MS,
  OBJECTS,
  REGIONS,
  TASK_KINDS,
  startLabel,
  acceptTask,
  approveGrant,
  budget,
  canArchive,
  canDelete,
  canTake,
  cancelProject,
  confirmReceipt,
  deleteProject,
  disputeReceipt,
  getProject,
  isLate,
  isUnlocked,
  listProjects,
  lockBudget,
  preorder,
  reopenTask,
  reputation,
  resolveDispute,
  royalties,
  shippingFor,
  stageLabel,
  submitTask,
  takeTask,
  toggleArchive,
  taskPay,
  taskTitle,
  toggleInterest,
  unitPrice,
  unitsTaken,
} from '../projects.js';
import YoyoView from '../YoyoView.jsx';
import TshirtView from '../TshirtView.jsx';
import '../projects.css';

const short = (a) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : '');

function Who({ address }) {
  const rep = reputation(address);
  return (
    <span title={address}>
      {short(address)}{' '}
      <span className="pj-dim">
        ({rep.done} done{rep.failed ? `, ${rep.failed} missed` : ''})
      </span>
    </span>
  );
}

function TaskCard({ i, p, t, me, address, canAct, run }) {
  const [note, setNote] = useState('');
  const why = canTake(p, t, address);
  const pay = taskPay(p, t);
  const mine = t.takers.find((s) => s.address === me && s.status === 'taken');
  const author = p.author === me;
  return (
    <li className={`pj-note pj-note-${i % 4} is-${t.status === 'open' && !isUnlocked(p, t) ? 'locked' : t.status}`} id={`task-${t.id}`}>
      <i className="pj-pin" />
      <p className="pj-note-title">{taskTitle(t.kind, p.object)}</p>
      <p>{t.role || 'Any member'}</p>
      <p className="pj-note-pay">
        {pay} USDC{t.seats > 1 ? ` · ${t.seats} people` : ''}
      </p>
      <p className="pj-note-meta">
        {t.days} days · stake 10%{t.kind === 'production' ? ' · 30% now, 70% on receipt' : ''}
      </p>
      <p className="pj-note-status">{t.status === 'open' && !isUnlocked(p, t) ? 'Locked' : t.status === 'accepted' ? '✔ Done' : t.status === 'taken' ? 'In work' : 'Open'}</p>
      {t.invite ? <p className="pj-dim">Invite for {short(t.invite)}</p> : null}
      {t.takers.length ? (
        <ul className="pj-takers">
          {t.takers.map((s) => (
            <li key={`${s.address}-${s.takenAt}`}>
              <Who address={s.address} /> · {s.status}
              {s.note ? <p className="note">{s.note}</p> : null}
              {author && s.status === 'submitted' ? (
                <button className="pj-btn" type="button" onClick={() => run(() => acceptTask(p.id, t.id, address, s.address))}>
                  Accept
                </button>
              ) : null}
              {(author || isFounder(address)) && isLate(t, s) ? (
                <button className="pj-btn" type="button" onClick={() => run(() => reopenTask(p.id, t.id, address, s.address))}>
                  Missed deadline: take stake, reopen
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {t.status !== 'accepted' && isUnlocked(p, t) && !mine ? (
        canAct ? (
          why ? (
            why !== 'Taken' && why !== 'Already yours' ? <p className="pj-dim">{why}</p> : null
          ) : (
            <button className="pj-btn" type="button" onClick={() => run(() => takeTask(p.id, t.id, address))}>
              Take · lock {Math.round((pay / t.seats) * 10) / 100} USDC stake
            </button>
          )
        ) : (
          <SignInLink>Sign in to take this task</SignInLink>
        )
      ) : null}
      {mine ? (
        <div className="pj-task-fields">
          <textarea
            className="note-input"
            rows={2}
            placeholder={t.kind === 'test' ? 'Your review of the sample' : 'Link to the result, comment'}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <button className="pj-btn" type="button" onClick={() => run(() => submitTask(p.id, t.id, address, note))}>
            Submit
          </button>
          <p className="pj-dim">By submitting you hand all rights to the result to the project author once paid.</p>
        </div>
      ) : null}
    </li>
  );
}

function Preorder({ p, address, run }) {
  const [units, setUnits] = useState('1');
  const [size, setSize] = useState(p.sizes[0] || '');
  const [region, setRegion] = useState('EU');
  const price = unitPrice(p);
  const each = price + shippingFor(p, region);
  return (
    <form
      className="pj-actions"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => preorder(p.id, address, { units, size, region }));
      }}
    >
      <div className="pj-task-fields">
        <input className="auth-input" type="number" min="1" value={units} onChange={(e) => setUnits(e.target.value)} />
        {p.sizes.length ? (
          <select className="auth-input" value={size} onChange={(e) => setSize(e.target.value)}>
            {p.sizes.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        ) : null}
        <select className="auth-input" value={region} onChange={(e) => setRegion(e.target.value)}>
          {REGIONS.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </div>
      <button className="pj-btn pj-go" type="submit">
        Pre-order · {(each * (Number(units) || 0)).toFixed(2)} USDC
      </button>
      <p className="pj-dim">Each unit is an NFT: your claim on the real thing. Full refund if the minimum is not reached.</p>
    </form>
  );
}

function Card() {
  const { id } = useParams();
  const { address, canAct } = useMember();
  const [nonce, setNonce] = useState(0);
  const [error, setError] = useState('');
  const [gone, setGone] = useState(false);
  const p = useMemo(() => getProject(id), [id, nonce]);
  const me = address ? address.toLowerCase() : '';

  if (!p || gone) return <Navigate to="/projects" replace />;

  const run = (fn) => {
    const out = fn();
    setError(out?.error || '');
    setNonce((n) => n + 1);
  };
  const b = budget(p);
  const all = listProjects();
  const proto = p.prototypeId ? all.find((row) => row.id === p.prototypeId) : null;
  const remix = p.remixOf ? all.find((row) => row.id === p.remixOf) : null;
  const author = p.author === me;
  const testReviews = p.type === 'run' && proto ? proto.tasks.filter((t) => t.kind === 'test').flatMap((t) => t.takers.filter((s) => s.note)) : [];
  const myBuys = p.buyers.filter((row) => row.address === me);
  const closed = ['done', 'cancelled', 'failed', 'delivered'].includes(p.status);

  const kindLine = `${p.type === 'prototype' ? 'Prototype' : p.funding === 'crowd' ? 'Production run · Crowd' : 'Production run'} · ${OBJECTS[p.object].label}`;
  const chain = p.tasks.filter((t) => !TASK_KINDS[t.kind]?.parallel);
  const stages = [
    ...(p.type === 'run' && p.funding === 'crowd' ? [{ name: 'Funding', done: p.status !== 'funding', cur: p.status === 'funding' }] : []),
    ...chain.map((t) => ({ name: taskTitle(t.kind, p.object), done: t.status === 'accepted' })),
    { name: p.type === 'prototype' ? 'Ready' : 'Delivered', done: ['done', 'delivered'].includes(p.status) },
  ];
  if (p.status === 'active') {
    const next = stages.find((s) => !s.done);
    if (next) next.cur = true;
  }
  const specs = Object.entries(p.specs || {}).filter(([key]) => !key.startsWith('colour'));

  return (
    <main className="cabinet pj-ix pj-page pj-ni">
      <Nav />
      <PixelMat>
      <header className="pj-ix-head">
        <div>
          <h1 className="pj-ix-title" data-nogrid>
            <PixelText text={p.title} cell={4} />
          </h1>
          <p className="pj-k pj-sub" data-nogrid>{kindLine}</p>
        </div>
        <div className="pj-titleside" data-nogrid>
          <span className="pj-chip">{stageLabel(p)}</span>
          <p className="pj-k">Author</p>
          <Who address={p.author} />
          <p className="pj-k">{new Date(p.createdAt).toLocaleDateString()}</p>
        </div>
      </header>
      <article className="pj-sheet">

        <div className="pj-grid">
          <section className="pj-drawing">
            {p.object === 'yoyo' ? <YoyoView specs={p.specs || {}} /> : null}
            {p.object === 'tshirt' ? <TshirtView specs={p.specs || {}} /> : null}
            <dl className="pj-cells">
              {specs.map(([key, value]) => (
                <div key={key}>
                  <dt>{OBJECTS[p.object].specs.find(([k]) => k === key)?.[1] || key}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
              {p.type === 'prototype' ? (
                <div>
                  <dt>Samples</dt>
                  <dd>{p.samples} · NFT each</dd>
                </div>
              ) : null}
            </dl>
            {p.body ? <p className="pj-body">{p.body}</p> : null}
          </section>

          <aside className="pj-side">
            <div>
              <p className="pj-k">Stage</p>
              <ol className="pj-stages">
                {stages.map((s) => (
                  <li key={s.name} className={s.cur ? 'cur' : s.done ? 'done' : ''}>
                    <i />
                    {s.name}
                  </li>
                ))}
              </ol>
            </div>
            <div>
              <p className="pj-k">{p.status === 'idea' || p.status === 'grant' ? 'Budget' : 'Budget locked'}</p>
              <p className="pj-big">{b.total} USDC</p>
              <p className="pj-k">
                {b.tasks} tasks + {b.fee} treasury{p.pot ? ` · ${p.pot} lost stakes` : ''}
              </p>
            </div>
            {p.type === 'run' ? (
              <>
                <div>
                  <p className="pj-k">Price per unit</p>
                  <p className="pj-big">{unitPrice(p, all)} USDC</p>
                  <p className="pj-k">
                    + shipping {REGIONS.map((r) => `${r} ${shippingFor(p, r)}`).join(' · ')}
                    {royalties(p, all).map((r) => ` · ${r.share * 100}% ${r.why === 'grant' ? 'treasury' : r.why === 'remix' ? 'original' : 'prototype author'}`)}
                  </p>
                </div>
                <div>
                  <p className="pj-k">Run</p>
                  <div className="pj-meter">
                    <span style={{ width: `${Math.min(100, (unitsTaken(p) / p.max) * 100)}%` }} />
                  </div>
                  <p className="pj-k">
                    {unitsTaken(p)} of {p.min}
                    {p.max !== p.min ? `–${p.max}` : ''} units{p.deadline ? ` · until ${p.deadline}` : ''}
                  </p>
                </div>
              </>
            ) : null}
            {p.start ? (
              <div>
                <p className="pj-k">Started from</p>
                <p>
                  {startLabel(p.start, p.object)}
                  {p.upload ? ` · ${p.upload.name}` : ''}
                </p>
              </div>
            ) : null}
            {remix ? (
              <div>
                <p className="pj-k">Remix of</p>
                <Link to={`/projects/${remix.id}`}>{remix.title}</Link> · 5% to its author
              </div>
            ) : null}
            {proto ? (
              <div>
                <p className="pj-k">Prototype</p>
                <Link to={`/projects/${proto.id}`}>{proto.title}</Link>
              </div>
            ) : null}

            {p.status === 'idea' ? (
              <div className="pj-actions">
                <p>
                  {p.interest.length} want this.{author ? ' Lock the budget to start.' : ''}
                </p>
                {canAct ? (
                  <button className="pj-btn" type="button" onClick={() => run(() => toggleInterest(p.id, address))}>
                    {p.interest.includes(me) ? 'Not anymore' : 'Want this'}
                  </button>
                ) : (
                  <SignInLink>Sign in to say you want this</SignInLink>
                )}
                {author ? (
                  <button className="pj-btn pj-go" type="button" onClick={() => run(() => lockBudget(p.id, address))}>
                    Lock budget and start
                  </button>
                ) : null}
              </div>
            ) : null}
            {p.status === 'grant' ? (
              <div className="pj-actions">
                <p>Waiting for the treasury to pay for this prototype.</p>
                {isFounder(address) ? (
                  <button className="pj-btn pj-go" type="button" onClick={() => run(() => approveGrant(p.id, address))}>
                    Approve grant
                  </button>
                ) : null}
              </div>
            ) : null}
            {p.status === 'funding' ? (
              canAct ? (
                <Preorder p={p} address={address} run={run} />
              ) : (
                <SignInLink>Sign in to pre-order</SignInLink>
              )
            ) : null}
            {p.status === 'delivered' && myBuys.some((row) => row.status === 'locked') ? (
              <div className="pj-actions">
                <p>Got it? Confirm by {new Date(p.deliveredAt + CONFIRM_MS).toLocaleDateString()}, after that it counts as received.</p>
                <button className="pj-btn pj-go" type="button" onClick={() => run(() => confirmReceipt(p.id, address))}>
                  Received
                </button>
                <button className="pj-btn" type="button" onClick={() => run(() => disputeReceipt(p.id, address))}>
                  Problem
                </button>
              </div>
            ) : null}
            {p.nfts?.length ? (
              <div className="pj-actions">
                <p className="pj-k">NFT</p>
                {p.nfts.map((n) => (
                  <p key={n.name}>{n.name}</p>
                ))}
                <Link className="pj-btn pj-go" to="/projects/new">
                  Start a production run
                </Link>
              </div>
            ) : null}
            {p.market ? (
              <p className="pj-k">
                On Marketplace: {p.market.author} author units{p.market.leftover ? `, ${p.market.leftover} left over` : ''}
              </p>
            ) : null}
            {p.treasurySurplus ? <p className="pj-k">Surplus to treasury: {p.treasurySurplus} USDC</p> : null}
          </aside>
        </div>

        {testReviews.length ? (
          <section className="pj-strip">
            <p className="pj-k">Test of the sample</p>
            {testReviews.map((s) => (
              <p key={s.address}>
                “{s.note}” · {short(s.address)}
              </p>
            ))}
          </section>
        ) : null}

        <section className="pj-board">
          <h2 className="pj-h2">Task board</h2>
          <ul className="pj-notes">
            {p.tasks.map((t, i) => (
              <TaskCard key={t.id} i={i} p={p} t={t} me={me} address={address} canAct={canAct} run={run} />
            ))}
          </ul>
        </section>

        {p.buyers.length ? (
          <section className="pj-strip">
            <p className="pj-k">{p.type === 'run' ? 'Pre-orders' : 'Paid by'}</p>
            <ul className="pj-rows">
              {p.buyers.map((row) => (
                <li key={`${row.address}-${row.at}`}>
                  <span>{short(row.address)}</span>
                  <span>
                    {row.units} unit{row.units === 1 ? '' : 's'}
                    {row.size ? ` · ${row.size}` : ''} · {row.region}
                  </span>
                  <span>{row.amount} USDC</span>
                  <span className="pj-k">
                    {row.status}
                    {row.author ? ' · author' : ''}
                    {row.compensation ? ` · +${row.compensation}` : ''}
                  </span>
                  {isFounder(address) && row.status === 'dispute' ? (
                    <span>
                      <button className="pj-btn" type="button" onClick={() => run(() => resolveDispute(p.id, address, row.address, true))}>
                        Release
                      </button>
                      <button className="pj-btn" type="button" onClick={() => run(() => resolveDispute(p.id, address, row.address, false))}>
                        Refund
                      </button>
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <footer className="pj-foot">
          <Link className="pj-btn" to="/projects">
            ← All projects
          </Link>
          {p.archived ? <span className="pj-k">Archived</span> : null}
          {p.type === 'run' && p.funding === 'crowd' && p.status === 'active' && author ? (
            <span className="pj-k">If you cancel now, your 20% goes to the buyers.</span>
          ) : null}
          {!closed && (author || isFounder(address)) ? (
            <button
              className="pj-btn"
              type="button"
              onClick={() => {
                if (window.confirm('Cancel the project? Locked money goes back.')) run(() => cancelProject(p.id, address));
              }}
            >
              Cancel project
            </button>
          ) : null}
          {canArchive(p, address) ? (
            <button className="pj-btn" type="button" onClick={() => run(() => toggleArchive(p.id, address))}>
              {p.archived ? 'Back from archive' : 'Archive'}
            </button>
          ) : null}
          {canDelete(p, address) ? (
            <button
              className="pj-btn pj-danger"
              type="button"
              onClick={() => {
                if (!window.confirm('Delete the project for good? This cannot be undone.')) return;
                const out = deleteProject(p.id, address);
                if (out.error) setError(out.error);
                else setGone(true);
              }}
            >
              Delete
            </button>
          ) : null}
        </footer>
        {error ? <p className="auth-error">{error}</p> : null}
      </article>
      </PixelMat>
    </main>
  );
}

// Public: guests can read it, actions ask to sign in.
export default function Run() {
  return <Card />;
}
