const SIZE = 256;
const VIEW = 512;
const DIR = '/assets/avatar/';
const PEACH = '#FFDDBD';
const SKIN_SRC = [
  [255, 221, 189],
  [238, 195, 154],
  [132, 126, 135],
];

export const PALETTES = {
  bg: [
    '#F0EEE9',
    '#A47864',
    '#FFBE98',
    '#BB2649',
    '#6667AB',
    '#F5DF4D',
    '#939597',
    '#0F4C81',
    '#FF6F61',
    '#5F4B8B',
    '#88B04B',
    '#F7CAC9',
    '#92A8D1',
    '#964F4C',
  ],
  skin: [PEACH, '#F3B56E', '#C48858', '#8A562E', '#5C3317'],
  hair: [
    '#1A1210',
    '#2C1A12',
    '#4A2E1B',
    '#6B4226',
    '#8D5A32',
    '#C4A36A',
    '#E6C98A',
    '#F2E6D0',
    '#A34A28',
    '#C45C26',
    '#5C1A23',
    '#B8B4B0',
    '#E32636',
    '#FF6B00',
    '#F5D300',
    '#2E8B3A',
    '#2B5BA8',
    '#3D348B',
    '#7A3E9D',
    '#F48FB1',
  ],
  shirt: [
    '#111111',
    '#F5F5F5',
    '#F4EBD7',
    '#B81D4A',
    '#E4572E',
    '#E8B923',
    '#0F7A5A',
    '#1E4FA0',
    '#5A2D82',
    '#7A1840',
    '#C9A227',
    '#127A7A',
    '#C51D6A',
  ],
  denim: ['#0A2F5C', '#1B365D', '#3D5A80', '#6B8BB2', '#9BB0C9', '#1A1A1A'],
  pants: ['#111111', '#B81D4A', '#0F7A5A', '#1E4FA0', '#E4572E', '#F4EBD7'],
  shoes: ['#111111', '#F4EBD7', '#7A1840', '#1E4FA0', '#C9A227'],
  socks: ['#F5F5F5', '#111111', '#8A8A8A', '#E32636', '#FF6B00', '#F5D300', '#2E8B3A', '#2B5BA8', '#7A3E9D', '#F48FB1'],
  string: [
    '#F5F5F5',
    '#F5E800',
    '#FF5AB8',
    '#39FF14',
    '#FF6B00',
    '#00D4FF',
    '#1A1A1A',
  ],
  yoyo: [
    '#111111',
    '#F5F5F5',
    '#8B8E90',
    '#1EC8C3',
    '#C4A36A',
    '#E87722',
    '#6B3E26',
  ],
  glassesFrame: ['#1A1A1A', '#FBF236', '#F0F0F0', '#E23B32', '#2F5FA8', '#8A8A8A'],
  glassesLens: ['#CBDCFC', '#F4F4F4', '#70EA00', '#E8A0B8', '#2F5FA8', '#111111'],
  print: ['#F5F5F5', '#111111', '#E32636', '#FF6B00', '#F5D300', '#2E8B3A', '#2B5BA8', '#7A3E9D', '#F48FB1', '#C9A227'],
};

const BEARDS = {
  1: [
    { id: '1', file: 'beard-1.png', name: 'style 1' },
    { id: '1-long', file: 'beard-1-long.png', name: 'style 2' },
  ],
  2: [
    { id: '2', file: 'beard-2.png', name: 'style 1' },
    { id: '2-long', file: 'beard-2-long.png', name: 'style 2' },
    { id: '2-super', file: 'beard-2-super.png', name: 'style 3' },
  ],
  3: [{ id: '3', file: 'beard-3.png', name: 'style 1' }],
  4: [],
};

export function beardsFor(face) {
  return BEARDS[Number(face)] || [];
}

export function glassesFile(face, shape) {
  if (!shape) return null;
  const n = Number(face);
  if (n === 4) return null;
  const group = n === 1 ? '1' : '23';
  return `glasses-${group}-${shape}.png`;
}

export const GROUPS = [
  { id: 'bg', name: 'background', optional: true, palette: 'bg' },
  { id: 'skin', name: 'Base', palette: 'skin' },
  {
    id: 'face',
    name: 'face',
    options: ['1', '2', '3', '4'].map((id) => ({
      id,
      file: `face-${id}.png`,
      name: `style ${id}`,
    })),
  },
  {
    id: 'hair',
    name: 'hair',
    optional: true,
    palette: 'hair',
    options: [
      { id: '1', file: 'hair-1.png', name: 'style 1' },
      { id: '2', file: 'hair-2.png', name: 'style 2' },
      { id: '3', file: 'hair-3.png', name: 'style 3' },
      { id: '4', file: 'hair-4.png', name: 'style 4' },
      { id: '5', file: 'hair-5.png', name: 'style 5' },
      { id: '6', file: 'hair-6.png', name: 'style 6' },
      { id: '7', file: 'hair-7.png', name: 'style 7' },
    ],
  },
  { id: 'shave', name: 'stubble', optional: true },
  { id: 'beard', name: 'beard', optional: true, palette: 'hair' },
  { id: 'mustache', name: 'mustache', optional: true, palette: 'hair' },
  { id: 'glasses', name: 'glasses', optional: true },
  { id: 'glassesFrame', name: 'frame', palette: 'glassesFrame' },
  { id: 'glassesLens', name: 'lens', palette: 'glassesLens' },
  { id: 'cig', name: 'cigarette', optional: true },
  {
    id: 'tops',
    name: 'tops',
    optional: true,
    options: [
      { id: 'tee', name: 'T-shirt' },
      { id: 'dress', name: 'dress' },
      { id: 'hoodie', name: 'hoodie' },
      { id: 'longsleeve', name: 'long sleeve' },
    ],
  },
  { id: 'topsStyle', name: 'style', optional: true, palette: 'shirt' },
  { id: 'print', name: 'print', palette: 'print' },
  {
    id: 'pants',
    name: 'bottoms',
    optional: true,
    palette: 'pants',
    options: [
      { id: 'jeans', file: 'jeans.png', name: 'jeans' },
      { id: 'pants', file: 'jeans.png', name: 'pants' },
      { id: 'denimshorts', file: 'shorts.png', name: 'denim shorts' },
      { id: 'shorts', file: 'shorts.png', name: 'shorts' },
      { id: 'skirt', file: 'skirt.png', name: 'skirt' },
    ],
  },
  {
    id: 'socks',
    name: 'socks',
    optional: true,
    palette: 'socks',
    options: [{ id: 'on', file: 'socks.png', name: 'style' }],
  },
  {
    id: 'shoes',
    name: 'sneakers',
    optional: true,
    palette: 'shoes',
    options: [{ id: 'on', file: 'sneakers.png', name: 'style' }],
  },
  {
    id: 'string',
    name: 'string',
    optional: true,
    palette: 'string',
    options: [{ id: 'on', file: 'string.png', name: 'style' }],
  },
  {
    id: 'yoyo',
    name: 'yo-yo',
    optional: true,
    palette: 'yoyo',
    options: [{ id: 'on', file: 'yoyo.png', name: 'style' }],
  },
];

