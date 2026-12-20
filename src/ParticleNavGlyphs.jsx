import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

// EARLIER VARIANT kept for comparison (Nav.jsx, ?logo=glyphs): font symbols, softer morph.
// Header logo made of particles. At rest it morphs through a set of symbols;
// when the pointer comes near, the same particles fly apart into the section
// names, and the hovered name lights up and can be clicked.
// Idea carried over from the old static site (v3, particle-logo-header.js),
// rewritten without p5 on a plain 2D canvas.

const SYMBOLS = ['ᛞ', '☯', '⚖', '✶', '∞', 'Μ'];
const COUNT = 900;
const HEIGHT = 120;
const HOLD_MS = 2600;
const LOGO_PX = 64;
const NAV_FONT = '300 24px "Helvetica Neue", Helvetica, Arial, sans-serif';
const NAV_TRACKING = 4;
const SEPARATOR = '   ·   ';

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Points of the lit pixels of whatever `draw` paints, centred on (0, 0).
function sample(width, height, step, draw) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#fff';
  const extra = draw(ctx) || {};
  const data = ctx.getImageData(0, 0, width, height).data;
  const points = [];
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      if (data[4 * (x + y * width) + 3] > 120) points.push({ x: x - width / 2, y: y - height / 2 });
    }
  }
  return { points, ...extra };
}

function symbolPoints(glyph) {
  const { points } = sample(160, 160, 2, (ctx) => {
    ctx.font = `${LOGO_PX * 1.6}px "Apple Symbols", "Segoe UI Symbol", "Noto Sans Symbols", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(glyph, 80, 84);
  });
  return points;
}

// Section names in one line; returns points tagged with the section index
// and each word's horizontal span for hit testing.
function navPoints(labels) {
  const width = 1200;
  const height = 60;
  return sample(width, height, 2, (ctx) => {
    ctx.font = NAV_FONT;
    ctx.letterSpacing = `${NAV_TRACKING}px`;
    ctx.textBaseline = 'middle';
    const words = labels.map((l) => l.toUpperCase());
    const sep = ctx.measureText(SEPARATOR).width;
    const widths = words.map((w) => ctx.measureText(w).width);
    const total = widths.reduce((a, b) => a + b, 0) + sep * (words.length - 1);
    let x = (width - total) / 2;
    const spans = words.map((w, i) => {
      ctx.fillText(w, x, height / 2);
      const span = { from: x - width / 2, to: x + widths[i] - width / 2 };
      x += widths[i] + sep;
      return span;
    });
    const dot = ctx.measureText('·').width;
    x = (width - total) / 2;
    for (let i = 0; i < words.length - 1; i += 1) {
      x += widths[i];
      ctx.fillText('·', x + sep / 2 - dot / 2, height / 2);
      x += sep;
    }
    return { spans };
  });
}

function zoneOf(x, spans) {
  for (let i = 0; i < spans.length; i += 1) {
    if (x >= spans[i].from - 10 && x <= spans[i].to + 10) return i;
  }
  return -1;
}

export default function ParticleNav({ sections, current }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const navigate = useNavigate();
  const stateRef = useRef({ hover: false, zone: -1, current: -1 });

  stateRef.current.current = sections.findIndex((s) => s.id === current);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return undefined;
    const ctx = canvas.getContext('2d');
    const state = stateRef.current;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const shapes = SYMBOLS.map(symbolPoints).filter((pts) => pts.length > 20);
    const nav = navPoints(sections.map((s) => s.label));
    const navTargets = shuffle(nav.points.slice());

    let width = 0;
    let dpr = 1;
    let navScale = 1;
    function resize() {
      dpr = window.devicePixelRatio || 1;
      width = wrap.clientWidth;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(HEIGHT * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${HEIGHT}px`;
      const navWidth = nav.spans.length ? nav.spans[nav.spans.length - 1].to - nav.spans[0].from : 1;
      navScale = Math.min(1, (width - 32) / navWidth);
    }
    resize();

    const particles = Array.from({ length: COUNT }, () => ({
      x: (Math.random() - 0.5) * width,
      y: (Math.random() - 0.5) * HEIGHT,
      vx: 0,
      vy: 0,
      tx: 0,
      ty: 0,
      zone: -1,
      size: 0.8 + Math.random() * 0.9,
    }));

    let shapeIndex = 0;
    function setShape(index) {
      const pts = shuffle(shapes[index].slice());
      particles.forEach((p, i) => {
        const t = pts[i % pts.length];
        p.tx = t.x;
        p.ty = t.y;
      });
    }
    function setNav() {
      particles.forEach((p, i) => {
        const t = navTargets[i % navTargets.length];
        p.tx = t.x * navScale;
        p.ty = t.y;
        p.zone = zoneOf(t.x, nav.spans);
      });
    }
    setShape(0);

    let lastSwap = performance.now();
    let wasHover = false;
    let raf = 0;

    function frame(now) {
      if (state.hover !== wasHover) {
        if (state.hover) setNav();
        else setShape(shapeIndex);
        wasHover = state.hover;
      }
      if (!state.hover && !reduce && now - lastSwap > HOLD_MS) {
        shapeIndex = (shapeIndex + 1) % shapes.length;
        setShape(shapeIndex);
        lastSwap = now;
      }

      const color = getComputedStyle(canvas).color;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, HEIGHT);
      ctx.translate(width / 2, HEIGHT / 2);
      ctx.fillStyle = color;

      const attr = state.hover ? 0.09 : 0.035;
      const damp = state.hover ? 0.76 : 0.86;
      for (const p of particles) {
        p.vx = (p.vx + (p.tx - p.x) * attr) * damp;
        p.vy = (p.vy + (p.ty - p.y) * attr) * damp;
        if (reduce) {
          p.x = p.tx;
          p.y = p.ty;
        } else {
          p.x += p.vx;
          p.y += p.vy;
        }
        let alpha = 0.85;
        let size = p.size;
        if (state.hover) {
          const lit = p.zone === state.zone || (state.zone < 0 && p.zone === state.current);
          alpha = lit ? 1 : 0.38;
          size = lit ? p.size * 1.25 : p.size;
        }
        ctx.globalAlpha = alpha;
        ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    function local(e) {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 };
    }
    function onMove(e) {
      state.hover = true;
      const { x } = local(e);
      state.zone = zoneOf(x / navScale, nav.spans);
      canvas.style.cursor = state.zone >= 0 ? 'pointer' : 'default';
    }
    function onLeave() {
      state.hover = false;
      state.zone = -1;
    }
    function onClick(e) {
      if (!state.hover) {
        // Touch: the first tap opens the names, the second picks one.
        state.hover = true;
        return;
      }
      const { x } = local(e);
      const zone = zoneOf(x / navScale, nav.spans);
      if (zone >= 0) navigate(sections[zone].pages[0].path);
    }
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('click', onClick);
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('click', onClick);
      window.removeEventListener('resize', resize);
    };
  }, [sections, navigate]);

  return (
    <div className="particle-nav" ref={wrapRef}>
      <canvas ref={canvasRef} aria-hidden="true" />
      {/* Real links for keyboard and screen readers; visible on focus. */}
      <nav className="particle-nav-links" aria-label="Sections">
        {sections.map((s) => (
          <a
            key={s.id}
            href={s.pages[0].path}
            aria-current={s.id === current ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              navigate(s.pages[0].path);
            }}
          >
            {s.label}
          </a>
        ))}
      </nav>
    </div>
  );
}
