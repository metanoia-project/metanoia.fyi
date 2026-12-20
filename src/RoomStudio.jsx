import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FLOORS,
  ROOM_PALETTES,
  SHAPES,
  SIZES,
  WALLS,
  WINDOW_TYPES,
  baseSize,
  drawRoom,
  fitItems,
  floorAt,
  topAt,
  geometry,
  onTile,
  placeWindow,
  randomRoom, withAvatar, rugThumb,
  setDensity,
  wallAt,
  windowClear,
} from './room.js';
import RoomCloseup from './RoomCloseup.jsx';
import { isStarterLike, starterRoom } from './roomStarter.js';
import { ownerLook } from './roomLook.js';
import { makeOwnerAvatar } from './roomAvatar.js';
import { animating, artItems, carryAlong, restRot, restView, isCarpet, footprint, RUG_SIZES, holderOf, partAt, setOwnerLook, useOf, drawnItems, fits, isSmall, itemDef, nextState, setArtItems, setNow, srcsOf, srcsOfItem, statesOf, topOf, tilesOf } from './roomItems.js';
import { OPENINGS } from './roomStore.js';
import { FLOOR_ART, WALL_ART, wallSrcs, artUrl, floorArt, loadManifest, loadSprites, paintThumb, sprite, wallArt } from './roomArt.js';

const ROOM_ART = [...FLOOR_ART.map((f) => f.src), ...WALL_ART.flatMap(wallSrcs)];

// A sprite piece's picture, cropped to the piece.
function SpriteThumb({ src, flip }) {
  const ref = useRef(null);
  const s = sprite(src);
  useEffect(() => paintThumb(ref.current, s, flip), [s, flip]);
  return s ? <canvas ref={ref} /> : null;
}

// Our own pieces come first, as a category of their own; the rest are the
// pack's categories.

// Pictures to pick from: sprite thumbnails, or plain chips for drawn things.
function Thumbs({ options, value, onPick, srcOf, onPeek }) {
  return (
    <div className="room-thumbs">
      {options.map((o) => {
        const src = srcOf(o);
        return (
          <button
            key={o.id}
            type="button"
            title={o.name}
            aria-label={o.name}
            className={`room-thumb${value === o.id ? ' is-on' : ''}${src ? '' : ' is-text'}`}
            onClick={() => onPick(o.id)}
            onMouseEnter={() => onPeek?.(o.name)}
            onMouseLeave={() => onPeek?.(null)}
          >
            {o.kind === 'rug' && o.own ? <SpriteThumb src={rugThumb(o.pat)} /> : o.srcs ? <SpriteThumb src={restView(o.id)?.src || o.srcs[0]} flip={Boolean(restView(o.id)?.flip)} /> : src ? <img src={artUrl(src)} alt="" draggable={false} /> : <span>{o.name}</span>}
          </button>
        );
      })}
    </div>
  );
}