export function optionsFor(group, traits) {
  const face = Number(traits?.face || '4');
  if (group.id === 'shave') {
    const style = traits?.hairStyle;
    if (style !== '5' && style !== '7') return [];
    return [
      { id: 'natural', name: 'stubble' },
      { id: 'dye', name: 'dye' },
    ];
  }
  if (group.id === 'beard') {
    return beardsFor(face).map((row) => ({ id: row.id, file: row.file, name: row.name }));
  }
  if (group.id === 'mustache') {
    if (face === 4) return [];
    return [{ id: 'on', file: `mustache-${face}.png`, name: 'style' }];
  }
  if (group.id === 'cig') {
    if (face === 4) return [];
    return [{ id: 'on', file: `cig-${face}.png`, name: 'style' }];
  }
  if (group.id === 'glasses') {
    if (face === 1) {
      return [
        { id: 'round', file: 'glasses-1-round.png', name: 'style 1' },
        { id: 'square', file: 'glasses-1-square.png', name: 'style 2' },
      ];
    }
    if (face === 2 || face === 3) {
      return [
        { id: 'round', file: 'glasses-23-round.png', name: 'style 1' },
        { id: 'square', file: 'glasses-23-square.png', name: 'style 2' },
      ];
    }
    return [];
  }
  if (group.id === 'topsStyle') {
    const kind = traits?.tops;
    if (kind === 'tee') {
      return [
        { id: 'plain', file: 'shirt.png', name: 'T-shirt' },
        { id: 'logo', file: 'shirt-logo.png', name: 'logo T-shirt' },
      ];
    }
    if (kind === 'dress') {
      return ['3', '4', '5', '6', '7', '8'].map((id, index) => ({
        id,
        file: `shirt-${id}.png`,
        name: `style ${index + 1}`,
      }));
    }
    if (kind === 'hoodie') {
      return [
        { id: '1', file: 'hoodie-1.png', name: 'hood on' },
        { id: '2', file: 'hoodie-2.png', name: 'hood off' },
      ];
    }
    if (kind === 'longsleeve') {
      return [{ id: '1', file: 'hoodie-3.png', name: 'style' }];
    }
    return [];
  }
  if (group.id === 'pants' && traits?.tops === 'dress') {
    return (group.options || []).filter((option) => option.id !== 'skirt');
  }
  return group.options || [];
}

export function paletteFor(group, traits) {
  if (group.id === 'pants') {
    const kind = traits?.bottoms || traits?.pantsStyle;
    if (kind === 'jeans' || kind === 'denimshorts') return 'denim';
    if (kind === 'pants' || kind === 'shorts') return 'pants';
    return null;
  }
  return group.palette || null;
}

export function selectedOf(group, traits) {
  const t = traits || {};
  if (group.id === 'bg') return t.bg ? 'on' : null;
  if (group.id === 'face') return t.face;
  if (group.id === 'hair') return t.hairStyle;
  if (group.id === 'shave') return t.shave || null;
  if (group.id === 'beard') return t.beard;
  if (group.id === 'mustache') return t.mustache ? 'on' : null;
  if (group.id === 'glasses') return t.glasses;
  if (group.id === 'cig') return t.cig ? 'on' : null;
  if (group.id === 'tops') return t.tops || null;
  if (group.id === 'topsStyle') return t.topsStyle || null;
  if (group.id === 'pants') return t.bottoms || t.pantsStyle || (t.pants ? 'jeans' : null);
  if (group.id === 'socks') return t.socks ? 'on' : null;
  if (group.id === 'shoes') return t.shoes ? 'on' : null;
  if (group.id === 'string') return t.string ? 'on' : null;
  if (group.id === 'yoyo') return t.yoyo ? 'on' : null;
  return null;
}

export function colorOf(group, traits) {
  if (!group.palette) return null;
  if (group.id === 'bg') return traits.bg;
  if (group.id === 'skin') return traits.skin;
  if (group.id === 'hair') {
    if (traits.hairStyle === '5' && traits.shave !== 'dye') return null;
    return traits.hair;
  }
  if (group.id === 'beard') return traits.beard ? traits.beardColor : null;
  if (group.id === 'mustache') return traits.mustache ? traits.mustacheColor : null;
  if (group.id === 'topsStyle') return traits.tops ? traits.shirt : null;
  if (group.id === 'pants') {
    const kind = traits.bottoms || traits.pantsStyle;
    if (!kind || kind === 'skirt') return null;
    return traits.pants;
  }
  if (group.id === 'shoes') return traits.shoes;
  if (group.id === 'socks') return traits.socks || null;
  if (group.id === 'string') return traits.string;
  if (group.id === 'yoyo') return traits.yoyo;
  if (group.id === 'glassesFrame') return traits.glassesFrame;
  if (group.id === 'glassesLens') return traits.glassesLens;
  if (group.id === 'print') return traits.tops === 'tee' && traits.topsStyle === 'logo' ? traits.print || '#F5F5F5' : null;
  return null;
}

