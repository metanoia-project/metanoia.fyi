// A label in the site's pixel font that unfolds on hover, like the logo does:
// the pixels of the title fly apart and settle into the menu words.
// Used on the project index: PROJECTS -> ALL  IDEAS  PROTOTYPES  RUNS  ARCHIVE  + NEW.
import { useEffect, useRef, useState } from 'react';
import { pixelLine } from './pixelFont.js';

const HEIGHT = 36;
const SPRING = 0.09;
const DAMP = 0.78;

// Lit pixels of `words` in a row, top-left based, with each word's span.
function layout(words, cell, gap) {
  const sep = ' '.repeat(gap);
  const { cells, spans, width, height } = pixelLine(words, cell, sep);
  const dx = width / 2;
  const dy = height / 2;
  const pts = cells.filter((c) => c.zone >= 0).map((c) => ({ x: c.x + dx, y: c.y + dy + (HEIGHT - height) / 2, zone: c.zone, size: cell }));
  return { pts, spans: spans.map((s) => ({ from: s.from + dx, to: s.to + dx })), width };
}

// Pair two point sets left to right so every pixel has a place in both.
function pair(a, b) {
  const n = Math.max(a.length, b.length);
  const sa = [...a].sort((p, q) => p.x - q.x || p.y - q.y);
  const sb = [...b].sort((p, q) => p.x - q.x || p.y - q.y);
  return Array.from({ length: n }, (_, i) => ({
    from: sa[Math.floor((i * sa.length) / n)],
    to: sb[Math.floor((i * sb.length) / n)],
  }));
}

export default function PixelMenu({ title, items, value, onPick }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const state = useRef({ open: false, zone: -1 });
  const [width, setWidth] = useState(0);
  const labels = items.map((i) => i.label);
  const key = `${title}|${labels.join(',')}|${value}`;

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return undefined;
    const ctx = canvas.getContext('2d');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = wrap.clientWidth;
    setWidth(w);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(HEIGHT * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${HEIGHT}px`;

    const closed = layout([title], 4, 1);
    const open = layout(labels, 3, 4);
    const scale = Math.min(1, w / Math.max(1, open.width));
    const spans = open.spans.map((s) => ({ from: s.from * scale, to: s.to * scale }));
    const ps = pair(closed.pts, open.pts.map((p) => ({ ...p, x: p.x * scale, size: p.size * scale }))).map((pr) => ({
      c: pr.from,
      o: pr.to,
      x: pr.from.x,
      y: pr.from.y,
      s: pr.from.size,
      vx: 0,
      vy: 0,
    }));
    const selected = items.findIndex((i) => i.key === value);

    let raf = 0;
    function frame() {
      const { open: isOpen, zone } = state.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, HEIGHT);
      ctx.fillStyle = getComputedStyle(wrap).color;
      let moving = false;
      for (const p of ps) {
        const t = isOpen ? p.o : p.c;
        if (reduce) {
          p.x = t.x;
          p.y = t.y;
          p.s = t.size;
        } else {
          p.vx = (p.vx + (t.x - p.x) * SPRING) * DAMP;
          p.vy = (p.vy + (t.y - p.y) * SPRING) * DAMP;
          p.x += p.vx;
          p.y += p.vy;
          p.s += (t.size - p.s) * 0.2;
          if (Math.abs(t.x - p.x) > 0.05 || Math.abs(t.y - p.y) > 0.05 || Math.abs(p.vx) > 0.05) moving = true;
        }
        let alpha = 1;
        if (isOpen) {
          const z = p.o.zone;
          alpha = z === zone ? 1 : z === selected ? 0.85 : 0.4;
        }
        ctx.globalAlpha = alpha;
        const size = Math.max(1, p.s - 0.3);
        ctx.fillRect(Math.round(p.x - p.s / 2), Math.round(p.y - p.s / 2), size, size);
      }
      ctx.globalAlpha = 1;
      // Underline the chosen word when open.
      if (isOpen && selected >= 0) {
        const s = spans[selected];
        ctx.fillRect(Math.round(s.from), HEIGHT - 3, Math.round(s.to - s.from), 2);
      }
      raf = moving || isOpen ? requestAnimationFrame(frame) : 0;
    }
    state.current.redraw = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    state.current.zoneAt = (x) => spans.findIndex((s) => x >= s.from - 8 && x <= s.to + 8);
    frame();
    return () => {
      cancelAnimationFrame(raf);
      state.current.redraw = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const set = (open) => {
    state.current.open = open;
    if (!open) state.current.zone = -1;
    state.current.redraw?.();
  };
  const onMove = (e) => {
    const r = wrapRef.current.getBoundingClientRect();
    const z = state.current.open ? state.current.zoneAt?.(e.clientX - r.left) ?? -1 : -1;
    if (z !== state.current.zone) {
      state.current.zone = z;
      state.current.redraw?.();
    }
    wrapRef.current.style.cursor = z >= 0 ? 'pointer' : 'default';
  };
  const onClick = (e) => {
    const r = wrapRef.current.getBoundingClientRect();
    if (!state.current.open) {
      set(true); // touch: a tap opens it
      return;
    }
    const z = state.current.zoneAt?.(e.clientX - r.left) ?? -1;
    if (z >= 0) {
      onPick(items[z].key);
      set(false);
    }
  };

  return (
    <div
      ref={wrapRef}
      className="pj-menu"
      style={{ height: HEIGHT }}
      onMouseEnter={() => set(true)}
      onMouseLeave={() => set(false)}
      onMouseMove={onMove}
      onClick={onClick}
    >
      <canvas ref={canvasRef} aria-hidden="true" />
      <div className="pj-menu-sr" role="menu" aria-label={title} data-w={width}>
        {items.map((i) => (
          <button key={i.key} type="button" role="menuitem" onClick={() => onPick(i.key)}>
            {i.label}
          </button>
        ))}
      </div>
    </div>
  );
}
