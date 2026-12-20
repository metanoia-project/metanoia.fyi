import { useEffect, useRef, useState } from 'react';
import { baseSize, drawRoom, normalizeRoom, setDensity, withAvatar } from './room.js';
import { FLOOR_ART, WALL_ART, loadManifest, loadSprites, wallSrcs } from './roomArt.js';
import { ownerLook } from './roomLook.js';
import { avatarPoses, makeOwnerAvatar } from './roomAvatar.js';
import { createActor, isSeat } from './roomActor.js';
import { animating, holderOf, setAvatarSprite, partAt, setOwnerLook, nextState, setArtItems, setNow, srcsOf, srcsOfItem, statesOf, useOf } from './roomItems.js';
import { itemsOf } from './roomStore.js';
import RoomCloseup, { USE_NAMES } from './RoomCloseup.jsx';

const ROOM_ART = [...FLOOR_ART.map((f) => f.src), ...WALL_ART.flatMap(wallSrcs)];
const DENSITY = 2;

// A member's room to look at, not to edit: the saved room (shape, floor,
// walls and their colours, windows, doors and things), scaled up by whole
// screen pixels, hard edged. A visitor may use the pieces (open a door,
// switch a lamp on; not saved) and open the bookshelf, the records and the
// wardrobe up close.
// menu: a list of the pieces that do something beside the room (the
// profile); a piece opens in it, not over the page.
const MENU_ORDER = ['computer', 'records', 'books', 'notes', 'yoyos', 'wardrobe'];
const MENU_HINT = {
  computer: 'Followers, projects, guestbook',
  records: 'Five favourite albums',
  books: 'Up to twelve books',
  notes: 'Notes on the board',
  yoyos: 'The yo-yo collection',
  wardrobe: 'What the avatar wears',
};

