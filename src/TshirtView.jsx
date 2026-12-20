// Prototype T-shirt preview: a plain flat sketch (front and back) drawn from fit,
// sleeves, neckline, length, print placement and label. No colours at the prototype stage.

const LINE = '#55575c';
const FILL = '#eeede9';
const PRINT = '#9a9da3';

// Body measures in sketch units, by fit.
const FITS = {
  Regular: { chest: 100, shoulder: 92 },
  Oversize: { chest: 122, shoulder: 116 },
  Boxy: { chest: 116, shoulder: 104 },
  Slim: { chest: 90, shoulder: 84 },
};
const LENGTHS = { Regular: 150, Cropped: 118, Longline: 178 };

function shirtPath({ fit, sleeve, length }) {
  const f = FITS[fit] || FITS.Regular;
  const L = LENGTHS[length] || LENGTHS.Regular;
  const sh = f.shoulder / 2;
  const ch = f.chest / 2;
  const drop = sleeve === 'Drop shoulder' ? 14 : 0;
  const shY = 14 + drop * 0.4; // shoulder seam height
  const pit = 62 + drop; // armpit height
  const neck = 22;
  if (sleeve === 'Sleeveless') {
    const strap = neck + 12;
    return `M ${-neck},0 L ${-strap},${shY - 6} Q ${-strap},${pit - 6} ${-ch},${pit} L ${-ch},${L} L ${ch},${L} L ${ch},${pit} Q ${strap},${pit - 6} ${strap},${shY - 6} L ${neck},0`;
  }
  const long = sleeve === 'Long';
  const sx = sh + drop; // sleeve root on the shoulder
  const tipX = long ? ch + 40 : ch + 34;
  const tipY = long ? 196 : pit + 14;
  const cuff = long ? 16 : 30;
  return [
    `M ${-neck},0`,
    `L ${-sx},${shY}`,
    `L ${-tipX},${tipY - cuff * 0.3}`,
    `L ${-tipX + cuff * 0.55},${tipY + cuff * 0.55}`,
    `L ${-ch},${pit}`,
    `L ${-ch},${L}`,
    `L ${ch},${L}`,
    `L ${ch},${pit}`,
    `L ${tipX - cuff * 0.55},${tipY + cuff * 0.55}`,
    `L ${tipX},${tipY - cuff * 0.3}`,
    `L ${sx},${shY}`,
    `L ${neck},0`,
  ].join(' ');
}

function Neck({ neck, back }) {
  if (back) return <path d="M -22,0 Q 0,8 22,0" fill="none" stroke={LINE} strokeWidth="1.5" />;
  if (neck === 'V-neck') return <path d="M -22,0 L 0,30 L 22,0" fill="none" stroke={LINE} strokeWidth="1.5" />;
  if (neck === 'Mock neck')
    return <path d="M -22,0 L -22,-10 Q 0,-4 22,-10 L 22,0 Q 0,10 -22,0" fill={FILL} stroke={LINE} strokeWidth="1.5" />;
  if (neck === 'Scoop') return <path d="M -22,0 Q 0,34 22,0" fill="none" stroke={LINE} strokeWidth="1.5" />;
  return <path d="M -22,0 Q 0,18 22,0" fill="none" stroke={LINE} strokeWidth="1.5" />;
}

// Dashed print areas on the front and back views.
function prints(placement, back, specs) {
  if (!placement || specs.print === 'No print') return [];
  const L = LENGTHS[specs.length] || LENGTHS.Regular;
  const front = !back;
  const out = [];
  if (placement === 'All-over') out.push({ x: -40, y: 34, w: 80, h: L - 46 });
  if (front && (placement === 'Front centre' || placement === 'Front and back')) out.push({ x: -26, y: 40, w: 52, h: 46 });
  if (front && placement === 'Left chest') out.push({ x: 10, y: 36, w: 18, h: 16 });
  if (back && (placement === 'Back' || placement === 'Front and back')) out.push({ x: -32, y: 30, w: 64, h: 60 });
  if (front && placement === 'Sleeve') {
    const f = FITS[specs.fit] || FITS.Regular;
    out.push({ x: f.chest / 2 + 6, y: 40, w: 14, h: 12 });
  }
  return out;
}

function Shirt({ specs, back, x }) {
  const L = LENGTHS[specs.length] || LENGTHS.Regular;
  return (
    <g transform={`translate(${x}, 24)`}>
      <path d={shirtPath(specs)} fill={FILL} stroke={LINE} strokeWidth="1.5" strokeLinejoin="round" />
      <Neck neck={specs.neck} back={back} />
      {prints(specs.placement, back, specs).map((r) => (
        <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.w} height={r.h} fill="none" stroke={PRINT} strokeWidth="1.2" strokeDasharray="4 3" />
      ))}
      {back && specs.label && specs.label !== 'No label' && specs.label !== 'Hem tag' ? (
        <rect x="-8" y="6" width="16" height="7" fill="none" stroke={PRINT} strokeWidth="1" />
      ) : null}
      {!back && specs.label === 'Hem tag' ? <rect x="-46" y={L - 16} width="7" height="10" fill="none" stroke={PRINT} strokeWidth="1" /> : null}
      <text x="0" y={L + 22} textAnchor="middle" className="yy-label">
        {back ? 'Back' : 'Front'}
      </text>
    </g>
  );
}

export default function TshirtView({ specs = {} }) {
  const L = LENGTHS[specs.length] || LENGTHS.Regular;
  const H = Math.max(L, specs.sleeve === 'Long' ? 214 : 0) + 80;
  return (
    <figure className="yy-view">
      <svg viewBox={`0 0 460 ${H}`} role="img" aria-label="T-shirt prototype preview">
        <Shirt specs={specs} x={115} />
        <Shirt specs={specs} back x={345} />
        <text x="230" y={H - 6} textAnchor="middle" className="yy-label">
          {[specs.fit || 'Regular', specs.sleeve, specs.neck, specs.density ? `${specs.density} g/m²` : ''].filter(Boolean).join(' · ')}
        </text>
      </svg>
    </figure>
  );
}