export function applyPick(traits, groupId, optionId) {
  const next = { ...traits };
  if (groupId === 'bg') next.bg = optionId;
  if (groupId === 'face') next.face = optionId || '4';
  if (groupId === 'hair') {
    next.hairStyle = optionId || null;
    next.hair = optionId ? traits.hair || DEFAULTS.hair : null;
    if (optionId === '5' || optionId === '7') {
      next.shave = traits.shave === 'dye' ? 'dye' : 'natural';
    } else {
      next.shave = null;
    }
  }
  if (groupId === 'shave') next.shave = optionId || 'natural';
  if (groupId === 'beard') {
    next.beard = optionId || null;
    next.beardColor = optionId ? traits.beardColor || DEFAULTS.beardColor : null;
  }
  if (groupId === 'mustache') {
    next.mustache = optionId === 'on';
    next.mustacheColor = optionId === 'on' ? traits.mustacheColor || DEFAULTS.mustacheColor : null;
  }
  if (groupId === 'glasses') {
    next.glasses = optionId || null;
    if (optionId) {
      next.glassesFrame = traits.glassesFrame || DEFAULTS.glassesFrame;
      next.glassesLens = traits.glassesLens || DEFAULTS.glassesLens;
    }
  }
  if (groupId === 'cig') next.cig = optionId === 'on';
  if (groupId === 'tops') {
    next.tops = optionId || null;
    if (!optionId) {
      next.topsStyle = null;
      next.shirt = null;
      next.shirtKind = null;
      next.shirtLogo = false;
      next.hoodie = null;
    } else if (optionId === 'tee') next.topsStyle = traits.topsStyle === 'plain' || traits.topsStyle === 'logo' ? traits.topsStyle : 'logo';
    else if (optionId === 'dress') {
      next.topsStyle = ['3', '4', '5', '6', '7', '8'].includes(traits.topsStyle) ? traits.topsStyle : '3';
      if ((traits.bottoms || traits.pantsStyle) === 'skirt') {
        next.bottoms = null;
        next.pantsStyle = null;
        next.pants = null;
      }
    }
    else if (optionId === 'hoodie') next.topsStyle = traits.topsStyle === '2' ? '2' : '1';
    else if (optionId === 'longsleeve') next.topsStyle = '1';
    else next.topsStyle = null;
  }
  if (groupId === 'topsStyle') next.topsStyle = optionId || null;
  if (groupId === 'pants') {
    if (!optionId) {
      next.bottoms = null;
      next.pants = null;
      next.pantsStyle = null;
    } else if (optionId === 'skirt' && (next.tops || traits.tops) === 'dress') {
      next.bottoms = null;
      next.pants = null;
      next.pantsStyle = null;
    } else {
      next.bottoms = optionId;
    }
  }
  if (groupId === 'socks') next.socks = optionId ? traits.socks || '#F5F5F5' : null;
  if (groupId === 'shoes') next.shoes = optionId ? traits.shoes || DEFAULTS.shoes : null;
  if (groupId === 'string') next.string = optionId ? traits.string || DEFAULTS.string : null;
  if (groupId === 'yoyo') next.yoyo = optionId ? traits.yoyo || DEFAULTS.yoyo : null;
  return normalize(next);
}

export function applyColor(traits, groupId, hex) {
  const next = { ...traits };
  if (groupId === 'bg') next.bg = hex;
  if (groupId === 'skin') next.skin = hex;
  if (groupId === 'hair') next.hair = hex;
  if (groupId === 'beard') next.beardColor = hex;
  if (groupId === 'mustache') next.mustacheColor = hex;
  if (groupId === 'topsStyle') {
    next.shirt = hex;
    // keep the print readable: if it would blend into the new shirt colour, switch it to black or white
    const lum = (c) => {
      const rgb = hexToRgb(c);
      return rgb ? 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2] : 0;
    };
    const shirtLum = lum(hex);
    if (Math.abs(shirtLum - lum(traits.print || '#F5F5F5')) < 90) {
      next.print = shirtLum > 128 ? '#111111' : '#F5F5F5';
    }
  }
  if (groupId === 'pants') next.pants = hex;
  if (groupId === 'shoes') next.shoes = hex;
  if (groupId === 'socks') next.socks = hex;
  if (groupId === 'string') next.string = hex;
  if (groupId === 'yoyo') next.yoyo = hex;
  if (groupId === 'glassesFrame') next.glassesFrame = hex;
  if (groupId === 'glassesLens') next.glassesLens = hex;
  if (groupId === 'print') next.print = hex;
  return normalize(next);
}

export const SLOTS = [
  { id: 'bg', kind: 'color', optional: true, palette: 'bg', color: '#0F4C81', name: 'background' },
  { id: 'body', kind: 'choice', options: ['human', 'cyber'], value: 'human', name: 'body' },
  { id: 'skin', kind: 'color', optional: false, palette: 'skin', color: PEACH, name: 'skin' },
  { id: 'face', kind: 'choice', options: ['1', '2', '3', '4'], value: '4', name: 'face' },
  { id: 'head', kind: 'toggle', optional: true, name: 'cyborg' },
  { id: 'hairStyle', kind: 'choice', options: ['1', '2', '3', '4', '5', '6', '7'], optional: true, value: '1', name: 'hair' },
  { id: 'hair', kind: 'color', optional: true, palette: 'hair', color: '#2C1A12', name: 'hair dye' },
  { id: 'beard', kind: 'beard', optional: true, name: 'beard' },
  { id: 'mustache', kind: 'toggle', optional: true, name: 'mustache' },
  { id: 'glasses', kind: 'choice', options: ['round', 'square'], optional: true, name: 'glasses' },
  { id: 'glassesFrame', kind: 'color', optional: true, palette: 'glassesFrame', color: '#1A1A1A', name: 'frame' },
  { id: 'glassesLens', kind: 'color', optional: true, palette: 'glassesLens', color: '#CBDCFC', name: 'lens' },
  { id: 'print', kind: 'color', optional: true, palette: 'print', color: '#F5F5F5', name: 'print' },
  { id: 'cig', kind: 'toggle', optional: true, name: 'cigarette' },
  { id: 'shirt', kind: 'color', optional: true, palette: 'shirt', color: '#111111', name: 'shirt' },
  { id: 'shirtLogo', kind: 'toggle', optional: true, name: 'logo' },
  { id: 'pants', kind: 'color', optional: true, palette: 'pants', color: '#1B365D', name: 'jeans' },
  { id: 'shoes', kind: 'color', optional: true, palette: 'shoes', color: '#111111', name: 'sneakers' },
  { id: 'string', kind: 'color', optional: true, palette: 'string', color: '#F5F5F5', name: 'string' },
  { id: 'yoyo', kind: 'color', optional: true, palette: 'yoyo', color: '#8B8E90', name: 'yo-yo' },
  { id: 'shirtKind', kind: 'choice', options: ['plain', 'logo', '3', '4', '5', '6', '7', '8'], optional: true, value: 'logo', name: 'shirt kind' },
  { id: 'pantsStyle', kind: 'choice', options: ['jeans', 'shorts', 'skirt'], optional: true, value: 'jeans', name: 'pants' },
  { id: 'bottoms', kind: 'choice', options: ['jeans', 'pants', 'denimshorts', 'shorts', 'skirt'], optional: true, value: 'jeans', name: 'bottoms' },
  { id: 'hoodie', kind: 'choice', options: ['1', '2', '3'], optional: true, name: 'hoodie' },
  { id: 'socks', kind: 'color', optional: true, palette: 'socks', color: '#F5F5F5', name: 'socks' },
  { id: 'beardColor', kind: 'color', optional: true, palette: 'hair', color: '#2C1A12', name: 'beard dye' },
  { id: 'mustacheColor', kind: 'color', optional: true, palette: 'hair', color: '#2C1A12', name: 'mustache dye' },
  { id: 'tops', kind: 'choice', options: ['tee', 'dress', 'hoodie', 'longsleeve'], optional: true, value: 'tee', name: 'tops' },
  { id: 'topsStyle', kind: 'choice', options: ['plain', 'logo', '1', '2', '3', '4', '5', '6', '7', '8'], optional: true, value: 'logo', name: 'tops style' },
  { id: 'shave', kind: 'choice', options: ['natural', 'dye'], optional: true, value: 'natural', name: 'stubble' },
];

