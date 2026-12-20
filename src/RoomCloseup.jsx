import { useEffect, useRef, useState } from 'react';
import WardrobeRail from './WardrobeRail.jsx';
import YoyoShelf from './YoyoShelf.jsx';
import { ownerLook } from './roomLook.js';
import { RAIL_SLOTS } from './roomItems.js';
import { normalize } from './avatar.js';
import { getAvatar } from './username.js';
import { itemDef, useOf, RECORD_SLOTS, BOOK_SLOTS } from './roomItems.js';
import { pixelCover, searchAlbums, searchBooks } from './albums.js';
import RoomComputer from './RoomComputer.jsx';

// A piece of the room seen up close: a shelf of books, a crate of records
// beside a record player, the wardrobe rail. A visitor browses it: a book
// slides out under the pointer and opens on a click; a record rises from
// the crate and, clicked, goes on the player. The owner also fills it.

const BOOK_COLORS = ['#7E2E2B', '#1F3A5F', '#2F5D3A', '#C8A04A', '#5B3F6B', '#B5532F', '#2B2B2B', '#D9CFBE', '#3E6E78'];
const RECORD_COLORS = ['#D9B95E', '#2F3540', '#C0574A', '#8FA3B8', '#EDE6D8', '#5E7D4E', '#9C4F96', '#E07A3C'];
const PER_SHELF = 12;

const safeLink = (s) => (/^https?:\/\/\S+$/.test(s || '') ? s : null);
// A stable small number from a title, for book heights and widths.
const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

// Add or change a book or record: title, author or artist, a note, a link.
function EntryForm({ kind, entry, colors, onSave, onCancel, onRemove }) {
  const [e, setE] = useState(() => entry || { title: '', by: '', note: '', link: '', color: colors[0] });
  const first = useRef(null);
  useEffect(() => first.current?.focus(), []);
  const set = (k) => (ev) => setE((x) => ({ ...x, [k]: ev.target.value }));
  const ok = e.title.trim() && (!e.link || safeLink(e.link.trim()));
  return (
    <form
      className="cu-form"
      onSubmit={(ev) => {
        ev.preventDefault();
        if (ok) onSave({ ...e, title: e.title.trim(), by: e.by.trim(), note: e.note.trim(), link: e.link.trim() });
      }}
    >
      <label>
        Title
        <input ref={first} value={e.title} maxLength={120} onChange={set('title')} />
      </label>
      {kind === 'notes' ? null : (
        <label>
          {kind === 'books' ? 'Author' : 'Artist'}
          <input value={e.by} maxLength={120} onChange={set('by')} />
        </label>
      )}
      <label>
        {kind === 'books' ? 'Why I love it' : kind === 'notes' ? 'Text' : 'Note'}
        <textarea value={e.note} maxLength={600} rows={3} onChange={set('note')} />
      </label>
      <label>
        Link
        <input value={e.link} maxLength={300} placeholder="https://" onChange={set('link')} />
      </label>
      <div className="cu-colors" role="radiogroup" aria-label="Colour">
        {colors.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={e.color === c}
            className={e.color === c ? 'is-on' : ''}
            style={{ background: c }}
            onClick={() => setE((x) => ({ ...x, color: c }))}
          />
        ))}
      </div>
      <div className="cu-actions">
        <button type="submit" disabled={!ok}>
          Save
        </button>
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
        {onRemove ? (
          <button type="button" onClick={onRemove}>
            Remove
          </button>
        ) : null}
      </div>
    </form>
  );
}

function About({ entry, kind }) {
  const link = safeLink(entry.link);
  return (
    <>
      <h3 className="cu-title">{entry.title}</h3>
      {entry.by ? <p className="cu-by">{entry.by}</p> : null}
      {entry.note ? <p className="cu-note">{entry.note}</p> : null}
      {link ? (
        <a className="settings-link" href={link} target="_blank" rel="noopener noreferrer">
          {kind === 'books' ? 'About the book →' : kind === 'notes' ? 'Open link →' : 'Listen →'}
        </a>
      ) : null}
    </>
  );
}