// The profile builder: the room fills the page; the menu floats at the side,
// one group open at a time, like the avatar studio. Furniture and windows
// are placed in the room itself: pick one, point at a tile or a wall, click.
// The pieces the profile really uses get a section each; every other
// category of the pack stays in Things. Japanese windows are wall styles
// now (Walls → Shoji), so they are not listed with the windows.
// Sections of the menu and their parts. A part takes pieces by the pack's
// category (kind) and by name, from any category, so a member finds a thing
// where they would look for it. What no part takes is left in Things.
const kindIs = (...kinds) => (i) => kinds.includes(i.kind);
const idHas = (re) => (i) => re.test(i.id);
const anyOf = (...tests) => (i) => tests.some((t) => t(i));
const not = (t) => (i) => !t(i);
const ownIs = (...ids) => (i) => ids.includes(i.id);
const PILLOW = idHas(/pillow/);
const PARTS = {
  Windows: kindIs('Windows'),
  Doors: kindIs('Doors'),
  Carpets: anyOf(kindIs('rug'), kindIs('Carpets'), idHas(/^school-carpet|bath-carpet/)),
  Sofas: anyOf((i) => i.kind === 'Sofa' && !PILLOW(i), idHas(/cozy-sofa/)),
  Chairs: anyOf(kindIs('Chairs'), idHas(/japanese-seat|teacher-chair|chair-rotation/)),
  Desks: anyOf(kindIs('Desks'), idHas(/teacher-table/)),
  Tables: anyOf((i) => i.kind === 'Tables', idHas(/^school-table$/)),
  'Coffee & side tables': idHas(/smalltable|night-table|japanese-table/),
  Bookshelves: (i) => useOf(i.id) === 'books',
  'Shelves & cabinets': anyOf(idHas(/office-rack|long-rack|closet|locker|japanese-shelf|kitchen-shelf|small-shelf|long-shelf/)),
  Beds: anyOf(idHas(/^bedroom-bed/)),
  Wardrobe: anyOf(ownIs('rail'), idHas(/hanger|clothes-case|clothes-basket/)),
  'Vinyl': anyOf(kindIs('turntable'), ownIs('crate', 'record-stand')),
  'Speakers': idHas(/speaker/),
  Computers: kindIs('Computer'),
  'Game consoles': kindIs('Consoles'),
  TV: anyOf(ownIs('tv-stand'), kindIs('Televisions TV')),
  'Yo-yo': ownIs('yoyo-case', 'yoyo-wall'),
  'Note boards': anyOf(ownIs('note-board'), idHas(/corkboard/)),
  Pictures: kindIs('Wall Decoration'),
  Lamps: anyOf(kindIs('Lamps'), idHas(/japanese-lamp|candle/)),
  Plants: anyOf(kindIs('Plants'), idHas(/bonsai|japanese-plant|school-plant|hanging-plant/)),
  Clocks: kindIs('Clocks'),
  Pillows: PILLOW,
};
const PIECE_GROUPS = [
  { id: 'openings', name: 'Windows & doors', cats: ['Windows', 'Doors'] },
  { id: 'carpets', name: 'Carpets', cats: ['Carpets'] },
  { id: 'seating', name: 'Furniture', cats: ['Sofas', 'Chairs', 'Desks', 'Tables', 'Coffee & side tables', 'Bookshelves', 'Shelves & cabinets', 'Beds', 'Wardrobe'] },
  { id: 'music', name: 'Music', cats: ['Vinyl', 'Speakers'] },
  { id: 'computer', name: 'Computers & games', cats: ['Computers', 'Game consoles', 'TV'] },
  { id: 'yoyo', name: 'Yo-yo', cats: ['Yo-yo'] },
  { id: 'reading', name: 'Note boards', cats: ['Note boards'] },
  { id: 'decor', name: 'Decoration', cats: ['Pictures', 'Lamps', 'Plants', 'Clocks', 'Pillows'] },
];
const GROUPS = [
  { id: 'shape', name: 'Shape', options: SHAPES },
  { id: 'size', name: 'Size', options: SIZES },
  { id: 'floor', name: 'Floor' },
  { id: 'wall', name: 'Walls' },
  ...PIECE_GROUPS,
  { id: 'furniture', name: 'Things' },
];

// Books and notes are not set in the room one by one: they are added to a
// shelf or a note board, from the piece's own close-up.
const HIDDEN = anyOf(kindIs('Books'), idHas(/open-book|school-books|sticky-note|^office-paper|single-paper|^school-papers$/));
// Parts whose pieces a member may paint in a colour of their own.
const COLOURED = new Set(['Sofas', 'Chairs']);
const RUG_TINTS = ['#8E2F2F', '#6E1E2A', '#B5523B', '#C9A227', '#2F5D50', '#22315A', '#3E6E8E', '#5C3A6E', '#D8C8A8', '#4A4A4A'];
const PIECE_TINTS = ['#C9A227', '#B5523B', '#7A2E2E', '#2F5D50', '#3E6E8E', '#2D3E5C', '#6A5A7A', '#D8C8A8', '#8A8A8A', '#3A3A3A', '#E8C4B0', '#5C6B5A'];

// Every piece a member may place: the pack's and our own (not the avatar).
const allPieces = () => [...drawnItems().filter((d) => d.own && d.id !== 'avatar'), ...artItems().filter(not(HIDDEN))];
// The part a piece is listed in, or null for Things.
const partOf = (i) => Object.keys(PARTS).find((k) => PARTS[k](i)) || null;

// The pieces of one part of a section.
const piecesOf = (cat) =>
  allPieces().filter((i) => partOf(i) === cat && !(OPENINGS.includes(cat) && /japanese/i.test(i.id)));
// What Things lists under one of the pack's categories: what no part took.
const leftIn = (cat) => artItems().filter((i) => i.kind === cat && !partOf(i) && !HIDDEN(i));

// Which section a piece belongs to.
function groupIdOf(type) {
  const part = partOf({ ...itemDef(type), id: type });
  return PIECE_GROUPS.find((g) => g.cats.includes(part))?.id || 'furniture';
}

// Colours a member may paint the floor and walls with; the picker at the
// end takes any other.
const TINTS = {
  floor: ['#9C7A55', '#6E4F35', '#3E2A1E', '#B9A27E', '#D8C8A8', '#8A8A8A', '#4A4A4A', '#5C6B5A', '#2F4A3A', '#6A5A7A', '#7A3B3B', '#2D3E5C'],
  wall: ['#F2EEE6', '#E3D7C3', '#D9D9D9', '#B8B8B8', '#4A4A4A', '#1E1E1E', '#B7C4CF', '#8FA8C0', '#A9B79C', '#C9B8C8', '#E8C4B0', '#C46A4A'],
};

