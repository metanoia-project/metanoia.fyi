// A black-and-white cutting mat to lay the project index on: outline, ruler ticks with pixel
// numbers, a 40px grid, 30/45/60 degree lines and a small plate (Timothy, 2026-12-17).
import { useEffect, useRef, useState } from 'react';
import PixelText from './PixelText.jsx';

const PAD = 36;

export default function PixelMat({ children, className = '' }) {
  const ref = useRef(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [snap, setSnap] = useState(0); // mat height so grid lines meet from top and bottom
  const [holes, setHoles] = useState([]); // boxes with no grid under them (title, new-project button)

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const read = () => {
      setSize((p) => (p.w === node.offsetWidth && p.h === node.offsetHeight ? p : { w: node.offsetWidth, h: node.offsetHeight }));
      const body = node.querySelector('.pj-mat-body');
      const last = body && body.lastElementChild;
      if (last) {
        const natural = last.getBoundingClientRect().bottom - body.getBoundingClientRect().top;
        const cells = Math.max(14, Math.ceil((natural - PAD + 24) / 40));
        const want = cells * 40 + 2 * PAD;
        setSnap((p) => (p === want ? p : want));
      }
      const base = node.getBoundingClientRect();
      const next = (
        [...node.querySelectorAll('[data-nogrid] svg, [data-nogrid] a, [data-clear]')].map((el) => {
          const r = el.getBoundingClientRect();
          return { x: r.left - base.left - 10, y: r.top - base.top - 10, w: r.width + 20, h: r.height + 20 };
        })
      );
      setHoles((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(node);
    // Holes follow the content: recount when anything inside is added, removed or resized.
    const mo = new MutationObserver(read);
    mo.observe(node, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-nogrid', 'data-clear', 'class'] });
    window.addEventListener('resize', read);
    return () => {
      ro.disconnect();
      mo.disconnect();
      window.removeEventListener('resize', read);
    };
  }, []);

  const { w, h } = size;
  const innerW = w - 2 * PAD;
  const innerH = h - 2 * PAD;
  const ox = PAD;
  const oy = h - PAD;
  const ticks = [];
  if (w > 0) {
    for (let i = 0; i * 4 <= innerW; i += 1) {
      const len = i % 10 === 0 ? 11 : i % 5 === 0 ? 7 : 4;
      const x = ox + i * 4;
      ticks.push(<path key={`h${i}`} d={`M${x} ${PAD - len}V${PAD} M${x} ${h - PAD}V${h - PAD + len}`} />);
    }
    for (let i = 0; i * 4 <= innerH; i += 1) {
      const len = i % 10 === 0 ? 11 : i % 5 === 0 ? 7 : 4;
      const y = oy - i * 4;
      ticks.push(<path key={`v${i}`} d={`M${PAD - len} ${y}H${PAD} M${w - PAD} ${y}H${w - PAD + len}`} />);
    }
  }
  const grid = [];
  const diag = [];
  const nums = [];
  if (w > 0) {
    for (let x = ox + 40; x < w - PAD; x += 40) grid.push(<path key={`gx${x}`} d={`M${x} ${PAD}V${h - PAD}`} />);
    for (let y = oy - 40; y > PAD; y -= 40) grid.push(<path key={`gy${y}`} d={`M${PAD} ${y}H${w - PAD}`} />);
    [30, 45, 60].forEach((a) => {
      const t = Math.tan((a * Math.PI) / 180);
      const len = Math.min(innerW, innerH / t);
      diag.push(<path key={`d${a}`} d={`M${ox} ${oy}L${ox + len} ${oy - len * t}`} />);
    });
    for (let i = 0; i * 40 <= innerW; i += 1) nums.push(<span key={`nx${i}`} className="pj-mat-n" style={{ left: ox + i * 40, top: 9 }}><PixelText text={String(i)} cell={1} /></span>);
    for (let i = 0; i * 40 <= innerH; i += 1) nums.push(<span key={`ny${i}`} className="pj-mat-n" style={{ left: 8, top: oy - i * 40 - 4, transform: "none" }}><PixelText text={String(i)} cell={1} /></span>);
  }

  return (
    <section ref={ref} className={`pj-mat ${className}`} style={snap ? { minHeight: snap } : undefined}>
      {w > 0 ? (
        <svg className="pj-mat-art" width={w} height={h} viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges" aria-hidden="true" fill="currentColor">
          <rect x="1" y="1" width={w - 2} height={h - 2} rx="14" fill="#1f6247" stroke="#0d3a28" strokeWidth="3" />
          <clipPath id="pj-mat-clip"><path clipRule="evenodd" d={`M0 0H${w}V${h}H0Z ${holes.map((q) => `M${q.x} ${q.y}V${q.y + q.h}H${q.x + q.w}V${q.y}Z`).join(" ")}`} /></clipPath>
          <g clipPath="url(#pj-mat-clip)">
          <g stroke="currentColor" strokeOpacity="0.2" strokeWidth="1" fill="none">{grid}</g>
          <g stroke="currentColor" strokeOpacity="0.3" strokeWidth="1" fill="none" strokeDasharray="4 4">{diag}</g>
          </g>
          <g stroke="currentColor" strokeOpacity="0.8" strokeWidth="1" fill="none">
            {ticks}
          </g>
        </svg>
      ) : null}
      {nums}
      <div className="pj-mat-body">{children}</div>
    </section>
  );
}
