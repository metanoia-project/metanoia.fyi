import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { normalize, PALETTES } from './avatar.js';
import { shade } from './wardrobeArt.jsx';
import { listThing, statusLabel } from './world.js';

// The second tab of My items: a yo-yo case, open on the page like a zip
// case on a table: a lid with a mesh pocket above, and below a foam tray
// with six round cut-outs and a channel for spare strings. The avatar's own
// yo-yo sits in the first cut-out, then the things the member holds, drawn
// as yo-yos; the other cut-outs wait empty. Pointing at a yo-yo lifts it out
// a little; a click opens its card.


// Everything is drawn in pixels on small canvases and scaled up with hard
// edges, like the rest of the site.
const HEX = (c) => {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

function pixelCanvas(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h);
  const put = (x, y, col) => {
    if (x < 0 || y < 0 || x >= w || y >= h || !col) return;
    const [r, g, b] = HEX(col);
    const k = (y * w + x) * 4;
    img.data[k] = r;
    img.data[k + 1] = g;
    img.data[k + 2] = b;
    img.data[k + 3] = 255;
  };
  paint(put);
  ctx.putImageData(img, 0, 0);
  return c.toDataURL('image/png');
}

// Paint on a case-sized grid and keep only the painted box, so a layer can
// sit over the case as its own clickable picture.
function layer(paint) {
  const pts = [];
  paint((x, y, col) => col && pts.push([x, y, col]));
  const xs = pts.map((q) => q[0]);
  const ys = pts.map((q) => q[1]);
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  const w = Math.max(...xs) - x0 + 1;
  const h = Math.max(...ys) - y0 + 1;
  const src = pixelCanvas(w, h, (put) => pts.forEach(([x, y, col]) => put(x - x0, y - y0, col)));
  return { src, x: x0, y: y0, w, h };
}

// The case, open, in pixels and in greys: one silhouette folded at the
// hinge. The lid, as big as the tray, holds spare strings coiled in its
// mesh pocket; the tray's foam has six cut-outs and a channel between rows.
const CW = 120;
const HALF = 84;
const HINGE = 4;
const TRAY_TOP = HALF + HINGE;
const CH = TRAY_TOP + HALF;
const HOLE_R = 13;
export const HOLES = [
  [24, TRAY_TOP + 25], [60, TRAY_TOP + 25], [96, TRAY_TOP + 25],
  [24, TRAY_TOP + 60], [60, TRAY_TOP + 60], [96, TRAY_TOP + 60],
];
const G = {
  edge: '#4A4A4A',
  shell: '#1A1A1A',
  lip: '#0B0B0B',
  inside: '#141414',
  mesh: '#1D1D1D',
  zip: '#3A3A3A',
  pull: '#8A8A8A',
  foam: '#111111',
  hole: '#050505',
  holeLip: '#000000',
  holeLow: '#1C1C1C',
  hinge: '#0E0E0E',
};

function inRound(x, y, x0, y0, x1, y1, r) {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const cx = x < x0 + r ? x0 + r : x > x1 - r ? x1 - r : x;
  const cy = y < y0 + r ? y0 + r : y > y1 - r ? y1 - r : y;
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r + 0.5;
}

// One half of the case: outline, a dark lip, then what is inside.
function half(put, y0, inner) {
  const y1 = y0 + HALF - 1;
  for (let y = y0; y <= y1; y += 1)
    for (let x = 0; x < CW; x += 1) {
      if (!inRound(x, y, 0, y0, CW - 1, y1, 8)) continue;
      if (!inRound(x, y, 1, y0 + 1, CW - 2, y1 - 1, 7)) put(x, y, G.edge);
      else if (!inRound(x, y, 3, y0 + 3, CW - 4, y1 - 3, 5)) put(x, y, G.shell);
      else if (!inRound(x, y, 4, y0 + 4, CW - 5, y1 - 4, 4)) put(x, y, G.lip);
      else put(x, y, inner(x, y - y0));
    }
}

// A hank of spare strings tucked into the pocket's zip: the strands come
// out over the zip, bend and hang down in front of the mesh, each ending in
// its slip-knot loop.
const ZIP_Y = 22;
function hank(put, left, strands, shades) {
  for (let i = 0; i < strands; i += 1) {
    const k = i / (strands - 1);
    const x0 = left + i * 1.5;
    const len = 38 + ((i * 7) % 11);
    const fan = (k - 0.5) * 22;
    const col = shades[i % shades.length];
    let ex = x0;
    let ey = ZIP_Y;
    // Out over the zip in a small arch, then down, fanning out.
    for (let t = 0; t <= 1; t += 0.005) {
      const up = t < 0.12 ? Math.sin((t / 0.12) * Math.PI) * 4 : 0;
      const d = Math.max(0, t - 0.12) / 0.88;
      const x = x0 + 4 * Math.min(t / 0.12, 1) + fan * d * d + Math.sin(d * 5 + i) * 1.2;
      const y = ZIP_Y - up + len * d;
      ex = Math.round(x);
      ey = Math.round(y);
      put(ex, ey, col);
      put(ex + 1, ey, i % 2 ? col : shade(col, -0.45));
    }
    // The loop at the end.
    for (let a2 = 0; a2 < Math.PI * 2; a2 += 0.15) {
      put(Math.round(ex + Math.sin(a2) * 2), Math.round(ey + 3 + Math.cos(a2) * 3), col);
    }
  }
}

