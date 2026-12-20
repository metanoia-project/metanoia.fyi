// Marketplace: units of delivered runs (author's share, leftovers) and resale of owned units. 1% of each sale to the treasury.
// Same mat as Projects. Logic in src/market.js; units become NFTs on-chain later (docs/projects.md).
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMember } from '../MemberGate.jsx';
import Nav from '../Nav.jsx';
import PixelText from '../PixelText.jsx';
import TshirtView from '../TshirtView.jsx';
import YoyoView from '../YoyoView.jsx';
import { isFounder } from '../dao.js';
import { buy, listings, owned, pendingListings, reviewListing, sell, sellUsed, seedMarketDemo } from '../market.js';
import '../projects.css';

const CONDITIONS = ['Like new', 'Good', 'Worn'];
const KINDS = [['yoyo', 'Yo-yo'], ['tshirt', 'T-shirt'], ['other', 'Other']];

// Shrinks a photo to a small JPEG data URL so it fits in localStorage.
function shrink(file) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 480 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = () => resolve('');
    img.src = URL.createObjectURL(file);
  });
}

const pad = (n) => String(n).padStart(2, '0');

export default function Marketplace() {
  const { address } = useMember();
  const [, bump] = useState(0);
  const [msg, setMsg] = useState('');
  const [prices, setPrices] = useState({});
  const [used, setUsed] = useState({ title: '', object: 'yoyo', condition: 'Good', price: '', photo: '' });
  const [open, setOpen] = useState(false);
  if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('demo')) seedMarketDemo();
  const rows = listings();
  const mine = address ? owned(address) : [];
  const pending = address ? pendingListings(address) : [];
  const founder = isFounder(address);

  const act = (fn) => {
    const out = fn();
    setMsg(out && out.error ? out.error : '');
    bump((n) => n + 1);
  };

  return (
    <main className="cabinet mk-page">
      <Nav />
      <header className="mk-head">
        <h1>
          <PixelText text="Market" cell={5} />
          <PixelText text={`/${pad(rows.length)}`} cell={2} />
        </h1>
        <div className="mk-links">
          <button type="button" onClick={() => setOpen((v) => !v)}>
            <PixelText text={open ? '- Used item' : '+ Used item'} cell={2} />
          </button>
          <Link to="/projects">
            <PixelText text="Projects >" cell={2} />
          </Link>
        </div>
      </header>

      {open ? (
        <form
          className="mk-used"
          onSubmit={(e) => {
            e.preventDefault();
            act(() => {
              const out = sellUsed(address, used);
              if (out.ok) {
                setUsed({ title: '', object: 'yoyo', condition: 'Good', price: '', photo: '' });
                setOpen(false);
              }
              return out;
            });
          }}
        >
          <input placeholder="Name" value={used.title} maxLength={40} onChange={(e) => setUsed({ ...used, title: e.target.value })} />
          <select aria-label="Type" value={used.object} onChange={(e) => setUsed({ ...used, object: e.target.value })}>
            {KINDS.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
          <select aria-label="Condition" value={used.condition} onChange={(e) => setUsed({ ...used, condition: e.target.value })}>
            {CONDITIONS.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <input className="mk-price" inputMode="decimal" placeholder="USDC" value={used.price} onChange={(e) => setUsed({ ...used, price: e.target.value })} />
          <label className="mk-file">
            <PixelText text={used.photo ? 'Photo added' : 'Photo'} cell={2} />
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const f = e.target.files && e.target.files[0];
                if (f) {
                  const photo = await shrink(f);
                  setUsed((u) => ({ ...u, photo }));
                }
              }}
            />
          </label>
          <button type="submit">
            <PixelText text="List" cell={2} />
          </button>
        </form>
      ) : null}

      {rows.length === 0 ? (
        <p className="mk-empty">
          <PixelText text="Nothing listed yet" cell={3} />
        </p>
      ) : (
        <ul className="mk-grid">
          {rows.map((l) => (
            <li key={l.id} className="mk-card">
              <div className="mk-pic" aria-hidden="true">
                {l.photo ? <img src={l.photo} alt="" /> : l.object === 'tshirt' ? <TshirtView specs={{}} /> : l.object === 'other' ? <PixelText text="?" cell={8} /> : <YoyoView specs={{}} />}
              </div>
              <div className="mk-info">
                <strong>
                  <PixelText text={l.title} cell={2} />
                </strong>
                <span className="mk-sub">
                  <PixelText text={`${l.kind} · ${l.qty} left`} cell={1} />
                </span>
                <div className="mk-buy">
                  <span>
                    <PixelText text={`${l.price} USDC`} cell={2} />
                  </span>
                  <button type="button" onClick={() => act(() => buy(address, l.id))}>
                    <PixelText text="Buy" cell={2} />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {pending.length ? (
        <section className="mk-mine">
          <h2>
            <PixelText text={founder ? 'To approve' : 'Waiting for approval'} cell={3} />
          </h2>
          <ul>
            {pending.map((r) => (
              <li key={r.id}>
                <PixelText text={`${r.title} · ${r.condition} · ${r.price} USDC`} cell={2} />
                {founder ? (
                  <>
                    <button type="button" onClick={() => act(() => reviewListing(address, r.id, true))}>
                      <PixelText text="Approve" cell={2} />
                    </button>
                    <button type="button" onClick={() => act(() => reviewListing(address, r.id, false))}>
                      <PixelText text="Reject" cell={2} />
                    </button>
                  </>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {mine.length ? (
        <section className="mk-mine">
          <h2>
            <PixelText text="Yours" cell={3} />
          </h2>
          <ul>
            {mine.map((o) => (
              <li key={o.p.id}>
                <PixelText text={`${o.p.title} · ${o.qty}`} cell={2} />
                <input
                  className="mk-price"
                  inputMode="decimal"
                  aria-label="Price"
                  value={prices[o.p.id] ?? o.price}
                  onChange={(e) => setPrices((p) => ({ ...p, [o.p.id]: e.target.value }))}
                />
                <button
                  type="button"
                  onClick={() => act(() => sell(address, { projectId: o.p.id, title: o.p.title, object: o.p.object, qty: o.qty, price: prices[o.p.id] ?? o.price }))}
                >
                  <PixelText text="List" cell={2} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {msg ? (
        <p className="mk-msg" role="status">
          {msg}
        </p>
      ) : null}
    </main>
  );
}