const FILES = [
  'base.png',
  'base-cyber.png',
  'cyborg-head.png',
  'face-1.png',
  'face-2.png',
  'face-3.png',
  'face-4.png',
  'hair-1.png',
  'hair-2.png',
  'hair-3.png',
  'hair-4.png',
  'hair-5.png',
  'hair-6.png',
  'hair-7.png',
  'jeans.png',
  'shorts.png',
  'skirt.png',
  'socks.png',
  'shirt.png',
  'shirt-logo.png',
  'shirt-3.png',
  'shirt-4.png',
  'shirt-5.png',
  'shirt-6.png',
  'shirt-7.png',
  'shirt-8.png',
  'hoodie-1.png',
  'hoodie-2.png',
  'hoodie-3.png',
  'sneakers.png',
  'string.png',
  'yoyo.png',
  'beard-1.png',
  'beard-1-long.png',
  'beard-2.png',
  'beard-2-long.png',
  'beard-2-super.png',
  'beard-3.png',
  'mustache-1.png',
  'mustache-2.png',
  'mustache-3.png',
  'cig-1.png',
  'cig-2.png',
  'cig-3.png',
  'glasses-1-round.png',
  'glasses-1-square.png',
  'glasses-23-round.png',
  'glasses-23-square.png',
];

const cache = new Map();
const tinted = new Map();
let ready;

function hexToRgb(hex) {
  const n = String(hex || '').replace('#', '');
  if (n.length !== 6) return null;
  return [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)];
}

function nearest(palette, hex) {
  const list = PALETTES[palette];
  if (!list?.length) return hex;
  const want = String(hex || '').toUpperCase();
  if (list.includes(want)) return want;
  const rgb = hexToRgb(want);
  if (!rgb) return list[0];
  let best = list[0];
  let dist = Infinity;
  for (const item of list) {
    const c = hexToRgb(item);
    const d = (c[0] - rgb[0]) ** 2 + (c[1] - rgb[1]) ** 2 + (c[2] - rgb[2]) ** 2;
    if (d < dist) {
      dist = d;
      best = item;
    }
  }
  return best;
}

function asColor(slot, value) {
  if (value == null || value === 'none' || value === false) return null;
  if (typeof value === 'string' && value.charAt(0) === '#' && hexToRgb(value)) {
    return nearest(slot.palette, value.toUpperCase());
  }
  return slot.color ? nearest(slot.palette, slot.color) : null;
}

const DEFAULTS = {
  bg: '#0F4C81',
  body: 'human',
  skin: PEACH,
  face: '4',
  head: false,
  hairStyle: '1',
  hair: '#2C1A12',
  shave: null,
  beard: null,
  beardColor: '#2C1A12',
  mustache: false,
  mustacheColor: '#2C1A12',
  glasses: null,
  glassesFrame: '#1A1A1A',
  glassesLens: '#CBDCFC',
  print: '#F5F5F5',
  cig: false,
  shirt: '#111111',
  shirtLogo: true,
  shirtKind: 'logo',
  tops: 'tee',
  topsStyle: 'logo',
  pants: '#1B365D',
  pantsStyle: 'jeans',
  bottoms: 'jeans',
  hoodie: null,
  socks: null,
  shoes: '#111111',
  string: '#F5F5F5',
  yoyo: '#8B8E90',
};

function offValue(value) {
  return value == null || value === false || value === 'none' || value === 'off';
}

function bottomsPaletteName(kind) {
  if (kind === 'jeans' || kind === 'denimshorts') return 'denim';
  if (kind === 'pants' || kind === 'shorts') return 'pants';
  return null;
}

function syncBottoms(out) {
  if (out.bottoms === 'leggings') out.bottoms = 'pants';
  if (!out.bottoms) {
    if (out.pantsStyle === 'skirt') out.bottoms = 'skirt';
    else if (out.pantsStyle === 'shorts') out.bottoms = 'shorts';
    else if (out.pantsStyle === 'jeans' || out.pants) out.bottoms = 'jeans';
  }
  if (!out.bottoms) {
    out.pantsStyle = null;
    out.pants = null;
    return;
  }
  if (out.bottoms === 'denimshorts' || out.bottoms === 'shorts') out.pantsStyle = 'shorts';
  else if (out.bottoms === 'skirt') out.pantsStyle = 'skirt';
  else out.pantsStyle = 'jeans';
  const pal = bottomsPaletteName(out.bottoms);
  if (!pal) {
    out.pants = null;
    return;
  }
  out.pants = asColor(
    { palette: pal, color: pal === 'denim' ? '#1B365D' : '#111111' },
    out.pants || (pal === 'denim' ? '#1B365D' : '#111111'),
  );
}

function syncTops(out) {
  if (!out.tops) {
    if (out.hoodie === '3') out.tops = 'longsleeve';
    else if (out.hoodie === '1' || out.hoodie === '2') {
      out.tops = 'hoodie';
      out.topsStyle = out.hoodie;
    } else if (['3', '4', '5', '6', '7', '8'].includes(out.shirtKind)) {
      out.tops = 'dress';
      out.topsStyle = out.shirtKind;
    } else if (out.shirtKind === 'plain' || out.shirtKind === 'logo' || out.shirt) {
      out.tops = 'tee';
      out.topsStyle = out.shirtLogo || out.shirtKind === 'logo' ? 'logo' : 'plain';
    }
  }
  out.shirtKind = null;
  out.shirtLogo = false;
  out.hoodie = null;
  if (!out.tops) {
    out.topsStyle = null;
    out.shirt = null;
    return;
  }
  if (out.tops === 'tee') {
    if (out.topsStyle !== 'plain' && out.topsStyle !== 'logo') out.topsStyle = 'logo';
    out.shirtKind = out.topsStyle;
    out.shirtLogo = out.topsStyle === 'logo';
    if (!out.shirt) out.shirt = DEFAULTS.shirt;
    return;
  }
  if (out.tops === 'dress') {
    if (!['3', '4', '5', '6', '7', '8'].includes(out.topsStyle)) out.topsStyle = '3';
    out.shirtKind = out.topsStyle;
    if (!out.shirt) out.shirt = DEFAULTS.shirt;
    return;
  }
  if (out.tops === 'hoodie') {
    out.topsStyle = out.topsStyle === '2' ? '2' : '1';
    out.hoodie = out.topsStyle;
    if (!out.shirt) out.shirt = DEFAULTS.shirt;
    return;
  }
  if (out.tops === 'longsleeve') {
    out.topsStyle = '1';
    out.hoodie = '3';
    if (!out.shirt) out.shirt = DEFAULTS.shirt;
  }
}