// Pack colours, one swatch per colour, and a picker for any other.
function TintRow({ colors, value, onPick }) {
  return (
    <div className="avatar-swatches room-tints">
      <button type="button" className={value ? 'room-tint-none' : 'room-tint-none is-on'} onClick={() => onPick(null)}>
        Original
      </button>
      {colors.map((hex) => (
        <button
          key={hex}
          type="button"
          className={value === hex ? 'avatar-swatch is-on' : 'avatar-swatch'}
          style={{ background: hex }}
          aria-label={hex}
          onClick={() => onPick(hex)}
        />
      ))}
      <label className={`avatar-swatch room-tint-pick${value && !colors.includes(value) ? ' is-on' : ''}`} style={value && !colors.includes(value) ? { background: value } : undefined} title="Any colour">
        <input type="color" value={value || '#888888'} onChange={(e) => onPick(e.target.value.toUpperCase())} aria-label="Any colour" />
      </label>
    </div>
  );
}

let seq = 0;
const newId = (p) => `${p}${Date.now().toString(36)}${(seq += 1)}`;

// Scale the room up to whole screen pixels per room pixel, hard edged.
function blitCells(src, dst, c, gapShare, bright) {
  const gap = Math.min(c - 1, Math.round(c * gapShare));
  const { width: w, height: h } = src;
  const from = src.getContext('2d').getImageData(0, 0, w, h).data;
  dst.width = w * c;
  dst.height = h * c;
  const ctx = dst.getContext('2d');
  const out = ctx.createImageData(w * c, h * c);
  const W = w * c;
  const lift = (v) => Math.min(255, Math.round(v * bright));
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const k = (y * w + x) * 4;
      if (!from[k + 3]) continue;
      const r = lift(from[k]);
      const g = lift(from[k + 1]);
      const b = lift(from[k + 2]);
      for (let j = 0; j < c - gap; j += 1) {
        let o = ((y * c + j) * W + x * c) * 4;
        for (let i = 0; i < c - gap; i += 1, o += 4) {
          out.data[o] = r;
          out.data[o + 1] = g;
          out.data[o + 2] = b;
          out.data[o + 3] = 255;
        }
      }
    }
  }
  ctx.putImageData(out, 0, 0);
}

const DPR = () => Math.min(2, window.devicePixelRatio || 1);

// Pixel settings: density (pixels per unit of the room; more means finer
// stairs on the diagonals) and brightness. Plain pixels, no gaps.
export const PIXEL_DEFAULTS = { density: 2, bright: 1 };

// The largest whole number of screen pixels per room pixel that fits.
function useCell(ref, room, density) {
  const [cell, setCell] = useState(2);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const base = baseSize(room);
    const fit = () => {
      const r = el.getBoundingClientRect();
      const fitCss = Math.min(r.width / (base.w * density), r.height / (base.h * density));
      setCell(Math.max(1, Math.floor(fitCss * DPR())));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, room, density]);
  return cell;
}

function PixelSettings({ px, setPx }) {
  const [open, setOpen] = useState(false);
  const rows = [
    { id: 'density', name: 'Detail', min: 1, max: 4, step: 1, show: (v) => `x${v}` },
    { id: 'bright', name: 'Brightness', min: 0.6, max: 1.8, step: 0.05, show: (v) => `${Math.round(v * 100)}%` },
  ];
  return (
    <div className="room-px">
      <button type="button" className="room-px-toggle" aria-expanded={open} aria-label="Pixel settings" onClick={() => setOpen((o) => !o)}>
        <i />
        <i />
        <i />
      </button>
      {open ? (
        <div className="room-px-panel">
          {rows.map((r) => (
            <label key={r.id} className="room-px-row">
              <span>{r.name}</span>
              <input
                type="range"
                min={r.min}
                max={r.max}
                step={r.step}
                value={px[r.id]}
                onChange={(e) => setPx((p) => ({ ...p, [r.id]: Number(e.target.value) }))}
              />
              <b>{r.show(px[r.id])}</b>
            </label>
          ))}
          <button type="button" className="settings-link" onClick={() => setPx(PIXEL_DEFAULTS)}>
            Reset
          </button>
        </div>
      ) : null}
    </div>
  );
}

function Chips({ options, value, onPick }) {
  return (
    <div className="avatar-chips">
      {options.map((o) => (
        <button key={o.id} type="button" className={value === o.id ? 'is-on' : ''} onClick={() => onPick(o.id)}>
          {o.name}
        </button>
      ))}
    </div>
  );
}