const caseArt = () =>
  pixelCanvas(CW, CH, (put) => {
    // Lid: a mesh pocket across the lower part, closed by a zip on top.
    half(put, 0, (x, y) => {
      if (y === ZIP_Y && x >= 8 && x <= CW - 9) return G.zip;
      if (x >= 9 && x <= CW - 10 && y >= ZIP_Y + 2 && y <= HALF - 9) return x % 3 === 0 || y % 3 === 0 ? G.mesh : G.inside;
      return G.inside;
    });
    put(CW - 14, ZIP_Y - 1, G.pull);
    put(CW - 14, ZIP_Y + 1, G.pull);
    put(CW - 14, ZIP_Y + 2, G.pull);
    // Hinge.
    for (let y = HALF; y < TRAY_TOP; y += 1)
      for (let x = 10; x < CW - 10; x += 1) put(x, y, y === HALF || y === TRAY_TOP - 1 ? G.edge : G.hinge);
    // Tray: foam with cut-outs and a string channel.
    half(put, TRAY_TOP, (x, y) => {
      const gy = y + TRAY_TOP;
      for (const [hx, hy] of HOLES) {
        const dx = x - hx;
        const dy = gy - hy;
        const d = Math.hypot(dx, dy);
        if (d <= HOLE_R + 0.3) {
          if (d > HOLE_R - 1.2) return dy < 0 ? G.holeLip : G.holeLow;
          return dy < -HOLE_R * 0.45 && d > HOLE_R - 3 ? G.holeLip : G.hole;
        }
      }
      if (y >= 41 && y <= 43 && x >= 12 && x <= CW - 13) return y === 41 ? G.holeLip : G.hole;
      return G.foam;
    });
  });

// The spare strings, each a layer the member can pick up, all in the string
// colour the member chose for their avatar (white by default), with a few
// shades of it so the strands read apart.
const tones = (c) => [c, shade(c, -0.12), shade(c, -0.24), shade(c, 0.1)];
function spareStrings(color) {
  const t = tones(color);
  return [
    { id: 'hank-a', name: 'Spare strings', count: 12, color, paint: (put) => hank(put, 18, 12, t) },
    { id: 'hank-b', name: 'Spare strings', count: 7, color, paint: (put) => hank(put, 80, 7, [t[1], t[0], t[2]]) },
  ];
}

// A yo-yo from above in pixels: a metal rim lit at the top left, the cup in
// its colour dipping to the middle, the bearing cap in the centre.
const YO = 24;
function yoyoArt(color) {
  return pixelCanvas(YO, YO, (put) => {
    const c = (YO - 1) / 2;
    for (let y = 0; y < YO; y += 1)
      for (let x = 0; x < YO; x += 1) {
        const dx = x - c;
        const dy = y - c;
        const r = Math.hypot(dx, dy);
        if (r > c + 0.4) continue;
        const lit = dx + dy < -2;
        let col;
        if (r > c - 0.8) col = shade(color, -0.55);
        else if (r > c - 2.6) col = lit ? shade(color, 0.55) : dx + dy > 4 ? shade(color, -0.4) : shade(color, 0.1);
        else if (r > c - 3.4) col = shade(color, -0.5);
        else if (r > 4) col = r < 7 ? shade(color, -0.12) : lit && r > 8 && r < 10 ? shade(color, 0.3) : color;
        else if (r > 3) col = shade(color, -0.45);
        else col = r < 1.2 ? '#F2F2F2' : lit ? '#D0D0D0' : '#8C8C8C';
        put(x, y, col);
      }
  });
}

const artCache = new Map();
const cached = (key, make) => {
  if (!artCache.has(key)) artCache.set(key, make());
  return artCache.get(key);
};

function hashColor(id) {
  let h = 0;
  for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return PALETTES.yoyo[h % PALETTES.yoyo.length];
}

