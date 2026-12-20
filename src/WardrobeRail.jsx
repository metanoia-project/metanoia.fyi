import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { normalize } from './avatar.js';
import PixelText from './PixelText.jsx';
import { createRailScene } from './RailScene.js';
import { FLAT, SPRITES, Sprite, shade } from './wardrobeArt.jsx';

// The wardrobe on My items. Clothes hang side-on along a real (3D) rail; the
// one under the pointer turns to face you and its neighbours make room. Drag
// along the rail to push the hangers, let go and they swing back. Click (or a
// second tap) lifts a piece off the rail and opens it, front and back.
// Behaviour follows DHxWhy's MIT "Product Rail Gallery" on 21st.dev; the code
// and the pixel clothes are our own.

const CELL = 8;
const REST_ANGLE = 62; // degrees a piece is turned away while it hangs
const BAR_Y = 14; // rail centre, from the top of the rail strip
const HOOK_ROOM = 56; // space above a piece hung from a plain hook
// Tops start just above the hanger's neck, so the wire shoulders sit inside
// them; bottoms start where the clips bite.
const GAP = 4;

export function catalogue(t) {
  const top = t.shirt || '#111111';
  const kind = t.shirtKind || (t.shirtLogo ? 'logo' : t.shirt ? 'plain' : null);
  const bottoms = t.bottoms || t.pantsStyle || (t.pants ? 'jeans' : null);
  const jeans = bottoms === 'jeans' || bottoms === 'pants';
  const shorts = bottoms === 'shorts' || bottoms === 'denimshorts';
  const rail = [
    { id: 'hoodie', name: 'Hoodie', art: 'hoodie', color: t.hoodie ? top : '#2B2B2B', worn: !!t.hoodie },
    { id: 'tee-logo', name: 'Logo tee', art: 'tee', print: true, color: kind === 'logo' ? top : '#111111', worn: kind === 'logo' },
    { id: 'tee', name: 'Tee', art: 'tee', color: kind === 'plain' ? top : '#EFEBE2', worn: kind === 'plain' },
  ];
  if (kind && kind !== 'logo' && kind !== 'plain') {
    rail.push({ id: 'shirt', name: 'Shirt', art: 'tee', color: top, worn: true });
  }
  rail.push(
    { id: 'jeans', name: 'Jeans', art: 'jeans', clip: true, color: jeans && t.pants ? t.pants : '#1B365D', worn: jeans },
    { id: 'shorts', name: 'Shorts', art: 'shorts', clip: true, color: shorts && t.pants ? t.pants : '#8A7A62', worn: shorts },
    { id: 'skirt', name: 'Skirt', art: 'skirt', clip: true, color: '#2E2E2E', worn: bottoms === 'skirt' },
  );
  rail.push(
    { id: 'sneakers', name: 'Sneakers', art: 'sneakers', clip: true, color: t.shoes || '#111111', worn: !!t.shoes },
    { id: 'socks', name: 'Socks', art: 'socks', clip: true, cell: 9, color: t.socks || '#F5F5F5', worn: !!t.socks },
    {
      id: 'glasses',
      name: 'Glasses',
      art: 'glasses',
      hook: true,
      color: t.glassesFrame || '#1A1A1A',
      lens: t.glassesLens,
      worn: !!t.glasses,
    },
  );
  return rail;
}

export function paletteOf(item) {
  const c = item.color;
  return {
    c,
    d: shade(c, -0.35),
    l: item.lens || shade(c, 0.35),
    w: '#F5F5F5',
    g: '#9A9A9A',
    s: item.string || '#F5F5F5',
  };
}

export const frontRows = (item) => FLAT[item.art] || SPRITES[item.art];
const widthOf = (rows, cell) => Math.max(...rows.map((r) => r.length)) * cell;
const cellOf = (item) => item.cell || CELL;
const REST_COS = Math.cos((REST_ANGLE * Math.PI) / 180);

export function Print({ cell }) {
  return (
    <span className="cr-print" style={{ top: cell * 4 }}>
      <PixelText text="METANOIA" cell={Math.max(1, cell / 2.5)} />
    </span>
  );
}