export default function RoomStudio({ room, setRoom, owner }) {
  const [closeup, setCloseup] = useState(null); // id of the piece open up close
  const [focus, setFocus] = useState(null); // the book or record opened with it
  const [hot, setHot] = useState(null); // { id, part }: the book or record under the pointer
  const viewRef = useRef(null);
  const canvasRef = useRef(null);
  const idsRef = useRef(null);
  const [hover, setHover] = useState(null); // { u, v } floor tile under the pointer
  const [wall, setWall] = useState(null); // { side, at } wall spot under the pointer
  const [placing, setPlacing] = useState(null); // furniture type being placed
  const [rot, setRot] = useState(0);
  const [peek, setPeek] = useState(null); // name of the piece under the pointer in the menu
  const [sel, setSel] = useState(null); // 'item:<id>' or 'win:<id>'
  const [openId, setOpenId] = useState('seating');
  const [px, setPx] = useState(PIXEL_DEFAULTS);
  const [art, setArt] = useState(false); // the sprite pack is there
  const [cats, setCats] = useState([]); // the pack's categories left in Things
  const [cat, setCat] = useState(null);
  const [, setLoaded] = useState(0); // bumped when more sprites arrive
  useEffect(() => {
    let live = true;
    loadSprites(ROOM_ART).then((ok) => live && setArt(ok));
    loadManifest().then((list) => {
      if (!live || !list) return;
      setArtItems(list);
      const names = [...new Set(list.map((e) => e.cat))];
      const rest = names.filter((n) => leftIn(n).length);
      setCats(rest);
      setCat((c) => c || rest[0] || null);
    });
    return () => {
      live = false;
    };
  }, []);
  // Load the sprites of the open category and of everything in the room.
  const want = [
    ...(openId === 'furniture' && cat ? leftIn(cat).flatMap((i) => i.srcs || []) : []),
    ...(PIECE_GROUPS.find((g) => g.id === openId)?.cats.flatMap((c) => piecesOf(c).flatMap((i) => i.srcs || [])) || []),
    ...room.items.flatMap((i) => srcsOfItem(i)),
    ...(placing ? srcsOf(placing) : []),
  ].filter((p) => sprite(p) === null && !p.failed);
  const wantKey = [...new Set(want)].join('|');
  useEffect(() => {
    if (!wantKey) return undefined;
    let live = true;
    loadSprites(wantKey.split('|')).then(() => live && setLoaded((n) => n + 1));
    return () => {
      live = false;
    };
  }, [wantKey]);
  const k = px.density;
  setDensity(k);
  const cell = useCell(viewRef, room, k);
  const { w, h } = geometry(room);
  const dpr = DPR();

  const selItem = sel?.startsWith('item:') ? room.items.find((i) => `item:${i.id}` === sel) : null;
  const selWin = sel?.startsWith('win:') ? room.windows.find((i) => `win:${i.id}` === sel) : null;
  const tileFits = useCallback((u, v) => onTile(room, u, v), [room]);

  // The piece that would land under the pointer: a new one, or the selected
  // one moved there.
  // Hanging pieces follow the pointer on the walls; small things are lifted
  // onto whatever they land on.
  const placingDef = placing ? itemDef(placing) : null;
  const hanging = placingDef ? placingDef.wall : Boolean(selItem && itemDef(selItem.type).wall);
  const liftAt = (it) => {
    if (!isSmall(it)) return it.z || 0;
    const under = room.items.find(
      (o) => o.id !== it.id && !itemDef(o.type).wall && !itemDef(o.type).flat && !isSmall(o) && tilesOf(o).some(([u, v]) => u === it.u && v === it.v),
    );
    return under ? topOf(under) : 0;
  };
  let ghost = null;
  if (hanging) {
    // Doors and the tall Japanese windows stand on the floor; the rest hang
    // where the pointer is.
    const grounded = (type) => itemDef(type).kind === 'Doors' || /japanese/i.test(type);
    const at = (type) => (grounded(type) ? { ...wall, z: 0 } : wall);
    if (wall && placing) ghost = { id: 'ghost', type: placing, ...at(placing), rot };
    else if (wall && selItem) {
      const to = at(selItem.type);
      if (to.at !== selItem.at || to.side !== selItem.side || to.z !== selItem.z) ghost = { ...selItem, ...to };
    }
  } else if (hover && placing) ghost = { id: 'ghost', type: placing, u: hover.u, v: hover.v, rot };
  else if (hover && selItem && (hover.u !== selItem.u || hover.v !== selItem.v)) ghost = { ...selItem, u: hover.u, v: hover.v };
  if (ghost && !hanging) ghost.z = liftAt(ghost);
  const ghostOk = ghost ? fits(ghost, room.items, tileFits) : false;

  // A window following the pointer along the walls.
  let winGhost = null;
  if (wall && selWin) {
    const moved = placeWindow(room, { ...selWin, side: wall.side }, wall.at);
    if (moved && windowClear(room, moved)) winGhost = moved;
  }
  const shown = winGhost ? { ...room, windows: room.windows.map((x) => (x.id === winGhost.id ? winGhost : x)) } : room;

  // The owner's own avatar stands in the room, as on their profile.
  const [, setAvatarReady] = useState(0);
  useEffect(() => {
    let live = true;
    makeOwnerAvatar(owner)
      .then(() => live && setAvatarReady((n) => n + 1))
      .catch(() => null);
    return () => {
      live = false;
    };
  }, [owner, cats.length]);

  // Animations: redraw about ten times a second while something moves.
  const [, setFrame] = useState(0);
  const moving = animating(room.items, performance.now());
  useEffect(() => {
    if (!moving) return undefined;
    const t = setInterval(() => setFrame((n) => n + 1), 100);
    return () => clearInterval(t);
  }, [moving]);

  const bufRef = useRef(null);
  useEffect(() => {
    if (!canvasRef.current) return;
    if (!bufRef.current) bufRef.current = document.createElement('canvas');
    setDensity(k);
    setNow(performance.now());
    setOwnerLook(ownerLook(owner));
    idsRef.current = drawRoom(bufRef.current, shown, { hover: ghost ? null : hover, ghost, ghostOk, selected: sel, hot: placing ? null : hot });
    blitCells(bufRef.current, canvasRef.current, cell, 0, px.bright);
  });

  const pixelOf = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    return [Math.floor(((e.clientX - r.left) / r.width) * w), Math.floor(((e.clientY - r.top) / r.height) * h)];
  };

  const onMove = (e) => {
    const [x, y] = pixelOf(e);
    let f = floorAt(room, x, y);
    // Carrying a small thing over a desk or a table: the pointer is on its
    // top, so take the tile below that point of the top.
    const holding = placing ? { type: placing } : selItem;
    const under = room.items[(idsRef.current?.[y * w + x] ?? 0) - 1];
    if (holding && under && under.id !== selItem?.id && isSmall(holding) && !isSmall(under) && (!itemDef(under.type).own || itemDef(under.type).surface)) {
      const top = topOf(under);
      const t = top > 0 ? topAt(room, x, y, top) : null;
      if (t && tilesOf(under).some(([u, v]) => u === Math.floor(t.u) && v === Math.floor(t.v))) f = t;
    }
    const next = f ? { u: Math.floor(f.u), v: Math.floor(f.v) } : null;
    if (next?.u !== hover?.u || next?.v !== hover?.v) setHover(next);
    const wl = selWin || hanging ? wallAt(room, x, y) : null;
    const wn = wl ? { side: wl.side, at: Math.round(wl.at * (hanging ? 4 : 2)) / (hanging ? 4 : 2), z: hanging ? Math.round(wl.z / 2) * 2 : 0 } : null;
    if (wn?.side !== wall?.side || wn?.at !== wall?.at || wn?.z !== wall?.z) setWall(wn);
    const id = idsRef.current?.[y * w + x] ?? 0;
    const part = partAt(idsRef.current, y * w + x, hot);
    const hn = part !== null ? { id, part } : null;
    if (hn?.id !== hot?.id || hn?.part !== hot?.part) setHot(hn);
  };

  // Double click uses a piece: opens the door, switches the lamp on.
  const toggle = (it) => setRoom((r) => ({ ...r, items: r.items.map((i) => (i.id === it.id ? nextState(i, performance.now()) : i)) }));
  const onDoubleClick = (e) => {
    if (placing) return;
    const [x, y] = pixelOf(e);
    const id = idsRef.current?.[y * w + x] ?? 0;
    if (id <= 0 || id >= 1000) return;
    const it = room.items[id - 1];
    if (useOf(it.type)) {
      setFocus(partAt(idsRef.current, y * w + x, hot));
      setCloseup(holderOf(it, room.items).id);
    }
    else toggle(it);
  };

  const onClick = (e) => {
    const [x, y] = pixelOf(e);
    const id = idsRef.current?.[y * w + x] ?? 0;
    if (placing) {
      if (ghost && ghostOk) {
        const item = { ...ghost, id: newId('i') };
        setRoom((r) => ({ ...r, items: [...r.items, item] }));
        setPlacing(null);
        setSel(`item:${item.id}`);
      }
      return;
    }
    if (hanging && ghost && selItem && !placing) {
      setRoom((r) => ({ ...r, items: r.items.map((i) => (i.id === selItem.id ? { ...i, side: ghost.side, at: ghost.at, z: ghost.z } : i)) }));
      return;
    }
    if (winGhost) {
      setRoom((r) => ({ ...r, windows: r.windows.map((x2) => (x2.id === winGhost.id ? winGhost : x2)) }));
      return;
    }
    // A thing picked up and held over a free spot goes there, even when the
    // spot is the top of a desk (the desk's pixels are under the pointer).
    const clicked = id > 0 && id < 1000 ? room.items[id - 1] : null;
    if (selItem && ghost && ghostOk && clicked && clicked.id !== selItem.id && isSmall(selItem)) {
      setRoom((r) => ({ ...r, items: r.items.map((i) => (i.id === selItem.id ? { ...i, u: ghost.u, v: ghost.v, z: ghost.z } : i)) }));
      return;
    }
    if (id > 0 && id < 1000) {
      const it = room.items[id - 1];
      setSel(sel === `item:${it.id}` ? null : `item:${it.id}`);
      setOpenId(groupIdOf(it.type));
      return;
    }
    if (id >= 1000) {
      const win = room.windows[id - 1000];
      setSel(sel === `win:${win.id}` ? null : `win:${win.id}`);
      setOpenId('windows');
      return;
    }
    if (selItem && ghost && ghostOk) {
      const moved = { ...selItem, u: ghost.u, v: ghost.v, z: ghost.z };
      setRoom((r) => ({ ...r, items: carryAlong(r.items, selItem, moved).map((i) => (i.id === moved.id ? moved : i)) }));
      return;
    }
    setSel(null);
  };

  const rotate = useCallback(() => {
    if (placing) {
      setRot((r) => (r + 1) % 4);
      return;
    }
    if (!selItem) return;
    const turned = { ...selItem, rot: (selItem.rot + 1) % 4 };
    if (fits(turned, room.items, tileFits)) setRoom((r) => ({ ...r, items: carryAlong(r.items, selItem, turned).map((i) => (i.id === turned.id ? turned : i)) }));
  }, [placing, selItem, room.items, tileFits, setRoom]);

  // Raise or lower a hanging or small piece.
  const lift = useCallback(
    (dz) => {
      if (!selItem || !(itemDef(selItem.type).wall || isSmall(selItem))) return;
      setRoom((r) => ({ ...r, items: r.items.map((i) => (i.id === selItem.id ? { ...i, z: Math.max(0, (i.z || 0) + dz) } : i)) }));
    },
    [selItem, setRoom],
  );

  const remove = useCallback(() => {
    if (selItem && selItem.type !== 'avatar') setRoom((r) => ({ ...r, items: r.items.filter((i) => i.id !== selItem.id) }));
    if (selWin) setRoom((r) => ({ ...r, windows: r.windows.filter((i) => i.id !== selWin.id) }));
    setSel(null);
  }, [selItem, selWin, setRoom]);

  useEffect(() => {
    const key = (e) => {
      if (e.target.closest?.('input, textarea') || closeup) return; // typing, or looking up close
      if (e.key === 'r' || e.key === 'R') rotate();
      else if (e.key === ']') lift(2);
      else if (e.key === '[') lift(-2);
      else if (e.key === 'Delete' || e.key === 'Backspace') remove();
      else if (e.key === 'Escape') {
        setPlacing(null);
        setSel(null);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [rotate, remove, lift, closeup]);

  const addWindow = (side) => {
    const { nu, nv } = (() => {
      const g = geometry(room);
      return { nu: g.nu, nv: g.nv };
    })();
    const len = side === 'right' ? nu : nv;
    const type = selWin?.type || 'classic';
    for (let at = len / 2, step = 0; step < len * 2; step += 1) {
      const tryAt = at + (step % 2 ? 1 : -1) * Math.ceil(step / 2) * 0.5;
      const win = placeWindow(room, { id: newId('w'), side, type }, tryAt);
      if (win && windowClear(room, win)) {
        setRoom((r) => ({ ...r, windows: [...r.windows, win] }));
        setSel(`win:${win.id}`);
        return;
      }
    }
  };

  const pick = (type) => {
    setSel(null);
    setRot(restRot(type));
    setPlacing(placing === type ? null : type);
  };

  // A room still in the starter plan is laid out again for its new size,
  // so nothing ends up on top of anything; any other room keeps what fits.
  const setShape = (patch) => {
    if (isStarterLike(room)) {
      const next = { ...room, ...patch };
      starterRoom({ from: next, keepLook: true }).then((r) => setRoom(r));
      return;
    }
    setRoom((r) => fitItems({ ...r, ...patch }));
  };

  const body = (g) => {
    if (g.id === 'windows') {
      return (
        <>
          <div className="avatar-chips">
            <button type="button" onClick={() => addWindow('left')}>
              + Left wall
            </button>
            <button type="button" onClick={() => addWindow('right')}>
              + Right wall
            </button>
          </div>
          {selWin ? (
            <>
              <Chips
                options={WINDOW_TYPES}
                value={selWin.type}
                onPick={(type) =>
                  setRoom((r) => {
                    const next = placeWindow(r, { ...selWin, type }, selWin.at);
                    if (!next || !windowClear(r, next)) return r;
                    return { ...r, windows: r.windows.map((x) => (x.id === selWin.id ? next : x)) };
                  })
                }
              />
              <div className="avatar-chips">
                <button type="button" onClick={remove}>
                  Remove
                </button>
              </div>
            </>
          ) : null}
        </>
      );
    }
    // Rotate, lift and remove for the piece being placed or the one picked.
    const setSelected = (patch) => setRoom((r) => ({ ...r, items: r.items.map((i) => (i.id === selItem.id ? { ...i, ...patch } : i)) }));
    // Any carpet: its size and colour; the pattern is chosen in the menu.
    const fitted = selItem && isCarpet(selItem.type) ? footprint({ ...selItem, rot: 0 }) : null;
    const rugControls = fitted ? (
      <>
        <div className="avatar-chips">
          {RUG_SIZES.map(([rw, rd]) => {
            const on = fitted.w === rw && fitted.d === rd;
            const next = { ...selItem, rw, rd };
            const ok = fits(next, room.items, tileFits);
            return (
              <button key={`${rw}x${rd}`} type="button" className={on ? 'is-on' : ''} disabled={!ok && !on} onClick={() => setSelected({ rw, rd })}>
                {rw}×{rd}
              </button>
            );
          })}
        </div>
        <TintRow colors={RUG_TINTS} value={selItem.tint || null} onPick={(hex) => setSelected({ tint: hex || undefined })} />
      </>
    ) : null;
    const recolor = selItem && COLOURED.has(partOf({ ...itemDef(selItem.type), id: selItem.type })) ? (
      <TintRow colors={PIECE_TINTS} value={selItem.tint || null} onPick={(hex) => setRoom((r) => ({ ...r, items: r.items.map((i) => (i.id === selItem.id ? { ...i, tint: hex || undefined } : i)) }))} />
    ) : null;
    const controls =
      placing || selItem ? (
        <>
        {rugControls}
        {recolor}
        <div className="avatar-chips">
          {hanging && (itemDef(placing || selItem.type).srcs?.length || 0) < 2 ? null : (
            <button type="button" onClick={rotate}>
              {hanging ? 'Change' : 'Rotate'}
            </button>
          )}
          {selItem && (hanging || isSmall(selItem)) ? (
            <>
              <button type="button" onClick={() => lift(2)}>
                Up
              </button>
              <button type="button" onClick={() => lift(-2)}>
                Down
              </button>
            </>
          ) : null}
          {selItem && useOf(selItem.type) ? (
            <button type="button" onClick={() => {
                setFocus(null);
                setCloseup(holderOf(selItem, room.items).id);
              }} title="Or double click the piece">
              {useOf(selItem.type) === 'books' ? 'Books' : useOf(selItem.type) === 'records' ? 'Records' : 'Open'}
            </button>
          ) : null}
          {selItem && statesOf(selItem.type) ? (
            <button type="button" onClick={() => toggle(selItem)} title="Or double click the piece">
              {statesOf(selItem.type)[selItem.st || 0].name} → {statesOf(selItem.type)[((selItem.st || 0) + 1) % statesOf(selItem.type).length].name}
            </button>
          ) : null}
          {selItem ? (
            <button type="button" onClick={remove}>
              Remove
            </button>
          ) : null}
        </div>
        </>
      ) : null;
    const pg = PIECE_GROUPS.find((x) => x.id === g.id);
    if (pg) {
      const lists = pg.cats.map((c) => [c, piecesOf(c)]).filter(([, l]) => l.length);
      return (
        <>
          {controls}
          {lists.map(([c, of]) => (
            <div key={c} className="room-openings">
              {pg.cats.length > 1 ? <span className="room-openings-name">{c}</span> : null}
              <Thumbs onPeek={setPeek} options={of} value={placing || selItem?.type} srcOf={() => null} onPick={pick} />
            </div>
          ))}
          {lists.length ? null : <p className="room-missing">The art pack is not here: copy it to public/vendor/tiny-house and run scripts/room-art-manifest.mjs.</p>}
        </>
      );
    }
    if (g.id === 'furniture') {
      return (
        <>
          <div className="avatar-chips room-cats">
            {cats.map((c) => (
              <button key={c} type="button" className={cat === c ? 'is-on' : ''} onClick={() => setCat(c)}>
                {c}
              </button>
            ))}
          </div>
          <Thumbs onPeek={setPeek} options={cat ? leftIn(cat) : []} value={placing || selItem?.type} srcOf={() => null} onPick={pick} />
          {cats.length ? null : (
            <p className="room-missing">The art pack is not here: copy it to public/vendor/tiny-house and run scripts/room-art-manifest.mjs.</p>
          )}
          {controls}
        </>
      );
    }
    if (g.id === 'floor' || g.id === 'wall') {
      const floor = g.id === 'floor';
      const tintKey = floor ? 'floorTint' : 'wallTint';
      return (
        <>
          <Thumbs
            onPeek={setPeek}
            options={floor ? FLOOR_ART : WALL_ART}
            value={room[floor ? 'floorArt' : 'wallArt']}
            srcOf={(o) => (floor ? o.src : o.thumb)}
            onPick={(id) => setRoom((r) => ({ ...r, [floor ? 'floorArt' : 'wallArt']: id }))}
          />
          <TintRow colors={TINTS[g.id]} value={room[tintKey]} onPick={(hex) => setRoom((r) => ({ ...r, [tintKey]: hex }))} />
        </>
      );
    }
    return (
      <>
        <Chips
          options={g.options}
          value={room[g.id]}
          onPick={(id) => (g.id === 'shape' || g.id === 'size' ? setShape({ [g.id]: id }) : setRoom((r) => ({ ...r, [g.id]: id })))}
        />
        {g.palette ? (
          <div className="avatar-swatches">
            {ROOM_PALETTES[g.palette].map((hex) => (
              <button
                key={hex}
                type="button"
                className={room[g.colorKey] === hex ? 'avatar-swatch is-on' : 'avatar-swatch'}
                style={{ background: hex }}
                aria-label={hex}
                onClick={() => setRoom((r) => ({ ...r, [g.colorKey]: hex }))}
              />
            ))}
          </div>
        ) : null}
      </>
    );
  };

  const nowOf = (g) => {
    if (g.id === 'windows') return selWin ? WINDOW_TYPES.find((t) => t.id === selWin.type)?.name : String(room.windows.length);
    if (g.id === 'furniture' || PIECE_GROUPS.some((x) => x.id === g.id)) {
      const mine = room.items.filter((i) => groupIdOf(i.type) === g.id);
      return selItem && groupIdOf(selItem.type) === g.id ? itemDef(selItem.type).name : String(mine.length);
    }
    if (g.id === 'floor') return [floorArt(room.floorArt)?.name, room.floorTint].filter(Boolean).join(' · ');
    if (g.id === 'wall') return [wallArt(room.wallArt)?.name, room.wallTint].filter(Boolean).join(' · ');
    return g.options.find((o) => o.id === room[g.id])?.name;
  };

  return (
    <div className="room-stage">
      <div className="room-view" ref={viewRef}>
        <PixelSettings px={px} setPx={setPx} />
        <canvas
          ref={canvasRef}
          className={`room-canvas${placing || selItem || selWin ? ' is-placing' : ''}`}
          style={{ width: (w * cell) / dpr, height: (h * cell) / dpr }}
          onPointerMove={onMove}
          onPointerLeave={() => {
            setHover(null);
            setHot(null);
            setWall(null);
          }}
          onClick={onClick}
          onDoubleClick={onDoubleClick}
        />
      </div>
      <div className="room-menu avatar-menu">
        <div className="avatar-layers">
          {GROUPS.map((g) => {
            const open = openId === g.id;
            return (
              <section key={g.id} className={`avatar-group${open ? ' is-open' : ''}`}>
                <button type="button" className="avatar-group-head" aria-expanded={open} onClick={() => setOpenId(open ? null : g.id)}>
                  <span className="avatar-row-name">{g.name}</span>
                  <span className="avatar-group-now">
                    <span>{open && peek ? peek : nowOf(g)}</span>
                  </span>
                </button>
                <div className="avatar-group-body" inert={!open}>
                  <div className="avatar-group-body-inner">{body(g)}</div>
                </div>
              </section>
            );
          })}
        </div>
        <button type="button" className="avatar-random room-random" onClick={() => starterRoom({ random: true, from: room }).then((r) => setRoom(r))}>
          Random
        </button>
      </div>
      {closeup && room.items.some((i) => i.id === closeup) ? (
        <RoomCloseup
          item={room.items.find((i) => i.id === closeup)}
          focus={focus}
          owner={owner}
          editable
          onChange={(next) => setRoom((r) => ({ ...r, items: r.items.map((i) => (i.id === next.id ? next : i)) }))}
          onClose={() => setCloseup(null)}
        />
      ) : null}
    </div>
  );
}
