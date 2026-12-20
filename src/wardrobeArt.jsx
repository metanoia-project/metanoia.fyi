// Pixel art for the wardrobe on My items: side-on (SPRITES) and flat front (FLAT)
// drawings of each piece. h hanger, c colour, d shade, l light, w white, g grey, s string.

export const SPRITES = {
  tee: [
    '....hh...',
    '...h..h..',
    '......h..',
    '.....h...',
    '....h....',
    '...ccc...',
    '..ccccc..',
    '.cccccdc.',
    'ccccccdcc',
    'ccccccdcc',
    '.cccccdc.',
    '..ccccdc.',
    '..ccccdc.',
    '..ccccdc.',
    '..ccccdc.',
    '..ccccdc.',
    '..ccccdc.',
    '..dddddd.',
  ],
  hoodie: [
    '.....hh...',
    '....h..h..',
    '.......h..',
    '......h...',
    '.dd..h....',
    'dccd.ccc..',
    'dcccccccc.',
    '.cccccccdc',
    'ccccccccdc',
    'ccccccccdc',
    '.cccccccdc',
    '.cccccccdc',
    '.cccccccdc',
    '.cccccccdc',
    '.cccccccdc',
    '.cccccccdc',
    '.cccccccdc',
    '.cccccccdc',
    '.dddddddd.',
  ],
  jeans: [
    '...hh...',
    '..h..h..',
    '.....h..',
    '....h...',
    '.hhhhhh.',
    '.cccccc.',
    'cccccccd',
    'ccdccccd',
    'ccdccccd',
    'ccdccccd',
    'ccdccccd',
    'ccdccccd',
    'ccdccccd',
    'ccdccccd',
    'ccdccccd',
    'ccdccccd',
    'ccdccccd',
    'ccdccccd',
    'ccdccccd',
    'ccdccccd',
    'ccdccccd',
    'll.lllll',
  ],
  shorts: [
    '...hh...',
    '..h..h..',
    '.....h..',
    '....h...',
    '.hhhhhh.',
    '.cccccc.',
    'cccccccd',
    'ccdccccd',
    'ccdccccd',
    'ccdccccd',
    'ccdccccd',
    'll.lllll',
  ],
  skirt: [
    '...hh...',
    '..h..h..',
    '.....h..',
    '....h...',
    '.hhhhhh.',
    '.cccccc.',
    '.cccccd.',
    'ccccccdc',
    'ccccccdc',
    'cccccccdc',
    'cccccccdc',
    'ddddddddd',
  ],
  sneakers: [
    '.....cccc.......',
    '....cllllc......',
    '...ccllllcc.....',
    '..cccccccccccc..',
    '.ccccccccccccdc.',
    'wwwwwwwwwwwwwwww',
    '.gggggggggggggg.',
  ],
  socks: ['.cc..', '.cc..', '.cd..', '.cd..', '.cddc', '.cccc'],
  yoyo: ['.cc.cc.', 'ccc.ccc', 'cccsccc', 'cdcscdc', 'cccsccc', 'ccc.ccc', '.cc.cc.'],
  glasses: ['dddddd.dddddd', 'dllllddllllld', 'dllllddllllld', '.dddd...dddd.'],
};


// Flat front views for the card: the piece laid out on its own, not the shape
// it takes on the avatar. Written as left halves and mirrored.
const half = (rows) => rows.map((r) => r + [...r].reverse().join(''));
export const FLAT = {
  tee: half([
    '....ccccd.',
    '..ccccccdd',
    '.ccccccccc',
    'cccccccccc',
    'cccccccccc',
    'cccccccccc',
    'ddd.cccccc',
    '....cccccc',
    '....cccccc',
    '....cccccc',
    '....cccccc',
    '....cccccc',
    '....cccccc',
    '....cccccc',
    '....cccccc',
    '....cccccc',
    '....cccccc',
    '....dddddd',
  ]),
  hoodie: half([
    '......cccc',
    '.....ccccc',
    '...cccdddd',
    '.ccccccddd',
    'ccccccccdd',
    'cccccccccl',
    'cccccccccl',
    'cccccccccc',
    'ccc.cccccc',
    'ccc.cccccc',
    'ccc.ccdddd',
    'ccc.ccdccc',
    'ccc.ccdccc',
    'ccc.cccccc',
    'ccc.cccccc',
    'ccc.cccccc',
    'ddd.cccccc',
    '....dddddd',
  ]),
  jeans: half([
    'dddddddddd',
    'cccccccccd',
    'cdcccccccd',
    'ccdccccccd',
    'cccccccccc',
    'cccccccccc',
    'ccccccccc.',
    'cccccccc..',
    'dccccccc..',
    'dccccccc..',
    'dccccccc..',
    'dccccccc..',
    'dccccccc..',
    'dccccccc..',
    'dccccccc..',
    'dccccccc..',
    'dccccccc..',
    'dccccccc..',
    'dccccccc..',
    'dccccccc..',
    'llllllll..',
  ]),
  shorts: half([
    'dddddddddd',
    'cccccccccd',
    'cdcccccccd',
    'ccdccccccd',
    'cccccccccc',
    'ccccccccc.',
    'cccccccc..',
    'dccccccc..',
    'dccccccc..',
    'llllllll..',
  ]),
  skirt: half([
    '..dddddddd',
    '..cccccccc',
    '..cccccccc',
    '.ccccccccc',
    '.ccccccccc',
    'cccccccccc',
    'cccccccccc',
    'cccccccccc',
    'dddddddddd',
  ]),
  socks: [
    '.ccc....ccc.',
    '.ccc....ccc.',
    '.cdc....cdc.',
    '.ccc....ccc.',
    '.ccc....ccc.',
    '.cccc..cccc.',
    'ccccc..ccccc',
    'cccc....cccc',
  ],
  yoyo: half(['...cc', '.cccc', '.cccc', 'ccccs', 'ccccs', '.cccc', '.cccc', '...cc']),
};


export function shade(hex, amount) {
  const n = parseInt(String(hex || '#777777').slice(1), 16);
  const mix = (v) => Math.max(0, Math.min(255, Math.round(amount < 0 ? v * (1 + amount) : v + (255 - v) * amount)));
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

export function Sprite({ rows, colors, cell = 5 }) {
  const w = Math.max(...rows.map((r) => r.length)) * cell;
  const h = rows.length * cell;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges" aria-hidden="true">
      {rows.flatMap((row, y) =>
        [...row].map((ch, x) =>
          colors[ch] ? <rect key={`${x}-${y}`} x={x * cell} y={y * cell} width={cell} height={cell} fill={colors[ch]} /> : null,
        ),
      )}
    </svg>
  );
}


// Accessories as they hang: a pair of sneakers clipped by the heels, the yo-yo
// on its string from a hook.
const pad = (rows, width) =>
  rows.map((r) => {
    const left = Math.floor((width - r.length) / 2);
    return '.'.repeat(left) + r + '.'.repeat(width - r.length - left);
  });

FLAT.sneakers = [...SPRITES.sneakers, '................', ...SPRITES.sneakers];
FLAT.yoyo = [...Array(10).fill('....ss....'), ...FLAT.yoyo];
FLAT.glasses = pad(SPRITES.glasses, 13);