// One garment on the rail. Its motion is written straight to the DOM by the
// rail's animation loop, so React does not re-render every frame.
function Hanging({ item, register }) {
  const front = frontRows(item);
  const cell = cellOf(item);
  const w = widthOf(front, cell);
  const top = item.clip ? 44 : item.hook ? HOOK_ROOM : 30;
  // Where the hanger's shoulders belong: the first row nearly as wide as the
  // garment (below a hood or collar), and how wide it is there.
  const filled = front.map((r) => r.replace(/^\.+|\.+$/g, '').length);
  const widest = Math.max(...filled);
  const row = Math.max(0, filled.findIndex((f) => f >= widest * 0.8));
  return (
    <div
      className="cr-piece"
      ref={register}
      style={{ width: w }}
      data-hanger={item.clip ? 'clip' : item.hook ? 'hook' : 'wire'}
      data-w={w}
      data-shoulder={top + row * cell + cell / 2}
      data-span={filled[row] * cell}
      role="option"
      aria-label={`${item.name}${item.worn ? ', on your avatar' : ''}`}
    >
      <div className="cr-swing" style={{ paddingTop: top }}>
        <div className="cr-front">
          <Sprite rows={front} colors={paletteOf(item)} cell={cell} />
          {item.print ? <Print cell={cell} /> : null}
        </div>
      </div>
    </div>
  );
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    const m = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!m) return undefined;
    const on = () => setReduced(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return reduced;
}