// The bookshelf, face on. Books stand on three shelves; the one under the
// pointer slides out a little; a click takes it down and opens it.
function Books({ list, owner, onChange, focus }) {
  const [open, setOpen] = useState(focus ?? null); // index, or 'new'
  const [editing, setEditing] = useState(false);
  const shelves = [];
  for (let i = 0; i < Math.max(3, Math.ceil((list.length + (owner ? 1 : 0)) / PER_SHELF)); i += 1) shelves.push(i);
  const book = typeof open === 'number' ? list[open] : null;
  const save = (e) => {
    if (open === 'new') onChange([...list, e]);
    else onChange(list.map((b, i) => (i === open ? e : b)));
    setEditing(false);
    setOpen(open === 'new' ? list.length : open);
  };

  return (
    <div className="cu-books">
      <div className="cu-shelf">
        {shelves.map((s) => (
          <div key={s} className="cu-shelf-row">
            {list.slice(s * PER_SHELF, (s + 1) * PER_SHELF).map((b, j) => {
              const i = s * PER_SHELF + j;
              const h = hash(b.title);
              return (
                <button
                  key={i}
                  type="button"
                  className={`cu-book${open === i ? ' is-out' : ''}`}
                  style={{ '--c': b.color, '--h': `${78 + (h % 20)}%`, '--w': `${22 + ((h >> 5) % 12)}px` }}
                  onClick={() => {
                    setOpen(i);
                    setEditing(false);
                  }}
                  aria-label={b.by ? `${b.title}, ${b.by}` : b.title}
                >
                  <span className="cu-spine">{b.title}</span>
                </button>
              );
            })}
            {owner && list.length < BOOK_SLOTS && s === Math.floor(list.length / PER_SHELF) ? (
              <button
                type="button"
                className="cu-add-book"
                onClick={() => {
                  setOpen('new');
                  setEditing(true);
                }}
                aria-label="Add a book"
              >
                +
              </button>
            ) : null}
          </div>
        ))}
      </div>
      {open !== null ? (
        <div className={`cu-open-book${editing ? ' is-editing' : ''}`} style={{ '--c': book?.color || '#7E2E2B' }}>
          <div className="cu-page cu-page-left">
            {book?.cover && !editing ? <BookCover url={book.cover} /> : <div className="cu-cover-small" />}
            {book && !editing ? <About entry={book} kind="books" /> : null}
          </div>
          <div className="cu-page cu-page-right">
            {editing && open === 'new' ? (
              <BookPicker
                onPick={save}
                onCancel={() => {
                  setEditing(false);
                  setOpen(null);
                }}
              />
            ) : editing ? (
              <EntryForm
                kind="books"
                entry={book}
                colors={BOOK_COLORS}
                onSave={save}
                onCancel={() => {
                  setEditing(false);
                  if (open === 'new') setOpen(null);
                }}
                onRemove={
                  book
                    ? () => {
                        onChange(list.filter((_, i) => i !== open));
                        setOpen(null);
                        setEditing(false);
                      }
                    : null
                }
              />
            ) : (
              <div className="cu-page-actions">
                {owner ? (
                  <button type="button" className="settings-link" onClick={() => setEditing(true)}>
                    Edit
                  </button>
                ) : null}
                <button type="button" className="settings-link" onClick={() => setOpen(null)}>
                  Put it back
                </button>
              </div>
            )}
          </div>
        </div>
      ) : list.length ? null : (
        <p className="cu-empty">{owner ? 'The shelf is empty. Add up to twelve books you love with +.' : 'No books on this shelf yet.'}</p>
      )}
    </div>
  );
}