export function normalize(saved) {
  const src = saved && typeof saved === 'object' ? saved : {};
  const out = { ...DEFAULTS };
  for (const s of SLOTS) {
    if (!(s.id in src)) continue;
    const raw = src[s.id];
    if (s.kind === 'color') {
      if (s.id === 'pants' && typeof raw === 'string' && raw.charAt(0) === '#') {
        out[s.id] = raw.toUpperCase();
        continue;
      }
      out[s.id] = asColor(s, raw);
      continue;
    }
    if (s.kind === 'choice') {
      if (offValue(raw)) {
        out[s.id] = s.optional ? null : s.value;
        continue;
      }
      const val = String(raw);
      out[s.id] = s.options.includes(val) ? val : s.value || s.options[0];
      continue;
    }
    if (s.kind === 'toggle') {
      out[s.id] = !offValue(raw);
      continue;
    }
    if (s.kind === 'beard') {
      out[s.id] = offValue(raw) ? null : String(raw);
    }
  }
  if (!out.hairStyle) out.hair = null;
  else if (!out.hair) out.hair = DEFAULTS.hair;
  if (out.hairStyle === '5' || out.hairStyle === '7') {
    out.shave = out.shave === 'dye' ? 'dye' : 'natural';
  } else {
    out.shave = null;
  }
  const allowed = new Set(beardsFor(out.face).map((row) => row.id));
  if (out.beard && !allowed.has(out.beard)) out.beard = null;
  out.body = 'human';
  out.head = false;
  if (Number(out.face) === 4) {
    out.mustache = false;
    out.cig = false;
    out.glasses = null;
  }
  if (!out.beard) out.beardColor = null;
  else if (!out.beardColor) out.beardColor = DEFAULTS.beardColor;
  if (!out.mustache) out.mustacheColor = null;
  else if (!out.mustacheColor) out.mustacheColor = DEFAULTS.mustacheColor;
  if (!out.shirtKind) {
    if (!out.shirt) out.shirtKind = null;
    else out.shirtKind = out.shirtLogo ? 'logo' : 'plain';
  }
  if (out.shirtKind === 'logo') out.shirtLogo = true;
  if (out.shirtKind && out.shirtKind !== 'logo') out.shirtLogo = false;
  if (!('tops' in src)) out.tops = null;
  if (!('topsStyle' in src)) out.topsStyle = null;
  if (!('bottoms' in src)) out.bottoms = null;
  syncTops(out);
  syncBottoms(out);
  if (out.tops === 'dress' && out.bottoms === 'skirt') {
    out.bottoms = null;
    out.pantsStyle = null;
    out.pants = null;
  }
  // Nobody goes without bottoms: only a dress may be worn without them.
  if (!out.bottoms && bottomsRequired(out)) {
    out.bottoms = 'jeans';
    syncBottoms(out);
  }
  return out;
}

export function bottomsRequired(traits) {
  return traits?.tops !== 'dress';
}

function loadImage(src) {
  if (cache.has(src)) return cache.get(src);
  const p = new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(src));
    img.src = DIR + src;
  });
  cache.set(src, p);
  return p;
}

function preload() {
  if (!ready) ready = Promise.all(FILES.map(loadImage));
  return ready;
}

export async function drawThumb(canvas, file, skipWhite = false) {
  const img = await loadImage(file);
  const src = document.createElement('canvas');
  src.width = SIZE;
  src.height = SIZE;
  const sctx = src.getContext('2d');
  sctx.imageSmoothingEnabled = false;
  sctx.drawImage(img, 0, 0);
  const data = sctx.getImageData(0, 0, SIZE, SIZE);
  const d = data.data;
  let minX = SIZE;
  let minY = SIZE;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const i = (y * SIZE + x) * 4;
      if (d[i + 3] < 10) continue;
      if (skipWhite && isWhite(d[i], d[i + 1], d[i + 2])) {
        d[i + 3] = 0;
        continue;
      }
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }
  if (skipWhite) sctx.putImageData(data, 0, 0);
  const view = 64;
  canvas.width = view;
  canvas.height = view;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, view, view);
  ctx.fillStyle = '#111111';
  ctx.fillRect(0, 0, view, view);
  if (maxX < minX) return;
  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  const pad = 4;
  const scale = Math.max(1, Math.floor(Math.min((view - pad * 2) / bw, (view - pad * 2) / bh)));
  const dw = bw * scale;
  const dh = bh * scale;
  const dx = Math.floor((view - dw) / 2);
  const dy = Math.floor((view - dh) / 2);
  ctx.drawImage(src, minX, minY, bw, bh, dx, dy, dw, dh);
}

function isInk(r, g, b) {
  return r < 28 && g < 28 && b < 28;
}

function isWhite(r, g, b) {
  return r > 248 && g > 248 && b > 248;
}

function isSkin(r, g, b) {
  return SKIN_SRC.some(
    ([sr, sg, sb]) => Math.abs(r - sr) < 28 && Math.abs(g - sg) < 28 && Math.abs(b - sb) < 28,
  );
}

function isNose(r, g, b) {
  return Math.abs(r - 217) < 32 && Math.abs(g - 160) < 32 && Math.abs(b - 102) < 32;
}

function isLens(r, g, b) {
  return r > 170 && g > 190 && b > 220 && b >= g && g >= r - 10;
}

function isPeach(r, g, b) {
  return (
    (Math.abs(r - 255) < 22 && Math.abs(g - 221) < 22 && Math.abs(b - 189) < 22) ||
    (Math.abs(r - 238) < 22 && Math.abs(g - 195) < 22 && Math.abs(b - 154) < 22)
  );
}

function recolor(data, target, { keepInk = false, skipWhite = false, keepWhite = false, vivid = false, flat: forceFlat = false } = {}) {
  const d = data.data;
  let lumSum = 0;
  let lumN = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 10) continue;
    if (skipWhite && isWhite(d[i], d[i + 1], d[i + 2])) continue;
    if (keepWhite && isWhite(d[i], d[i + 1], d[i + 2])) continue;
    if (keepInk && isInk(d[i], d[i + 1], d[i + 2])) continue;
    lumSum += (d[i] + d[i + 1] + d[i + 2]) / 3;
    lumN += 1;
  }
  const median = lumN ? lumSum / lumN : 255;
  const flat = forceFlat || (!vivid && median < 48);
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 10) continue;
    if (skipWhite && isWhite(d[i], d[i + 1], d[i + 2])) {
      d[i + 3] = 0;
      continue;
    }
    if (keepWhite && isWhite(d[i], d[i + 1], d[i + 2])) continue;
    if (keepInk && isInk(d[i], d[i + 1], d[i + 2])) continue;
    if (flat) {
      d[i] = target[0];
      d[i + 1] = target[1];
      d[i + 2] = target[2];
      continue;
    }
    if (vivid) {
      const lum = (d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722) / 255;
      const t = Math.min(1.2, Math.max(0.14, (lum - 0.42) * 1.75 + 0.52));
      d[i] = Math.min(255, Math.round(target[0] * t));
      d[i + 1] = Math.min(255, Math.round(target[1] * t));
      d[i + 2] = Math.min(255, Math.round(target[2] * t));
      continue;
    }
    const k = 0.4 + 0.6 * (Math.max(d[i], d[i + 1], d[i + 2]) / 255);
    d[i] = Math.min(255, Math.round(target[0] * k));
    d[i + 1] = Math.min(255, Math.round(target[1] * k));
    d[i + 2] = Math.min(255, Math.round(target[2] * k));
  }
}