function Rail({ items, onOpen, lifted }) {
  const railRef = useRef(null);
  const els = useRef([]);
  const sim = useRef(null);
  const reduced = useReducedMotion();
  const [active, setActive] = useState(-1);
  const n = items.length;

  if (!sim.current || sim.current.n !== n) {
    sim.current = {
      n,
      x: Array(n).fill(0),
      vx: Array(n).fill(0),
      turn: Array(n).fill(0),
      swing: Array(n).fill(0),
      vswing: Array(n).fill(0),
      lift: Array(n).fill(0),
      hover: -1,
      drag: -1,
      grab: 0,
      px: 0,
      downX: 0,
      moved: false,
      width: 0,
      placed: false,
    };
  }

  const open = items.map((it) => widthOf(frontRows(it), cellOf(it)) + 20);
  const rest = items.map((it) => widthOf(frontRows(it), cellOf(it)) * REST_COS + 6);
  const lift = useRef(lifted);
  lift.current = lifted;
  const motion = useRef(reduced);
  motion.current = reduced;

  useEffect(() => {
    const s = sim.current;
    const rail = railRef.current;
    let frame = 0;
    const ro = new ResizeObserver(() => {
      s.width = rail.clientWidth;
    });
    ro.observe(rail);
    s.width = rail.clientWidth;

    const step = () => {
      frame = requestAnimationFrame(step);
      const still = motion.current;
      const fp = [];
      for (let i = 0; i < n; i += 1) {
        const want = i === s.hover || i === lift.current ? 1 : 0;
        s.turn[i] = still ? want : s.turn[i] + (want - s.turn[i]) * 0.2;
        const e = s.turn[i] * s.turn[i] * (3 - 2 * s.turn[i]);
        fp.push(rest[i] + (open[i] - rest[i]) * e);
      }
      const total = fp.reduce((a, b) => a + b, 0) + GAP * (n - 1);
      let at = s.width / 2 - total / 2;
      const tx = fp.map((f) => {
        const c = at + f / 2;
        at += f + GAP;
        return c;
      });
      if (!s.placed) {
        tx.forEach((v, i) => {
          s.x[i] = v;
        });
        s.placed = true;
      }
      for (let i = 0; i < n; i += 1) {
        if (i === s.drag) {
          const next = Math.max(fp[i] / 2, Math.min(s.width - fp[i] / 2, s.px - s.grab));
          s.vx[i] = next - s.x[i];
          s.x[i] = next;
        } else if (still) {
          s.vx[i] = 0;
          s.x[i] = tx[i];
        } else {
          s.vx[i] = (s.vx[i] + (tx[i] - s.x[i]) * 0.09) * 0.76;
          s.x[i] += s.vx[i];
        }
      }
      if (s.drag >= 0) {
        for (let j = s.drag + 1; j < n; j += 1) {
          const min = s.x[j - 1] + (fp[j - 1] + fp[j]) / 2 + GAP;
          if (s.x[j] < min) {
            s.vx[j] = min - s.x[j];
            s.x[j] = min;
          }
        }
        for (let j = s.drag - 1; j >= 0; j -= 1) {
          const max = s.x[j + 1] - (fp[j + 1] + fp[j]) / 2 - GAP;
          if (s.x[j] > max) {
            s.vx[j] = max - s.x[j];
            s.x[j] = max;
          }
        }
      }
      for (let i = 0; i < n; i += 1) {
        const el = els.current[i];
        if (!el) continue;
        const want = still ? 0 : Math.max(-16, Math.min(16, -s.vx[i] * 1.4));
        s.vswing[i] = (s.vswing[i] + (want - s.swing[i]) * 0.14) * 0.86;
        s.swing[i] += s.vswing[i];
        const up = i === lift.current ? -34 : i === s.hover ? -3 : 0;
        s.lift[i] = still ? up : s.lift[i] + (up - s.lift[i]) * 0.2;
        const e = s.turn[i];
        const w = Number(el.dataset.w);
        el.style.transform = `translate3d(${(s.x[i] - w / 2).toFixed(2)}px, ${s.lift[i].toFixed(2)}px, 0)`;
        el.style.zIndex = String(i === s.hover ? 3 : 1);
        const swing = el.firstChild;
        swing.style.transform = `rotate(${s.swing[i].toFixed(2)}deg)`;
        swing.children[0].style.transform = `perspective(900px) rotateY(${((1 - e) * REST_ANGLE).toFixed(2)}deg)`;
        el.dataset.cx = s.x[i].toFixed(1);
        el.dataset.turn = e.toFixed(3);
        el.dataset.swing = s.swing[i].toFixed(2);
        el.dataset.lift = s.lift[i].toFixed(1);
      }
    };
    step();
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
    // open widths depend only on items
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, items]);

  const indexAt = (x) => {
    const s = sim.current;
    let best = -1;
    let dist = Infinity;
    for (let i = 0; i < n; i += 1) {
      const d = Math.abs(s.x[i] - x);
      if (d < dist) {
        dist = d;
        best = i;
      }
    }
    return dist < Math.max(rest[best] / 2 + GAP, open[best] / 2) ? best : -1;
  };
  const localX = (e) => {
    const r = railRef.current.getBoundingClientRect();
    return ((e.clientX - r.left) * railRef.current.clientWidth) / (r.width || 1);
  };
  const setHover = useCallback((i) => {
    sim.current.hover = i;
    setActive(i);
  }, []);

  return (
    <div
      ref={railRef}
      className="cr-rail"
      role="listbox"
      tabIndex={0}
      aria-label="Clothes on the rail. Arrow keys to browse, Enter to take one off."
      aria-activedescendant={active >= 0 ? `cr-${items[active].id}` : undefined}
      onPointerMove={(e) => {
        const s = sim.current;
        s.px = localX(e);
        if (s.drag >= 0) {
          if (Math.abs(s.px - s.downX) > 5) s.moved = true;
          return;
        }
        if (e.pointerType === 'mouse') setHover(indexAt(s.px));
      }}
      onPointerDown={(e) => {
        const s = sim.current;
        const x = localX(e);
        const i = indexAt(x);
        if (i < 0) return;
        s.drag = i;
        s.px = x;
        s.downX = x;
        s.grab = x - s.x[i];
        s.moved = false;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerUp={(e) => {
        const s = sim.current;
        const i = s.drag;
        s.drag = -1;
        if (i < 0 || s.moved) return;
        if (e.pointerType !== 'mouse' && s.hover !== i) setHover(i);
        else onOpen(items[i], railRef.current);
      }}
      onPointerCancel={() => {
        sim.current.drag = -1;
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse' && sim.current.drag < 0) setHover(-1);
      }}
      onBlur={() => setHover(-1)}
      onKeyDown={(e) => {
        const s = sim.current;
        const cur = s.hover < 0 ? -1 : s.hover;
        if (e.key === 'ArrowRight') setHover(Math.min(n - 1, cur + 1));
        else if (e.key === 'ArrowLeft') setHover(Math.max(0, cur < 0 ? 0 : cur - 1));
        else if (e.key === 'Home') setHover(0);
        else if (e.key === 'End') setHover(n - 1);
        else if ((e.key === 'Enter' || e.key === ' ') && cur >= 0) onOpen(items[cur], railRef.current);
        else return;
        e.preventDefault();
      }}
    >
      <div className="wr-bar cr-bar" style={{ top: BAR_Y - 5 }} aria-hidden="true" />
      {items.map((item, i) => (
        <Hanging
          key={item.id}
          item={item}
          register={(el) => {
            els.current[i] = el;
            if (el) el.id = `cr-${item.id}`;
          }}
        />
      ))}
    </div>
  );
}

export function Detail({ item, onClose, guest = false }) {
  const [side, setSide] = useState('front');
  const closeRef = useRef(null);
  useEffect(() => {
    closeRef.current?.focus();
    const key = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);
  const rows = frontRows(item);
  const big = Math.floor(240 / Math.max(rows.length, ...rows.map((r) => r.length)));
  const cell = Math.min(14, Math.max(8, big));
  const colors = paletteOf(item);
  const twoSided = Boolean(FLAT[item.art]) && item.art !== 'yoyo';
  return (
    <div className="cr-detail" role="dialog" aria-modal="true" aria-label={item.name} onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="cr-card">
        <div className={`cr-flip${side === 'back' ? ' is-back' : ''}`}>
          <div className="cr-face">
            <Sprite rows={rows} colors={colors} cell={cell} />
            {item.print ? <Print cell={cell} /> : null}
          </div>
          {twoSided ? (
            <div className="cr-face cr-face-back">
              <Sprite rows={rows} colors={colors} cell={cell} />
            </div>
          ) : null}
        </div>
        <div className="wr-info">
          <h3>{item.name}</h3>
          <dl>
            <dt>Colour</dt>
            <dd>
              <span className="wr-swatch" style={{ background: item.color }} />
              {String(item.color).toUpperCase()}
            </dd>
            <dt>Status</dt>
            <dd>{item.worn ? (guest ? 'Worn' : 'On your avatar') : 'In the wardrobe'} · not an item yet</dd>
          </dl>
          <div className="cr-actions">
            {twoSided ? (
              <button type="button" className="settings-link" onClick={() => setSide(side === 'front' ? 'back' : 'front')}>
                {side === 'front' ? 'See the back' : 'See the front'}
              </button>
            ) : null}
            {guest ? null : (
              <Link className="settings-link" to="/avatar">
                {item.worn ? 'Change in avatar →' : 'Try on in avatar →'}
              </Link>
            )}
            <button type="button" className="settings-link" ref={closeRef} onClick={onClose}>
              Hang it back
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// openId: a piece to open at once (picked in the room); guest: a visitor
// looking, without the owner's links.
export default function WardrobeRail({ traits, openId = null, guest = false }) {
  const key = traits ? JSON.stringify(traits) : '';
  const t = useMemo(() => (key ? normalize(JSON.parse(key)) : null), [key]);
  const rail = useMemo(() => (t ? catalogue(t) : []), [t]);
  const [open, setOpen] = useState(() => rail.find((r) => r.id === openId) || null);
  const back = useRef(null);
  const roomRef = useRef(null);

  useEffect(() => {
    if (!t || !roomRef.current) return undefined;
    try {
      return createRailScene(roomRef.current);
    } catch {
      return undefined; // no WebGL: the CSS rail stays
    }
  }, [t]);

  const show = useCallback((item, from) => {
    back.current = from;
    setOpen(item);
  }, []);
  const close = useCallback(() => {
    setOpen(null);
    back.current?.focus?.();
  }, []);

  if (!t) return <p className="profile-empty">Your avatar wears nothing yet.</p>;
  const lifted = open ? rail.findIndex((r) => r.id === open.id) : -1;

  return (
    <div className="wr">
      <div className="wr-room" ref={roomRef}>
        <Rail items={rail} onOpen={show} lifted={lifted} />
      </div>
      {open ? <Detail item={open} onClose={close} guest={guest} /> : null}
    </div>
  );
}