function Card({ yo, address, onClose, onChanged, guest = false }) {
  const closeRef = useRef(null);
  const [price, setPrice] = useState('');
  useEffect(() => {
    closeRef.current?.focus();
    const key = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);
  const thing = yo.thing;
  return (
    <div className="cr-detail" role="dialog" aria-modal="true" aria-label={yo.name} onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="cr-card">
        <div className="cr-flip">
          <div className="cr-face yo-face">
            {yo.strings ? (
              <img className="yo-px is-big is-strings" src={cached(`${yo.id}${yo.color}`, () => layer(yo.paint)).src} alt="" />
            ) : (
              <img className="yo-px is-big" src={cached(yo.color, () => yoyoArt(yo.color))} alt="" />
            )}
          </div>
        </div>
        <div className="wr-info">
          <h3>{yo.name}</h3>
          {yo.strings ? (
            <dl>
              <dt>Count</dt>
              <dd>{yo.count}</dd>
              <dt>Colour</dt>
              <dd>
                <span className="wr-swatch" style={{ background: yo.color }} />
                {String(yo.color).toUpperCase()}
              </dd>
              <dt>Status</dt>
              <dd>In your case · not an item yet</dd>
            </dl>
          ) : (
          <dl>
            <dt>Colour</dt>
            <dd>
              <span className="wr-swatch" style={{ background: yo.color }} />
              {String(yo.color).toUpperCase()}
            </dd>
            <dt>Status</dt>
            <dd>{thing ? statusLabel(thing.status) : 'On your avatar · not an item yet'}</dd>
            {thing && (thing.note || thing.form) ? (
              <>
                <dt>Note</dt>
                <dd>{thing.note || thing.form}</dd>
              </>
            ) : null}
          </dl>
          )}
          {!guest && thing && thing.status === 'held' ? (
            <form
              className="world-actions"
              onSubmit={(e) => {
                e.preventDefault();
                listThing(address, thing.id, price);
                onChanged();
                onClose();
              }}
            >
              <input className="auth-input" placeholder="Price or gift note" value={price} onChange={(e) => setPrice(e.target.value)} />
              <button className="join" type="submit">
                List
              </button>
            </form>
          ) : null}
          <div className="cr-actions">
            {guest || yo.id !== 'avatar' ? null : (
              <Link className="settings-link" to="/avatar">
                Change in avatar →
              </Link>
            )}
            <button type="button" className="settings-link" ref={closeRef} onClick={onClose}>
              Put it back
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// The yo-yos a member holds: the avatar's own, then the things held.
export function yoyosOf(t, things) {
  const list = [];
  if (t?.yoyo) list.push({ id: 'avatar', name: 'Your yo-yo', color: t.yoyo, string: t.string });
  for (const thing of things || []) {
    list.push({ id: thing.id, name: thing.name, color: hashColor(thing.id), thing });
  }
  return list.map((yo, i) => ({ ...yo, seed: i + 1 }));
}

// guest: a visitor opened the case in the owner's room: no selling, no
// link to the avatar.
export default function YoyoShelf({ traits, things, address, onChanged, guest = false }) {
  const t = useMemo(() => (traits ? normalize(traits) : null), [traits]);
  const yoyos = useMemo(() => yoyosOf(t, things), [t, things]);
  const strings = useMemo(() => spareStrings(t?.string || '#FFFFFF'), [t]);
  const [hot, setHot] = useState(null);
  const [open, setOpen] = useState(null);
  const back = useRef(null);

  const close = useCallback(() => {
    setOpen(null);
    back.current?.focus?.();
  }, []);

  return (
    <div className="ycase" style={{ '--cw': CW, '--ch': CH }}>
      <img className="ycase-art" src={cached('case', caseArt)} alt="" />
      {strings.map((st) => {
        const l = cached(`${st.id}${st.color}`, () => layer(st.paint));
        return (
          <button
            key={st.id}
            type="button"
            className={`ycase-str${hot === st.id ? ' is-hot' : ''}`}
            aria-label={`${st.name}, ${st.count}`}
            style={{ left: `${(l.x / CW) * 100}%`, top: `${(l.y / CH) * 100}%`, width: `${(l.w / CW) * 100}%`, height: `${(l.h / CH) * 100}%` }}
            onPointerEnter={(e) => e.pointerType === 'mouse' && setHot(st.id)}
            onPointerLeave={(e) => e.pointerType === 'mouse' && setHot(null)}
            onFocus={() => setHot(st.id)}
            onBlur={() => setHot(null)}
            onClick={(e) => {
              back.current = e.currentTarget;
              setOpen({ ...st, strings: true });
            }}
          >
            <img src={l.src} alt="" />
          </button>
        );
      })}
      <ul className="ycase-slots">
        {HOLES.map(([hx, hy], i) => {
          const yo = yoyos[i];
          if (!yo) return null;
          return (
            <li
              key={yo.id}
              className="ycase-slot"
              style={{ left: `${((hx - YO / 2 + 0.5) / CW) * 100}%`, top: `${((hy - YO / 2 + 0.5) / CH) * 100}%`, width: `${(YO / CW) * 100}%` }}
            >
              <button
                type="button"
                className={`ycase-yo${hot === yo.id ? ' is-hot' : ''}`}
                aria-label={yo.name}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setHot(yo.id)}
                onPointerLeave={(e) => e.pointerType === 'mouse' && setHot(null)}
                onFocus={() => setHot(yo.id)}
                onBlur={() => setHot(null)}
                onClick={(e) => {
                  back.current = e.currentTarget;
                  setOpen(yo);
                }}
              >
                <img className="yo-px" src={cached(yo.color, () => yoyoArt(yo.color))} alt="" />
              </button>
            </li>
          );
        })}
      </ul>
      {open ? <Card yo={open} address={address} onClose={close} onChanged={onChanged} guest={guest} /> : null}
    </div>
  );
}