// Only the white print of a layer (e.g. the logo on a T-shirt), in the given colour.
async function paintPrint(src, hex) {
  const key = `print|${src}|${hex}`;
  if (tinted.has(key)) return tinted.get(key);
  const img = await loadImage(src);
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, SIZE, SIZE);
  const d = data.data;
  const rgb = hexToRgb(hex) || [255, 255, 255];
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 10) continue;
    if (!isWhite(d[i], d[i + 1], d[i + 2])) {
      d[i + 3] = 0;
      continue;
    }
    [d[i], d[i + 1], d[i + 2]] = rgb;
  }
  ctx.putImageData(data, 0, 0);
  tinted.set(key, canvas);
  return canvas;
}

async function drawFile(ctx, src) {
  const img = await loadImage(src);
  ctx.drawImage(img, 0, 0);
}

async function layerCanvas(src, hex, opts = {}) {
  const key = [src, hex || '', JSON.stringify(opts)].join('|');
  if (tinted.has(key)) return tinted.get(key);
  const img = await loadImage(src);
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0);
  const rgb = hexToRgb(hex);
  if (rgb) {
    const data = ctx.getImageData(0, 0, SIZE, SIZE);
    recolor(data, rgb, opts);
    ctx.putImageData(data, 0, 0);
  }
  tinted.set(key, canvas);
  return canvas;
}

async function paintHair(src, hairHex, skinHex, style, shave) {
  const shaved = style === '5' || style === '7';
  const dyeShave = shaved && shave === 'dye';
  const key = `hair|${src}|${hairHex}|${skinHex}|${style || ''}|${shave || ''}`;
  if (tinted.has(key)) return tinted.get(key);
  const img = await loadImage(src);
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0);
  const hair = hexToRgb(hairHex);
  const skin = hexToRgb(skinHex);
  const data = ctx.getImageData(0, 0, SIZE, SIZE);
  const d = data.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 10) continue;
    if (isInk(d[i], d[i + 1], d[i + 2])) continue;
    if (isPeach(d[i], d[i + 1], d[i + 2]) && shaved) {
      if (dyeShave && hair) {
        const shade = 0.58;
        d[i] = Math.min(255, Math.round(hair[0] * shade));
        d[i + 1] = Math.min(255, Math.round(hair[1] * shade));
        d[i + 2] = Math.min(255, Math.round(hair[2] * shade));
        continue;
      }
      if (skin) {
        const shade = 0.86;
        d[i] = Math.min(255, Math.round(skin[0] * shade));
        d[i + 1] = Math.min(255, Math.round(skin[1] * shade));
        d[i + 2] = Math.min(255, Math.round(skin[2] * shade));
      }
      continue;
    }
    if (isPeach(d[i], d[i + 1], d[i + 2]) && skin) {
      d[i] = skin[0];
      d[i + 1] = skin[1];
      d[i + 2] = skin[2];
      continue;
    }
    if (!hair) continue;
    const k = 0.4 + 0.6 * (Math.max(d[i], d[i + 1], d[i + 2]) / 255);
    d[i] = Math.min(255, Math.round(hair[0] * k));
    d[i + 1] = Math.min(255, Math.round(hair[1] * k));
    d[i + 2] = Math.min(255, Math.round(hair[2] * k));
  }
  ctx.putImageData(data, 0, 0);
  tinted.set(key, canvas);
  return canvas;
}

async function paintBase(src, skinHex) {
  const key = `base|${src}|${skinHex || ''}`;
  if (tinted.has(key)) return tinted.get(key);
  const img = await loadImage(src);
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0);
  const skin = hexToRgb(skinHex);
  const data = ctx.getImageData(0, 0, SIZE, SIZE);
  const d = data.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 10) continue;
    if (isWhite(d[i], d[i + 1], d[i + 2])) {
      d[i + 3] = 0;
      continue;
    }
    if (!skin || isInk(d[i], d[i + 1], d[i + 2])) continue;
    if (isSkin(d[i], d[i + 1], d[i + 2]) || isNose(d[i], d[i + 1], d[i + 2])) {
      const shade = isNose(d[i], d[i + 1], d[i + 2]) ? 0.84 : 1;
      d[i] = Math.min(255, Math.round(skin[0] * shade));
      d[i + 1] = Math.min(255, Math.round(skin[1] * shade));
      d[i + 2] = Math.min(255, Math.round(skin[2] * shade));
    }
  }
  ctx.putImageData(data, 0, 0);
  tinted.set(key, canvas);
  return canvas;
}

async function paintFace(src, skinHex) {
  const key = `face|${src}|${skinHex || ''}`;
  if (tinted.has(key)) return tinted.get(key);
  const img = await loadImage(src);
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0);
  const skin = hexToRgb(skinHex);
  if (!skin) {
    tinted.set(key, canvas);
    return canvas;
  }
  const data = ctx.getImageData(0, 0, SIZE, SIZE);
  const d = data.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 10) continue;
    if (isInk(d[i], d[i + 1], d[i + 2])) continue;
    if (!isNose(d[i], d[i + 1], d[i + 2]) && !isPeach(d[i], d[i + 1], d[i + 2]) && !isSkin(d[i], d[i + 1], d[i + 2])) {
      continue;
    }
    const shade = isNose(d[i], d[i + 1], d[i + 2]) ? 0.84 : 1;
    d[i] = Math.min(255, Math.round(skin[0] * shade));
    d[i + 1] = Math.min(255, Math.round(skin[1] * shade));
    d[i + 2] = Math.min(255, Math.round(skin[2] * shade));
  }
  ctx.putImageData(data, 0, 0);
  tinted.set(key, canvas);
  return canvas;
}