// An album's cover cut to pixels, as a picture for CSS.
function useCover(url, n = 16, h = n) {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    let live = true;
    setSrc(null);
    if (url) pixelCover(url, n, h).then((c) => live && c && setSrc(c.canvas.toDataURL()));
    return () => {
      live = false;
    };
  }, [url, n, h]);
  return src;
}

function BookCover({ url }) {
  const cover = useCover(url, 16, 24);
  return cover ? <img className="cu-book-cover" src={cover} alt="" /> : <div className="cu-cover-small" />;
}

function Vinyl({ rec }) {
  const cover = useCover(rec.cover);
  return <div className={`cu-vinyl${cover ? ' has-cover' : ''}`} style={{ '--c': rec.color, ...(cover ? { '--cover': `url(${cover})` } : {}) }} />;
}

function Sleeve({ r, i, out, onClick }) {
  const cover = useCover(r.cover);
  return (
    <button
      type="button"
      className={`cu-sleeve${out ? ' is-out' : ''}${cover ? ' has-cover' : ''}`}
      style={{ '--c': r.color, '--i': i, ...(cover ? { backgroundImage: `url(${cover})` } : {}) }}
      onClick={onClick}
      aria-label={r.by ? `${r.title}, ${r.by}` : r.title}
    >
      {cover ? null : <span>{r.title}</span>}
    </button>
  );
}

// Find an album in the catalogue and put it in the crate.
const AlbumPicker = (props) => <CatalogPicker {...props} label="Find an album" hint="Daft Punk Discovery" search={searchAlbums} />;
// Find a book in the catalogue and put it on the shelf.
const BookPicker = (props) => <CatalogPicker {...props} label="Find a book" hint="Bulgakov Master and Margarita" search={searchBooks} />;