export default function RoomView({ layout, owner, className = '', menu = false }) {
  const [closeup, setCloseup] = useState(null);
  const [pointing, setPointing] = useState(false);
  const [hot, setHot] = useState(null); // { id, part }: the book or record under the pointer
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const idsRef = useRef(null);
  const [art, setArt] = useState(0);
  const [cell, setCell] = useState(1);
  const [, setFrame] = useState(0);
  const actorRef = useRef(null);
  if (!actorRef.current) actorRef.current = createActor();
  const actor = actorRef.current;
  const [walking, setWalking] = useState(false);
  const key = JSON.stringify(layout);
  const [items, setItems] = useState(() => itemsOf(layout));
  useEffect(() => {
    setItems(itemsOf(layout));
    actor.reset();
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const still = withAvatar(normalizeRoom({ ...layout, items }));
  actor.place(still);
  const room = actor.apply(still);

  useEffect(() => {
    let live = true;
    (async () => {
      const list = await loadManifest();
      if (list) setArtItems(list);
      await makeOwnerAvatar(owner).catch(() => null);
      actor.setPoses(await avatarPoses(owner).catch(() => null));
      await loadSprites([...ROOM_ART, ...[...itemsOf(layout), { type: 'avatar' }].flatMap((i) => srcsOfItem(i))]);
      if (live) setArt((n) => n + 1);
    })();
    return () => {
      live = false;
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return undefined;
    const base = baseSize(room);
    const fit = () => {
      const r = el.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const css = Math.min(r.width / (base.w * DENSITY), r.height / (base.h * DENSITY));
      setCell(Math.max(1, Math.floor(css * dpr)));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const moving = art > 0 && animating(room.items, performance.now());
  useEffect(() => {
    if (!moving) return undefined;
    const t = setInterval(() => setFrame((n) => n + 1), 100);
    return () => clearInterval(t);
  }, [moving]);

  // The avatar on the move (walking, throwing the yo-yo): a frame each 50 ms.
  useEffect(() => {
    if (!walking) return undefined;
    const t = setInterval(() => {
      actor.update(performance.now());
      setFrame((n) => n + 1);
      if (!actor.busy()) setWalking(false);
    }, 50);
    return () => clearInterval(t);
  }, [walking]); // eslint-disable-line react-hooks/exhaustive-deps

  const bufRef = useRef(null);
  useEffect(() => {
    const out = canvasRef.current;
    if (!out) return;
    if (!bufRef.current) bufRef.current = document.createElement('canvas');
    const buf = bufRef.current;
    setDensity(DENSITY);
    setNow(performance.now());
    const pose = actor.sprite(performance.now());
    if (pose) setAvatarSprite(pose);
    setOwnerLook(ownerLook(owner));
    idsRef.current = drawRoom(buf, room, { hot });
    if (out.width !== buf.width * cell || out.height !== buf.height * cell) {
      out.width = buf.width * cell;
      out.height = buf.height * cell;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      out.style.width = `${out.width / dpr}px`;
      out.style.height = `${out.height / dpr}px`;
    }
    const ctx = out.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, out.width, out.height);
    ctx.drawImage(buf, 0, 0, out.width, out.height);
  });

  // The piece under the pointer, if any.
  const pieceAt = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const buf = bufRef.current;
    if (!buf) return null;
    const x = Math.floor(((e.clientX - r.left) / r.width) * buf.width);
    const y = Math.floor(((e.clientY - r.top) / r.height) * buf.height);
    const id = idsRef.current?.[y * buf.width + x] ?? 0;
    const part = partAt(idsRef.current, y * buf.width + x, hot);
    return id > 0 && id < 1000 && room.items[id - 1] ? { it: room.items[id - 1], id, part } : null;
  };
  const onClick = (e) => {
    const at = pieceAt(e);
    if (!at) return;
    const { it, part } = at;
    if (it.type === 'avatar') {
      const now = performance.now();
      if (actor.sitting() ? actor.stand(now) : actor.play(now)) setWalking(true);
      return;
    }
    if (isSeat(it) && actor.sit(still, it, performance.now())) {
      setWalking(true);
      return;
    }
    if (useOf(it.type)) setCloseup({ item: holderOf(it, items), focus: part });
    else setItems((list) => list.map((i) => (i.id === it.id ? nextState(i, performance.now()) : i)));
  };
  const onMove = (e) => {
    const at = pieceAt(e);
    setPointing(Boolean(at && (useOf(at.it.type) || statesOf(at.it.type) || at.it.type === 'avatar' || isSeat(at.it))));
    const next = at && at.part !== null ? { id: at.id, part: at.part } : null;
    if (next?.id !== hot?.id || next?.part !== hot?.part) setHot(next);
  };

  // One entry for each kind of piece in the room, the first of its kind.
  const uses = [];
  for (const u of MENU_ORDER) {
    const it = items.find((i) => useOf(i.type) === u);
    if (it) uses.push({ use: u, item: it });
  }
  const show = (
    <div ref={boxRef} className={`room-show ${menu ? '' : className}`.trim()}>
      <canvas
        ref={canvasRef}
        className="room-show-canvas"
        aria-label="Room"
        role="img"
        style={pointing ? { cursor: 'pointer' } : undefined}
        onClick={onClick}
        onMouseMove={onMove}
        onMouseLeave={() => {
          setPointing(false);
          setHot(null);
        }}
      />
      {closeup && !menu ? <RoomCloseup item={closeup.item} focus={closeup.focus} owner={owner} onClose={() => setCloseup(null)} /> : null}
    </div>
  );
  if (!menu) return show;
  return (
    <div className={`room-with-menu ${className}`.trim()}>
      {show}
      <aside className="room-menu" aria-label="Things in the room">
        {closeup ? (
          <RoomCloseup inline item={closeup.item} focus={closeup.focus} owner={owner} onClose={() => setCloseup(null)} />
        ) : (
          <ul className="room-menu-list">
            {uses.map(({ use, item }) => (
              <li key={use}>
                <button type="button" className="room-menu-item" onClick={() => setCloseup({ item: holderOf(item, items), focus: null })}>
                  <span className="room-menu-name">{USE_NAMES[use]}</span>
                  <span className="room-menu-hint">{MENU_HINT[use]}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  );
}