async function paintGlasses(src, frameHex, lensHex) {
  const key = `glasses|${src}|${frameHex}|${lensHex}`;
  if (tinted.has(key)) return tinted.get(key);
  const img = await loadImage(src);
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0);
  const frame = hexToRgb(frameHex) || [26, 26, 26];
  const lens = hexToRgb(lensHex) || [203, 220, 252];
  const data = ctx.getImageData(0, 0, SIZE, SIZE);
  const d = data.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 10) continue;
    if (isLens(d[i], d[i + 1], d[i + 2])) {
      const k = 0.55 + 0.45 * (Math.max(d[i], d[i + 1], d[i + 2]) / 255);
      d[i] = Math.min(255, Math.round(lens[0] * k));
      d[i + 1] = Math.min(255, Math.round(lens[1] * k));
      d[i + 2] = Math.min(255, Math.round(lens[2] * k));
      continue;
    }
    const k = 0.4 + 0.6 * (Math.max(d[i], d[i + 1], d[i + 2]) / 255);
    d[i] = Math.min(255, Math.round(frame[0] * k));
    d[i + 1] = Math.min(255, Math.round(frame[1] * k));
    d[i + 2] = Math.min(255, Math.round(frame[2] * k));
  }
  ctx.putImageData(data, 0, 0);
  tinted.set(key, canvas);
  return canvas;
}

// Hair under the hood may show only where the hood itself is (it is drawn
// on top) or inside the face opening. The opening is found by flood fill
// from the face centre; the hood closes it on all sides. If the fill leaks
// out of the hood (art changed), hair is hidden outside the hood entirely.
function hoodHairMask(img) {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, SIZE, SIZE).data;
  const solid = (x, y) => data[(y * SIZE + x) * 4 + 3] >= 10;
  const mask = new Uint8Array(SIZE * SIZE);
  for (let i = 0; i < SIZE * SIZE; i += 1) if (data[i * 4 + 3] >= 10) mask[i] = 1;

  const cx = SIZE / 2;
  const cy = Math.round(SIZE / 3);
  if (solid(cx, cy)) return mask;
  const hoodOnly = mask.slice();
  const stack = [[cx, cy]];
  let filled = 0;
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 1 || x > SIZE - 2 || y < 1 || y > SIZE - 2) return hoodOnly;
    const i = y * SIZE + x;
    if (mask[i] || solid(x, y)) continue;
    mask[i] = 1;
    filled += 1;
    if (filled > (SIZE * SIZE) / 8) return hoodOnly;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  return mask;
}

async function clipHairToHood(hairCanvas) {
  const img = await loadImage('hoodie-1.png');
  const key = 'hood-hair-mask';
  let mask = tinted.get(key);
  if (!mask) {
    mask = hoodHairMask(img);
    tinted.set(key, mask);
  }
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(hairCanvas, 0, 0);
  const data = ctx.getImageData(0, 0, SIZE, SIZE);
  const d = data.data;
  for (let i = 0; i < SIZE * SIZE; i += 1) {
    if (!mask[i]) d[i * 4 + 3] = 0;
  }
  ctx.putImageData(data, 0, 0);
  return canvas;
}

async function compose(traits, opts = {}) {
  await preload();
  const t = normalize(traits);
  const work = document.createElement('canvas');
  work.width = SIZE;
  work.height = SIZE;
  const wctx = work.getContext('2d');
  wctx.imageSmoothingEnabled = false;

  if (t.bg) {
    wctx.fillStyle = t.bg;
    wctx.fillRect(0, 0, SIZE, SIZE);
  }

  wctx.drawImage(await paintBase('base.png', t.skin), 0, 0);

  if (t.face) {
    const face = await paintFace(`face-${t.face}.png`, t.skin);
    wctx.drawImage(opts.blink ? closeEyes(face) : face, 0, 0);
  }

  if (t.mustache && Number(t.face) < 4) {
    wctx.drawImage(await layerCanvas(`mustache-${t.face}.png`, t.mustacheColor || DEFAULTS.mustacheColor, { keepInk: true }), 0, 0);
  }

  const bottoms = t.bottoms || t.pantsStyle || (t.pants ? 'jeans' : null);
  if ((bottoms === 'jeans' || bottoms === 'pants') && t.pants) {
    wctx.drawImage(await layerCanvas('jeans.png', t.pants), 0, 0);
  } else if ((bottoms === 'shorts' || bottoms === 'denimshorts') && t.pants) {
    wctx.drawImage(await layerCanvas('shorts.png', t.pants), 0, 0);
  } else if (bottoms === 'skirt') {
    await drawFile(wctx, 'skirt.png');
  }
  if (t.socks) wctx.drawImage(await layerCanvas('socks.png', t.socks, { keepInk: true }), 0, 0);
  if (t.shoes) wctx.drawImage(await layerCanvas('sneakers.png', t.shoes, { keepInk: true }), 0, 0);

  const shirtKind = t.shirtKind || (t.shirtLogo ? 'logo' : t.shirt ? 'plain' : null);
  const topColor = t.shirt || DEFAULTS.shirt;
  if (shirtKind === 'plain') {
    wctx.drawImage(await layerCanvas('shirt.png', topColor, { flat: true }), 0, 0);
  } else if (shirtKind === 'logo') {
    wctx.drawImage(await layerCanvas('shirt-logo.png', topColor, { keepWhite: true, flat: true }), 0, 0);
    wctx.drawImage(await paintPrint('shirt-logo.png', t.print || '#F5F5F5'), 0, 0);
  } else if (shirtKind && shirtKind !== 'plain' && shirtKind !== 'logo') {
    wctx.drawImage(await layerCanvas(`shirt-${shirtKind}.png`, topColor, { keepInk: true, vivid: true }), 0, 0);
  }

  if (t.hoodie === '2' || t.hoodie === '3') {
    wctx.drawImage(await layerCanvas(`hoodie-${t.hoodie}.png`, topColor, { keepInk: true, vivid: true }), 0, 0);
  }

  // Under the hood the beard is clipped like hair: it shows only in the face
  // opening, the hood covers the rest, and nothing hangs outside the hood.
  if (t.beard) {
    const row = beardsFor(t.face).find((item) => item.id === t.beard);
    if (row) {
      let beard = await layerCanvas(row.file, t.beardColor || DEFAULTS.beardColor, { keepInk: true });
      if (t.hoodie === '1') beard = await clipHairToHood(beard);
      wctx.drawImage(beard, 0, 0);
    }
  }

  if (t.hairStyle) {
    let hair = await paintHair(`hair-${t.hairStyle}.png`, t.hair, t.skin, t.hairStyle, t.shave);
    if (t.hoodie === '1') hair = await clipHairToHood(hair);
    wctx.drawImage(hair, 0, 0);
  }
  if (t.hoodie === '1') {
    wctx.drawImage(await layerCanvas('hoodie-1.png', topColor, { keepInk: true, vivid: true }), 0, 0);
  }
  // The cigarette sticks out of the mouth, so it goes over hair and the hood.
  if (t.cig && Number(t.face) < 4) await drawFile(wctx, `cig-${t.face}.png`);

  const glasses = glassesFile(t.face, t.glasses);
  if (glasses) {
    wctx.drawImage(await paintGlasses(glasses, t.glassesFrame, t.glassesLens), 0, 0);
  }

  if (t.string) wctx.drawImage(await layerCanvas('string.png', t.string), 0, 0);
  if (t.yoyo) wctx.drawImage(await layerCanvas('yoyo.png', t.yoyo, { keepInk: true }), 0, 0);

  return work;
}