// Search a catalogue (albums or books) and pick one: it comes with its
// cover, and its colour is the cover's.
function CatalogPicker({ onPick, onCancel, label, hint, search }) {
  const [q, setQ] = useState('');
  const [found, setFound] = useState(null); // null: not searched yet
  const [error, setError] = useState('');
  const first = useRef(null);
  useEffect(() => first.current?.focus(), []);
  useEffect(() => {
    const t = q.trim();
    if (t.length < 2) {
      setFound(null);
      return undefined;
    }
    const ctl = new AbortController();
    const timer = setTimeout(() => {
      search(t, ctl.signal)
        .then((list) => {
          setFound(list);
          setError('');
        })
        .catch((e) => e.name !== 'AbortError' && setError('Search is not available right now.'));
    }, 300);
    return () => {
      clearTimeout(timer);
      ctl.abort();
    };
  }, [q]);
  return (
    <div className="cu-form cu-albums">
      <label>
        {label}
        <input ref={first} value={q} maxLength={100} placeholder={hint} onChange={(e) => setQ(e.target.value)} />
      </label>
      {error ? <p className="cu-empty">{error}</p> : null}
      {found && !found.length ? <p className="cu-empty">Nothing found.</p> : null}
      {found?.length ? (
        <ul className="cu-album-list">
          {found.map((a) => (
            <li key={a.album || a.work}>
              <button
                type="button"
                onClick={async () => {
                  const c = await pixelCover(a.cover, 16);
                  const { year, ...entry } = a;
                  onPick({ ...entry, note: '', link: '', color: c?.avg || '#888888' });
                }}
              >
                <img src={a.cover} alt="" width="40" height="40" loading="lazy" />
                <span>
                  <b>{a.title}</b>
                  <br />
                  {a.by}
                  {a.year ? `, ${a.year}` : ''}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="cu-actions">
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}

// The crate, face on, records standing in it. The one under the pointer
// rises; a click takes it out: the record goes on the player and spins.
function Records({ list, owner, onChange, focus }) {
  const [open, setOpen] = useState(focus ?? null); // index, or 'new'
  const [editing, setEditing] = useState(false);
  const rec = typeof open === 'number' ? list[open] : null;
  const save = (e) => {
    if (open === 'new') onChange([...list, e]);
    else onChange(list.map((r, i) => (i === open ? e : r)));
    setEditing(false);
    setOpen(open === 'new' ? list.length : open);
  };
  return (
    <div className="cu-music">
      <div className="cu-player" aria-hidden="true">
        <div className={`cu-platter${rec && !editing ? ' is-playing' : ''}`}>
          {rec && !editing ? <Vinyl rec={rec} /> : null}
        </div>
        <div className={`cu-arm${rec && !editing ? ' is-on' : ''}`} />
      </div>
      <div className="cu-crate-wrap">
        <div className="cu-crate">
          {list.map((r, i) => (
            <Sleeve
              key={i}
              r={r}
              i={i}
              out={open === i}
              onClick={() => {
                setOpen(i);
                setEditing(false);
              }}
            />
          ))}
          {owner && list.length < RECORD_SLOTS ? (
            <button
              type="button"
              className="cu-sleeve cu-sleeve-add"
              style={{ '--i': list.length }}
              onClick={() => {
                setOpen('new');
                setEditing(true);
              }}
              aria-label="Add a record"
            >
              <span>+</span>
            </button>
          ) : null}
          <div className="cu-crate-front" />
        </div>
      </div>
      <div className="cu-record-info">
        {editing && open === 'new' ? (
          <AlbumPicker
            onPick={save}
            onCancel={() => {
              setEditing(false);
              setOpen(null);
            }}
          />
        ) : editing ? (
          <EntryForm
            kind="records"
            entry={rec}
            colors={RECORD_COLORS}
            onSave={save}
            onCancel={() => {
              setEditing(false);
              if (open === 'new') setOpen(null);
            }}
            onRemove={
              rec
                ? () => {
                    onChange(list.filter((_, i) => i !== open));
                    setOpen(null);
                    setEditing(false);
                  }
                : null
            }
          />
        ) : rec ? (
          <>
            <About entry={rec} kind="records" />
            <div className="cu-page-actions">
              {owner ? (
                <button type="button" className="settings-link" onClick={() => setEditing(true)}>
                  Edit
                </button>
              ) : null}
              <button type="button" className="settings-link" onClick={() => setOpen(null)}>
                Stop
              </button>
            </div>
          </>
        ) : (
          <p className="cu-empty">
            {list.length ? 'Pick a record from the crate.' : owner ? 'The crate is empty. Add up to five favourite albums with +.' : 'No records here yet.'}
          </p>
        )}
      </div>
    </div>
  );
}

// The yo-yo case, opened: the same case as on My items.
function Yoyos({ owner, editable }) {
  const look = ownerLook(owner);
  return <YoyoShelf traits={look.traits} things={look.list.filter((y) => y.thing).map((y) => y.thing)} address={owner} onChanged={() => {}} guest={!editable} />;
}

const NOTE_COLORS = ['#FFE96A', '#F5F1E6', '#F7A8B8', '#A8E6B8', '#A8D0F0', '#F0B878'];

// The note board, face on: notes pinned to cork; the one under the pointer
// lifts off; a click reads it.
function Notes({ list, owner, onChange, focus }) {
  const [open, setOpen] = useState(focus ?? null);
  const [editing, setEditing] = useState(false);
  const note = typeof open === 'number' ? list[open] : null;
  const save = (e) => {
    if (open === 'new') onChange([...list, e]);
    else onChange(list.map((n, i) => (i === open ? e : n)));
    setEditing(false);
    setOpen(open === 'new' ? list.length : open);
  };
  return (
    <div className="cu-notes">
      <div className="cu-cork">
        {list.map((n, i) => (
          <button
            key={i}
            type="button"
            className={`cu-note-card${open === i ? ' is-out' : ''}`}
            style={{ '--c': n.color, '--r': `${((hash(n.title) % 7) - 3) * 1.2}deg` }}
            onClick={() => {
              setOpen(i);
              setEditing(false);
            }}
          >
            {n.title}
          </button>
        ))}
        {owner ? (
          <button
            type="button"
            className="cu-note-card cu-note-add"
            onClick={() => {
              setOpen('new');
              setEditing(true);
            }}
            aria-label="Add a note"
          >
            +
          </button>
        ) : null}
      </div>
      <div className="cu-record-info">
        {editing ? (
          <EntryForm
            kind="notes"
            entry={note}
            colors={NOTE_COLORS}
            onSave={save}
            onCancel={() => {
              setEditing(false);
              if (open === 'new') setOpen(null);
            }}
            onRemove={
              note
                ? () => {
                    onChange(list.filter((_, i) => i !== open));
                    setOpen(null);
                    setEditing(false);
                  }
                : null
            }
          />
        ) : note ? (
          <>
            <About entry={note} kind="notes" />
            {owner ? (
              <button type="button" className="settings-link" onClick={() => setEditing(true)}>
                Edit
              </button>
            ) : null}
          </>
        ) : (
          <p className="cu-empty">{list.length ? 'Pick a note.' : owner ? 'The board is empty. Pin a note with +.' : 'No notes yet.'}</p>
        )}
      </div>
    </div>
  );
}

// item: the piece opened; owner: the room's owner address; editable: the
// owner is looking (in the builder); onChange(item) keeps what they add.
export const USE_NAMES = { computer: 'Computer', records: 'Records', books: 'Bookshelf', notes: 'Notes', yoyos: 'Yo-yo case', wardrobe: 'Wardrobe' };

// inline: drawn in the profile's side menu instead of over the page; Close
// then reads Back.
export default function RoomCloseup({ item, owner, focus = null, editable = false, onChange, onClose, inline = false }) {
  const use = useOf(item.type);
  const panel = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const key = (e) => e.key === 'Escape' && closeRef.current();
    window.addEventListener('keydown', key);
    if (!inline) panel.current?.focus();
    return () => window.removeEventListener('keydown', key);
  }, []);
  const traits = use === 'wardrobe' ? getAvatar(owner) || normalize({}) : null;

  const body = (
      <div
        className={`cu-panel cu-${use}${inline ? ' is-inline' : ''}`}
        role={inline ? 'region' : 'dialog'}
        aria-modal={inline ? undefined : 'true'}
        aria-label={itemDef(item.type).name}
        tabIndex={-1}
        ref={panel}
      >
        <div className="cu-head">
          <span>{USE_NAMES[use]}</span>
          <button type="button" className="settings-link" onClick={onClose}>
            {inline ? 'Back' : 'Close'}
          </button>
        </div>
        {use === 'books' ? (
          <Books list={item.books || []} focus={focus} owner={editable} onChange={(books) => onChange?.({ ...item, books })} />
        ) : null}
        {use === 'records' ? (
          <Records list={item.records || []} focus={focus} owner={editable} onChange={(records) => onChange?.({ ...item, records })} />
        ) : null}
        {use === 'wardrobe' ? (
          <WardrobeRail traits={traits} guest={!editable} openId={focus == null ? null : RAIL_SLOTS[focus] === 'logo-tee' ? 'tee-logo' : RAIL_SLOTS[focus]} />
        ) : null}
        {use === 'notes' ? (
          <Notes list={item.notes || []} focus={focus} owner={editable} onChange={(notes) => onChange?.({ ...item, notes })} />
        ) : null}
        {use === 'yoyos' ? <Yoyos owner={owner} focus={focus} editable={editable} /> : null}
        {use === 'computer' ? <RoomComputer owner={owner} /> : null}
      </div>
  );
  if (inline) return body;
  return (
    <div className="cu-back" onClick={(e) => e.target === e.currentTarget && onClose()}>
      {body}
    </div>
  );
}
