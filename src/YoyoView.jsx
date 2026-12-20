// Prototype yo-yo preview: a plain blank drawn from shape, diameter, width and material.
// No colours, finishes or gradients at the prototype stage (Timothy, 2026-12-17).

// Radius (share of max) along the half from the gap (t=0) to the outer face (t=1).
const PROFILES = {
  'Organic (O)': [[0, 0.2], [0.08, 0.45], [0.25, 0.75], [0.5, 0.93], [0.75, 1], [0.92, 0.98], [1, 0.86]],
  'V-shape': [[0, 0.2], [0.1, 0.32], [0.72, 0.96], [0.8, 1], [0.95, 0.99], [1, 0.9]],
  'H-shape': [[0, 0.2], [0.08, 0.3], [0.3, 0.86], [0.38, 0.98], [0.45, 1], [0.95, 1], [1, 0.92]],
  'W-shape': [[0, 0.2], [0.1, 0.3], [0.45, 0.66], [0.55, 0.71], [0.65, 0.96], [0.72, 1], [0.95, 1], [1, 0.92]],
  Butterfly: [[0, 0.2], [0.05, 0.28], [0.15, 0.74], [0.25, 0.95], [0.35, 1], [0.95, 1], [1, 0.93]],
  'Flat / modified': [[0, 0.2], [0.1, 0.35], [0.5, 0.96], [0.58, 1], [0.97, 1], [1, 0.95]],
};

// Smooth monotone curve through the points (no bumps between them).
function radiusAt(points, t) {
  const n = points.length;
  const d = [];
  for (let i = 0; i < n - 1; i += 1) d.push((points[i + 1][1] - points[i][1]) / (points[i + 1][0] - points[i][0]));
  const m = points.map((_, i) => {
    if (i === 0) return d[0];
    if (i === n - 1) return d[n - 2];
    return d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  });
  for (let i = 1; i < n; i += 1) {
    const [t0, r0] = points[i - 1];
    const [t1, r1] = points[i];
    if (t <= t1) {
      const h = t1 - t0;
      const k = (t - t0) / h;
      const k2 = k * k;
      const k3 = k2 * k;
      return (2 * k3 - 3 * k2 + 1) * r0 + (k3 - 2 * k2 + k) * h * m[i - 1] + (-2 * k3 + 3 * k2) * r1 + (k3 - k2) * h * m[i];
    }
  }
  return points[n - 1][1];
}

// Flat tone of the raw material.
function tone(material = '') {
  if (/wood/i.test(material)) return '#b08660';
  if (/plastic|delrin/i.test(material)) return '#ecebe7';
  if (/titanium/i.test(material)) return '#9b9ca0';
  if (/stainless/i.test(material)) return '#b4b6ba';
  return '#c4c6ca';
}

const num = (value, fallback) => {
  const n = parseFloat(value);
  return Number.isFinite(n) ? n : fallback;
};

const PX = 4; // pixels per millimetre
const GAP = 4.5; // string gap, mm
const LINE = '#55575c';
const STEEL = '#8a8d93';

export default function YoyoView({ specs = {} }) {
  const fill = tone(specs.material);
  const rims = /bi-metal/i.test(specs.material || '');
  const D = Math.min(64, Math.max(44, num(specs.diameter, 56)));
  const W = Math.min(52, Math.max(34, num(specs.width, 44)));
  const R = (D / 2) * PX;
  const half = (W / 2) * PX;
  const g = (GAP / 2) * PX;
  const profile = PROFILES[specs.shape] || PROFILES['Organic (O)'];

  const steps = 48;
  const top = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    top.push([g + t * (half - g), radiusAt(profile, t) * R]);
  }
  const halfPath = (sign) =>
    `M ${top.map(([x, r]) => `${sign * x},${-r}`).join(' L ')} L ${top
      .slice()
      .reverse()
      .map(([x, r]) => `${sign * x},${r}`)
      .join(' L ')} Z`;

  const pad = 14;
  const sideW = half * 2 + pad * 2;
  const frontW = R * 2 + pad * 2;
  const H = R * 2 + pad * 2 + 30;
  // Steel rim band on the side view: where the profile is near full radius.
  const rimFrom = top.find(([, r]) => r >= 0.86 * R)?.[0] ?? half;

  return (
    <figure className="yy-view">
      <svg viewBox={`0 0 ${sideW + frontW + 30} ${H}`} role="img" aria-label="Yo-yo prototype preview">
        <g transform={`translate(${sideW / 2}, ${R + pad})`}>
          <rect x={-g} y={-0.08 * R} width={2 * g} height={0.16 * R} fill={STEEL} />
          <path d={halfPath(1)} fill={fill} stroke={LINE} strokeWidth="1.5" strokeLinejoin="round" />
          <path d={halfPath(-1)} fill={fill} stroke={LINE} strokeWidth="1.5" strokeLinejoin="round" />
          {rims
            ? [1, -1].map((sign) => (
                <g key={sign} fill={STEEL}>
                  <rect x={sign > 0 ? rimFrom : -half} y={-R} width={half - rimFrom} height={0.12 * R} />
                  <rect x={sign > 0 ? rimFrom : -half} y={0.88 * R} width={half - rimFrom} height={0.12 * R} />
                </g>
              ))
            : null}
          <text x="0" y={R + pad + 18} textAnchor="middle" className="yy-label">
            {specs.shape || 'Organic (O)'} · W {W} mm
          </text>
        </g>
        <g transform={`translate(${sideW + 30 + frontW / 2}, ${R + pad})`}>
          <circle r={R} fill={fill} stroke={LINE} strokeWidth="1.5" />
          {rims ? <circle r={R * 0.94} fill="none" stroke={STEEL} strokeWidth={R * 0.12} /> : null}
          <circle r={R * 0.86} fill="none" stroke={LINE} strokeOpacity="0.5" strokeWidth="1" />
          <circle r={R * 0.62} fill="none" stroke={LINE} strokeOpacity="0.5" strokeWidth="1" />
          <circle r={R * 0.24} fill="none" stroke={LINE} strokeWidth="1.2" />
          <text x="0" y={R + pad + 18} textAnchor="middle" className="yy-label">
            Ø {D} mm{specs.weight ? ` · ${specs.weight} g` : ''}
          </text>
        </g>
      </svg>
    </figure>
  );
}
