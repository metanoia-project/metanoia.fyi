import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { navPoints, pickTargets, zoneOf } from './ParticleNav.jsx';

// Sub-pages of the current section drawn in particles under the logo. On
// arrival the particles fly out of the logo and settle into the names; the
// hovered name lights up and can be clicked.
const COUNT = 700;
const HEIGHT = 56;
const FONT = '300 15px "Helvetica Neue", Helvetica, Arial, sans-serif';
const TRACKING = 3;
const ATTR = 0.06;
const DAMP = 0.8;
const POINT = 1.1;

export default function ParticleSubnav({ pages, currentPath }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const navigate = useNavigate();
  const zoneRef = useRef(-1);
  const active = pages.findIndex((p) => p.path === currentPath);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return undefined;
    const ctx = canvas.getContext('2d');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const text = navPoints(pages.map((p) => p.label), FONT, TRACKING);

    let width = 0;
    let dpr = 1;
    let scale = 1;
    let targets = [];
    function resize() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      width = wrap.clientWidth;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(HEIGHT * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${HEIGHT}px`;
      const span = text.spans.length ? text.spans[text.spans.length - 1].to - text.spans[0].from : 1;
      scale = Math.min(1, (width - 32) / span);
      targets = pickTargets(text.points, COUNT).map((t) => ({
        x: t.x * scale,
        y: t.y,
        zone: zoneOf(t.x, text.spans),
      }));
    }
    resize();

    // Start bunched up above, where the logo is, and fall into place.
    const particles = targets.map((t) => ({
      x: reduce ? t.x : (Math.random() - 0.5) * 40,
      y: reduce ? t.y : -HEIGHT - Math.random() * 30,
      vx: 0,
      vy: 0,
    }));

    let raf = 0;
    function frame() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, HEIGHT);
      ctx.translate(width / 2, HEIGHT / 2);
      ctx.fillStyle = getComputedStyle(canvas).color;
      const zone = zoneRef.current;
      particles.forEach((q, i) => {
        const t = targets[i];
        q.vx = (q.vx + (t.x - q.x) * ATTR) * DAMP;
        q.vy = (q.vy + (t.y - q.y) * ATTR) * DAMP;
        q.x += q.vx;
        q.y += q.vy;
        const lit = t.zone >= 0 && (t.zone === zone || (zone < 0 && t.zone === active));
        ctx.globalAlpha = lit ? 1 : 0.45;
        const size = lit ? POINT * 1.6 : POINT;
        ctx.fillRect(q.x - size / 2, q.y - size / 2, size, size);
      });
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    function zoneAt(e) {
      const r = canvas.getBoundingClientRect();
      return zoneOf((e.clientX - r.left - r.width / 2) / scale, text.spans);
    }
    function onMove(e) {
      zoneRef.current = zoneAt(e);
      canvas.style.cursor = zoneRef.current >= 0 ? 'pointer' : 'default';
    }
    function onLeave() {
      zoneRef.current = -1;
    }
    function onClick(e) {
      const z = zoneAt(e);
      if (z >= 0) navigate(pages[z].path);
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
  }, [pages, navigate, active]);

  return (
    <div className="particle-subnav" ref={wrapRef}>
      <canvas ref={canvasRef} aria-hidden="true" />
      <nav className="particle-nav-links" aria-label="Pages">
        {pages.map((p) => (
          <a
            key={p.path}
            href={p.path}
            aria-current={p.path === currentPath ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              navigate(p.path);
            }}
          >
            {p.label}
          </a>
        ))}
      </nav>
    </div>
  );
}