export async function paint(canvas, traits) {
  const work = await compose(traits);
  canvas.width = VIEW;
  canvas.height = VIEW;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, VIEW, VIEW);
  ctx.drawImage(work, 0, 0, VIEW, VIEW);
}

export async function pngDataUrl(traits) {
  const work = await compose(traits);
  const out = document.createElement('canvas');
  out.width = VIEW;
  out.height = VIEW;
  const ctx = out.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(work, 0, 0, VIEW, VIEW);
  return out.toDataURL('image/png');
}

// Each piece the avatar wears, drawn alone and cropped to its pixels, for the
// wardrobe rail on My items. Same layers and colours as compose().
async function alone(draw) {
  const c = document.createElement('canvas');
  c.width = SIZE;
  c.height = SIZE;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  await draw(ctx);
  const d = ctx.getImageData(0, 0, SIZE, SIZE).data;
  let x0 = SIZE;
  let y0 = SIZE;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      if (d[(y * SIZE + x) * 4 + 3] < 10) continue;
      if (x < x0) x0 = x;
      if (y < y0) y0 = y;
      if (x > x1) x1 = x;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) return null;
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  out.getContext('2d').drawImage(c, x0, y0, w, h, 0, 0, w, h);
  return { src: out.toDataURL('image/png'), width: w, height: h };
}

export async function garments(traits) {
  await preload();
  const t = normalize(traits);
  const topColor = t.shirt || DEFAULTS.shirt;
  const list = [];
  // place: where it goes in the wardrobe (rail, shoes shelf, stand).
  const add = async (id, name, draw, place = 'rail') => {
    const img = await alone(draw);
    if (img) list.push({ id, name, place, ...img });
  };

  const shirtKind = t.shirtKind || (t.shirtLogo ? 'logo' : t.shirt ? 'plain' : null);
  if (t.hoodie) {
    await add('hoodie', 'Hoodie', async (ctx) => {
      ctx.drawImage(await layerCanvas(`hoodie-${t.hoodie}.png`, topColor, { keepInk: true, vivid: true }), 0, 0);
    });
  }
  if (shirtKind === 'plain') {
    await add('tee', 'T-shirt', async (ctx) => {
      ctx.drawImage(await layerCanvas('shirt.png', topColor, { flat: true }), 0, 0);
    });
  } else if (shirtKind === 'logo') {
    await add('tee', 'Logo tee', async (ctx) => {
      ctx.drawImage(await layerCanvas('shirt-logo.png', topColor, { keepWhite: true, flat: true }), 0, 0);
      ctx.drawImage(await paintPrint('shirt-logo.png', t.print || '#F5F5F5'), 0, 0);
    });
  } else if (shirtKind) {
    await add('tee', 'Shirt', async (ctx) => {
      ctx.drawImage(await layerCanvas(`shirt-${shirtKind}.png`, topColor, { keepInk: true, vivid: true }), 0, 0);
    });
  }

  const bottoms = t.bottoms || t.pantsStyle || (t.pants ? 'jeans' : null);
  if ((bottoms === 'jeans' || bottoms === 'pants') && t.pants) {
    await add('bottoms', 'Jeans', async (ctx) => ctx.drawImage(await layerCanvas('jeans.png', t.pants), 0, 0));
  } else if ((bottoms === 'shorts' || bottoms === 'denimshorts') && t.pants) {
    await add('bottoms', 'Shorts', async (ctx) => ctx.drawImage(await layerCanvas('shorts.png', t.pants), 0, 0));
  } else if (bottoms === 'skirt') {
    await add('bottoms', 'Skirt', (ctx) => drawFile(ctx, 'skirt.png'));
  }
  if (t.socks) {
    await add(
      'socks',
      'Socks',
      async (ctx) => ctx.drawImage(await layerCanvas('socks.png', t.socks, { keepInk: true }), 0, 0),
      'shoes',
    );
  }
  if (t.shoes) {
    await add(
      'sneakers',
      'Sneakers',
      async (ctx) => ctx.drawImage(await layerCanvas('sneakers.png', t.shoes, { keepInk: true }), 0, 0),
      'shoes',
    );
  }
  const glasses = glassesFile(t.face, t.glasses);
  if (glasses) {
    await add(
      'glasses',
      'Glasses',
      async (ctx) => ctx.drawImage(await paintGlasses(glasses, t.glassesFrame, t.glassesLens), 0, 0),
      'stand',
    );
  }
  // On the stand the yo-yo sits alone; the string is wound up, so not drawn.
  if (t.yoyo) {
    await add(
      'yoyo',
      'Yo-yo',
      async (ctx) => ctx.drawImage(await layerCanvas('yoyo.png', t.yoyo, { keepInk: true }), 0, 0),
      'stand',
    );
  }
  return list;
}

// Eyes shut: in the upper part of the face features, every vertical run of
// three or more pixels (an open eye) shrinks to its bottom pixel, a closed lid.
// Thin brows stay. The skin of the base shows through what is cleared.
function closeEyes(face) {
  const c = document.createElement('canvas');
  c.width = SIZE;
  c.height = SIZE;
  const ctx = c.getContext('2d');
  ctx.drawImage(face, 0, 0);
  const img = ctx.getImageData(0, 0, SIZE, SIZE);
  const d = img.data;
  const on = (x, y) => d[(y * SIZE + x) * 4 + 3] > 10;
  let top = SIZE;
  let bottom = -1;
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      if (!on(x, y)) continue;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  if (bottom < 0) return face;
  const band = top + Math.round((bottom - top) * 0.6);
  for (let x = 0; x < SIZE; x += 1) {
    let y = top;
    while (y <= band) {
      if (!on(x, y)) {
        y += 1;
        continue;
      }
      let end = y;
      while (end + 1 <= band && on(x, end + 1)) end += 1;
      if (end - y >= 2) {
        for (let k = y; k < end; k += 1) d[(k * SIZE + x) * 4 + 3] = 0;
      }
      y = end + 1;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

// Two frames of the avatar at its own pixel size (256): eyes open and shut.
export async function avatarFrames(traits) {
  const open = await compose({ ...traits, bg: null });
  const shut = await compose({ ...traits, bg: null }, { blink: true });
  return { open: open.toDataURL('image/png'), shut: shut.toDataURL('image/png') };
}
