// Production: the project index on a cutting mat, in the site's pixel font. The PROJECTS title
// unfolds on hover into the filters. The row under the cursor stays bright, its drawing floats behind.
// Layout idea after the Framer "Editorial Project Index" reference (Timothy, 2026-12-17).
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Nav from '../Nav.jsx';
import PixelMat from '../PixelMat.jsx';
import PixelText from '../PixelText.jsx';
import { OBJECTS, budget, listProjects, seedDemo, stageLabel, unitPrice, unitsTaken } from '../projects.js';
import '../projects.css';

const pad = (n) => String(n).padStart(2, '0');
const COLS = ['#', 'Project', 'Type', 'Stage', 'Expected', 'Budget'];
const DAY = 86400000;
const when = (t) => new Date(t).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' });

// Expected finish: a crowd run has its deadline; a prototype adds up its task terms, in order.
function expected(p) {
  if (p.status === 'idea' || p.status === 'grant') return '-';
  if (p.type === 'run') return p.deadline ? when(p.deadline) : '-';
  if (p.status === 'done') return 'Done';
  const start = p.startedAt || p.createdAt;
  const days = (p.tasks || []).reduce((s, t) => s + (t.days || 14), 0);
  return when(start + days * DAY);
}


function money(p, all) {
  if (p.status === 'idea') return `${p.interest.length} want this`;
  if (p.type === 'run') return `${unitsTaken(p)}/${p.min} · ${unitPrice(p, all)} USDC`;
  return `${budget(p).total} USDC`;
}

function List() {
  const navigate = useNavigate();
  const [active, setActive] = useState(0);
  const [drift, setDrift] = useState(0);
  const grab = useState({ x: null })[0];
  if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('demo') && !listProjects().length) {
    seedDemo('0xdemo00000000000000000000000000000000dead');
  }
  const all = listProjects();
  const [showArchive, setShowArchive] = useState(false);
  const archived = all.filter((p) => p.archived);
  const flat = [...all.filter((p) => !p.archived), ...(showArchive ? archived : [])];
  const at = Math.min(active, Math.max(0, flat.length - 1));
  const current = flat[at];

  // Keyboard, like a device menu: up and down move, Enter opens.
  useEffect(() => {
    const onKey = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActive((i) => Math.min(flat.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActive((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && flat[at]) {
        navigate(`/projects/${flat[at].id}`);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [flat, at, navigate]);

  // The drawing drifts a little with the cursor.
  const onMove = useCallback(
    (e) => {
      if (grab.x === null) grab.x = e.clientX;
      const d = Math.max(-1, Math.min(1, (e.clientX - grab.x) / 260));
      setDrift(d * 60);
    },
    [grab],
  );
  const onLeave = useCallback(() => {
    grab.x = null;
    setDrift(0);
    setActive(0);
  }, [grab]);

  return (
    <main className="cabinet pj-ix">
      <Nav />
      <PixelMat>
      <header className="pj-ix-head">
        <h1 className="pj-ix-title" data-nogrid>
          <PixelText text="Projects" cell={5} />
          <PixelText text={`/${pad(flat.length)}`} cell={2} />
        </h1>
        <div className="pj-ix-new" data-nogrid>
          <Link to="/projects/new">
            <PixelText text="+ New project" cell={2} />
          </Link>
        </div>
      </header>

      {flat.length === 0 && !archived.length ? (
        <p className="pj-ix-empty">
          <PixelText text="Nothing here yet" cell={3} />
        </p>
      ) : (
        <ul className="pj-ix-list" onMouseMove={onMove} onMouseLeave={onLeave}>
          <li className="pj-ix-cols" aria-hidden="true">
            {COLS.map((c, k) => (
              <span key={c} className={k === 5 ? 'pj-ix-money' : ''}><PixelText text={c} cell={1} /></span>
            ))}
            <span />
          </li>
          {flat.map((p, i) => (
            <li key={p.id}>
              <Link className={`pj-ix-row${i === at ? ' is-on' : ''}`} to={`/projects/${p.id}`} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)}>
                <span><PixelText text={`${pad(i + 1)}.`} cell={2} /></span>
                <span><PixelText text={p.title} cell={2} /></span>
                <span><PixelText text={`${p.type === 'run' ? 'Run' : 'Prototype'} · ${OBJECTS[p.object]?.label || ''}`} cell={2} /></span>
                <span><PixelText text={stageLabel(p)} cell={2} /></span>
                <span><PixelText text={expected(p)} cell={2} /></span>
                <span className="pj-ix-money"><PixelText text={money(p, all)} cell={2} /></span>
                <span className="pj-ix-arrow"><PixelText text=">" cell={2} /></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {archived.length ? (
        <button type="button" className="pj-ix-fold" onClick={() => setShowArchive((v) => !v)}>
          <PixelText text={`${showArchive ? '<' : '>'} Archive /${pad(archived.length)}`} cell={2} />
        </button>
      ) : null}
      </PixelMat>
    </main>
  );
}

// Public: guests can read it, actions ask to sign in.
export default function Runs() {
  return <List />;
}
