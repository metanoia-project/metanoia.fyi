// New project wizard: type -> object or prototype -> start -> description -> tasks and money.
// Logic: docs/projects.md.
import { useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import MemberGate, { useMember } from '../MemberGate.jsx';
import Nav from '../Nav.jsx';
import PixelMat from '../PixelMat.jsx';
import PixelText from '../PixelText.jsx';
import {
  OBJECTS,
  REGIONS,
  RUN_TASKS,
  SIZES,
  STARTS,
  TASK_KINDS,
  TREASURY_FEE,
  acceptedPrototypes,
  authorUnits,
  createPrototype,
  createRun,
  minPay,
  startLabel,
  taskRole,
  taskTitle,
  uploadLabel,
} from '../projects.js';
import YoyoView from '../YoyoView.jsx';
import TshirtView from '../TshirtView.jsx';
import '../projects.css';

function Choice({ value, options, onPick }) {
  return (
    <div className="pj-choice">
      {options.map(([key, label, off]) => (
        <button
          key={key}
          type="button"
          disabled={Boolean(off)}
          title={off || undefined}
          className={`pj-btn${value === key ? ' pj-go' : ''}${off ? ' pj-off' : ''}`}
          onClick={() => onPick(key)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="auth-field">
      {label}
      {children}
    </label>
  );
}

function TaskRow({ kind, object, value, optional, onChange, payless }) {
  const v = value || {};
  const set = (patch) => onChange({ ...v, ...patch });
  const def = TASK_KINDS[kind];
  return (
    <div className="pj-task-edit">
      <div className="pj-task-head">
        {optional ? <input type="checkbox" checked={Boolean(v.on)} onChange={(e) => set({ on: e.target.checked })} /> : null}
        <strong>{taskTitle(kind, object)}</strong>
        <span className="pj-dim">
          {taskRole(kind, object) || 'Any member'}
          {def.seats > 1 ? ` · ${def.seats} people × ${def.min}` : ''}
          {def.min ? ` · min ${minPay(kind)} USDC` : ''}
        </span>
      </div>
      {optional && !v.on ? null : (
        <div className="pj-task-fields">
          {payless ? null : (
            <input
              className="auth-input"
              placeholder="Pay, USDC"
              inputMode="decimal"
              title={`At least ${minPay(kind)} USDC`}
              value={v.pay ?? String(minPay(kind))}
              onChange={(e) => set({ pay: e.target.value })}
            />
          )}
          <input className="auth-input" placeholder="Days" inputMode="numeric" value={v.days || ''} onChange={(e) => set({ days: e.target.value })} />
          <input className="auth-input" placeholder="Invite address (optional)" value={v.invite || ''} onChange={(e) => set({ invite: e.target.value })} />
        </div>
      )}
    </div>
  );
}

// One accordion section, same mechanic as the avatar and room builders.
function StepGroup({ id, title, summary, openId, setOpenId, children }) {
  const open = openId === id;
  return (
    <section className={`avatar-group${open ? ' is-open' : ''}`}>
      <button type="button" className="avatar-group-head" aria-expanded={open} onClick={() => setOpenId(open ? null : id)}>
        <span className="avatar-row-name">{title}</span>
        <span className="avatar-group-now">{summary && !open ? <span>{summary}</span> : null}</span>
      </button>
      <div className="avatar-group-body" inert={!open}>
        <div className="avatar-group-body-inner">{children}</div>
      </div>
    </section>
  );
}

function Wizard() {
  const { address } = useMember();
  const protos = useMemo(() => acceptedPrototypes(), []);
  const [type, setType] = useState('');
  const [v, setV] = useState({
    object: '',
    start: '',
    title: '',
    body: '',
    specs: {},
    upload: null,
    samples: '1',
    remixOf: '',
    funding: 'self',
    tasks: {},
    prototypeId: '',
    min: '',
    max: '',
    deadline: '',
    producerUnit: '',
    sizes: [],
    shipping: {},
    region: 'EU',
  });
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState('type');
  const [created, setCreated] = useState(null);
  const set = (patch) => setV((prev) => ({ ...prev, ...patch }));
  const setTask = (kind, value) => set({ tasks: { ...v.tasks, [kind]: value } });

  if (created) return <Navigate to={`/projects/${created}`} replace />;

  const proto = protos.find((p) => p.id === v.prototypeId);
  const object = type === 'run' ? proto?.object : v.object;
  const taskKinds = type === 'prototype' && v.start ? STARTS[v.start].tasks : type === 'run' ? RUN_TASKS.required : [];
  const optional = type ? RUN_TASKS.optional : [];

  // Live budget for the summary.
  const pays = [...taskKinds, ...optional.filter((k) => v.tasks[k]?.on)]
    .filter((k) => k !== 'production')
    .reduce((s, k) => s + (Number(v.tasks[k]?.pay ?? minPay(k)) || 0), 0);
  const production = type === 'run' ? (Number(v.producerUnit) || 0) * (Number(v.min) || 0) : 0;
  const total = (pays + production) * (1 + TREASURY_FEE);
  const perUnit = type === 'run' && Number(v.min) ? total / Number(v.min) : 0;

  const submit = (event) => {
    event.preventDefault();
    const result = type === 'prototype' ? createPrototype(address, v) : createRun(address, v);
    if (result.error) {
      setError(result.error);
      return;
    }
    setCreated(result.project.id);
  };

  return (
    <main className="cabinet pj-ix pj-page pj-ni">
      <Nav />
      <PixelMat>
      <header className="pj-ix-head">
        <h1 className="pj-ix-title" data-nogrid>
          <PixelText text="New project" cell={5} />
        </h1>
        <div className="pj-ix-new" data-nogrid>
          <Link to="/projects">
            <PixelText text="< Projects" cell={2} />
          </Link>
        </div>
      </header>
      <div className="pj-ni-split">
      <form className="pj-form pj-sheet" onSubmit={submit}>
        <StepGroup id="type" title="1. Type" summary={type === 'run' ? 'Production run' : type === 'prototype' ? 'Prototype' : ''} openId={openId} setOpenId={setOpenId}>
        <Choice
          value={type}
          onPick={(key) => {
            setType(key);
            setError('');
            setOpenId(key === 'prototype' ? 'object' : 'proto');
          }}
          options={[
            ['prototype', 'Prototype (make the first sample)'],
            ['run', 'Production run (make a batch)', protos.length ? '' : 'Needs a finished prototype first'],
          ]}
        />
        {!protos.length ? <p className="pj-dim">Production run opens once a prototype is finished.</p> : null}
        </StepGroup>

        {type === 'prototype' ? (
          <StepGroup id="object" title="2. Object" summary={OBJECTS[v.object]?.label || ''} openId={openId} setOpenId={setOpenId}>
            <Choice value={v.object} onPick={(key) => { set({ object: key, specs: {} }); setOpenId('start'); }} options={Object.entries(OBJECTS).map(([k, o]) => [k, o.label])} />
          </StepGroup>
        ) : null}

        {type === 'run' ? (
          <StepGroup id="proto" title="2. Prototype" summary={proto?.title || ''} openId={openId} setOpenId={setOpenId}>
            {protos.length ? (
              <Choice value={v.prototypeId} onPick={(key) => { set({ prototypeId: key }); setOpenId('desc'); }} options={protos.map((p) => [p.id, `${p.title} · ${OBJECTS[p.object].label}`])} />
            ) : (
              <p className="pj-dim">No finished prototypes yet. A production run starts from a finished prototype.</p>
            )}
            {proto && proto.author !== String(address).toLowerCase() ? (
              <p className="pj-dim">Not your prototype: its author gets 10% of every unit.</p>
            ) : null}
          </StepGroup>
        ) : null}

        {type === 'prototype' && v.object ? (
          <StepGroup id="start" title="3. Where do you start?" summary={v.start ? startLabel(v.start, v.object) : ''} openId={openId} setOpenId={setOpenId}>
            <Choice value={v.start} onPick={(key) => { set({ start: key, upload: null }); if (!STARTS[key].upload) setOpenId('desc'); }} options={Object.keys(STARTS).map((k) => [k, startLabel(k, v.object)])} />
            {v.start && STARTS[v.start].upload ? (
              <Field label={uploadLabel(v.start, v.object)}>
                <input
                  className="auth-input"
                  type="file"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    set({ upload: f ? { name: f.name, size: f.size } : null });
                  }}
                />
              </Field>
            ) : null}
            {protos.length ? (
              <Field label="Based on another prototype (remix, optional)">
                <select className="auth-input" value={v.remixOf} onChange={(e) => set({ remixOf: e.target.value })}>
                  <option value="">No, original</option>
                  {protos.filter((p) => p.object === v.object).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </Field>
            ) : null}
            {v.remixOf ? <p className="pj-dim">The original author gets 5% of every unit of this remix.</p> : null}
          </StepGroup>
        ) : null}

        {(type === 'prototype' && v.start) || (type === 'run' && proto) ? (
          <>
            <StepGroup id="desc" title={type === 'prototype' ? '4. Description' : '3. Description'} summary={v.title} openId={openId} setOpenId={setOpenId}>
            <Field label="Name">
              <input className="auth-input" value={v.title} placeholder={proto?.title || ''} onChange={(e) => set({ title: e.target.value })} />
            </Field>
            <Field label="In your own words">
              <textarea className="note-input" rows={4} value={v.body} onChange={(e) => set({ body: e.target.value })} />
            </Field>
            {type === 'prototype'
              ? OBJECTS[v.object].specs.map(([key, label, options]) => (
                  <Field key={key} label={label}>
                    {options === 'colour' ? (
                      <input
                        className="auth-input pj-colour"
                        type="color"
                        value={v.specs[key] || (key === 'colour2' ? '#e8e8e8' : '#2f6fd6')}
                        onChange={(e) => set({ specs: { ...v.specs, [key]: e.target.value } })}
                      />
                    ) : (
                      <select
                        className="auth-input"
                        value={v.specs[key] || ''}
                        onChange={(e) => set({ specs: { ...v.specs, [key]: e.target.value } })}
                      >
                        <option value="">Designer decides</option>
                        {options.map((o) => (
                          <option key={o}>{o}</option>
                        ))}
                      </select>
                    )}
                  </Field>
                ))
              : null}
            {type === 'prototype' ? (
              <Field label="Samples (1–3, each gets an NFT)">
                <input className="auth-input" type="number" min="1" max="3" value={v.samples} onChange={(e) => set({ samples: e.target.value })} />
              </Field>
            ) : null}

            </StepGroup>
            <StepGroup id="tasks" title={type === 'prototype' ? '5. Tasks and money' : '4. Run, tasks and money'} summary={`${total.toFixed(0)} USDC`} openId={openId} setOpenId={setOpenId}>

            {type === 'run' ? (
              <>
                <Choice
                  value={v.funding}
                  onPick={(key) => set({ funding: key })}
                  options={[
                    ['self', 'I pay for it all'],
                    ['crowd', 'Crowd · pre-orders'],
                  ]}
                />
                <Field label={v.funding === 'crowd' ? 'Minimum run (starts when reached)' : 'Run size'}>
                  <input className="auth-input" type="number" min="1" value={v.min} onChange={(e) => set({ min: e.target.value })} />
                </Field>
                {v.funding === 'crowd' ? (
                  <>
                    <Field label="Maximum run">
                      <input className="auth-input" type="number" min="1" value={v.max} onChange={(e) => set({ max: e.target.value })} />
                    </Field>
                    <Field label="Deadline">
                      <input className="auth-input" type="date" value={v.deadline} onChange={(e) => set({ deadline: e.target.value })} />
                    </Field>
                  </>
                ) : null}
                <Field label="Production price per unit, USDC">
                  <input className="auth-input" inputMode="decimal" value={v.producerUnit} onChange={(e) => set({ producerUnit: e.target.value })} />
                </Field>
                {object === 'tshirt' ? (
                  <div className="pj-sizes">
                    {SIZES.map((s) => (
                      <label key={s}>
                        <input
                          type="checkbox"
                          checked={v.sizes.includes(s)}
                          onChange={(e) => set({ sizes: e.target.checked ? [...v.sizes, s] : v.sizes.filter((x) => x !== s) })}
                        />{' '}
                        {s}
                      </label>
                    ))}
                  </div>
                ) : null}
                <p className="pj-dim">Shipping per unit, USDC</p>
                <div className="pj-task-fields">
                  {REGIONS.map((r) => (
                    <input
                      key={r}
                      className="auth-input"
                      placeholder={r}
                      inputMode="decimal"
                      value={v.shipping[r] || ''}
                      onChange={(e) => set({ shipping: { ...v.shipping, [r]: e.target.value } })}
                    />
                  ))}
                </div>
              </>
            ) : null}

            {taskKinds.map((kind) => (
              <TaskRow key={kind} kind={kind} object={object} value={v.tasks[kind]} payless={kind === 'production'} onChange={(val) => setTask(kind, val)} />
            ))}
            {optional.map((kind) => (
              <TaskRow key={kind} kind={kind} object={object} optional value={v.tasks[kind]} onChange={(val) => setTask(kind, val)} />
            ))}

            {type === 'prototype' ? (
              <>
                <p className="pj-step">Who pays?</p>
                <Choice
                  value={v.funding}
                  onPick={(key) => set({ funding: key })}
                  options={[
                    ['self', 'I lock the budget now'],
                    ['idea', 'Publish as an idea first (“Want this”)'],
                    ['grant', 'Ask the treasury for a grant'],
                  ]}
                />
              </>
            ) : null}

            <div className="pj-summary">
              <p>Budget: {total.toFixed(2)} USDC (incl. 1% treasury)</p>
              {type === 'run' && perUnit ? <p>Price per unit: {perUnit.toFixed(2)} USDC + royalties + shipping</p> : null}
              {type === 'run' && v.funding === 'crowd' && Number(v.min) ? (
                <p>
                  You pay 20%: {authorUnits({ min: v.min })} units are yours. If the minimum is not reached, everyone is refunded.
                </p>
              ) : null}
              {type === 'prototype' && v.funding === 'self' ? <p>You lock the whole budget. Without it the prototype is not published.</p> : null}
              {type === 'prototype' && v.funding === 'grant' ? <p>If the treasury pays, 10% from future runs is split between you and the treasury.</p> : null}
            </div>

            {error ? <p className="auth-error">{error}</p> : null}
            <button className="pj-btn pj-go" type="submit">
              Publish
            </button>
            </StepGroup>
          </>
        ) : null}
      </form>
      {object ? (
        <aside className="pj-ni-view" aria-label="Preview">
          {object === 'tshirt' ? <TshirtView specs={(type === 'run' ? proto?.specs : v.specs) || {}} /> : <YoyoView specs={(type === 'run' ? proto?.specs : v.specs) || {}} />}
        </aside>
      ) : null}
      </div>
      </PixelMat>
    </main>
  );
}

export default function RunNew() {
  return (
    <MemberGate action="start a project">
      <Wizard />
    </MemberGate>
  );
}
