import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import YoyoShelf from '../YoyoShelf.jsx';
import { Sprite } from '../wardrobeArt.jsx';
import WardrobeRail from '../WardrobeRail.jsx';
import { normalize } from '../avatar.js';
import { getAvatar } from '../username.js';
import { DEMO } from '../demo.js';
import Nav from '../Nav.jsx';
import LoginModal from '../LoginModal.jsx';
import { useSession } from '../demo.js';

const DEMO_TRAITS = DEMO ? normalize({}) : null;
import { thingsOf } from '../world.js';

// My items: two tabs, the wardrobe rail and the yo-yos a member holds (with
// listing for sale). Private to the owner, so it lives here and not on the
// public profile.
export default function Items() {
  const { isConnected, address } = useSession();
  const [, setTick] = useState(0);
  const [params, setParams] = useSearchParams();

  if (!isConnected || !address) {
    return (
      <main className="cabinet">
        <Nav />
        <div className="account-empty">
          <LoginModal inline />
        </div>
      </main>
    );
  }

  const held = thingsOf(address);
  const traits = getAvatar(address) || DEMO_TRAITS;
  const tab = params.get('tab') === 'yoyo' ? 'yoyo' : 'wardrobe';
  const pick = (next) => setParams(next === 'yoyo' ? { tab: 'yoyo' } : {}, { replace: true });

  return (
    <main className="cabinet profile">
      <Nav />
      <ItemsSwitch value={tab} onChange={pick} />
      <section className="profile-block rail-block" id="items-panel" role="tabpanel" aria-label={tab === 'yoyo' ? 'Yo-yos' : 'Wardrobe'}>
        {tab === 'yoyo' ? (
          <YoyoShelf traits={traits} things={held} address={address} onChanged={() => setTick((n) => n + 1)} />
        ) : (
          <WardrobeRail traits={traits} />
        )}
      </section>
    </main>
  );
}

// Two tabs without words: a hanger for the wardrobe, a yo-yo for yo-yos. A
// block slides under the chosen one; arrows move between them.
const HANGER = ['....ddd....', '...d...d...', '.......d...', '......d....', '.....d.....', '....d.d....', '..dd...dd..', 'dd.......dd', 'ddddddddddd'];
const YOYO_ICON = ['..ddddd..', '.ddd.ddd.', 'ddd...ddd', 'dd..d..dd', 'dd.ddd.dd', 'dd..d..dd', 'ddd...ddd', '.ddd.ddd.', '..ddddd..'];

function ItemsSwitch({ value, onChange }) {
  const tabs = [
    { id: 'wardrobe', label: 'Wardrobe', rows: HANGER },
    { id: 'yoyo', label: 'Yo-yos', rows: YOYO_ICON },
  ];
  const onKey = (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const next = value === 'wardrobe' ? 'yoyo' : 'wardrobe';
    onChange(next);
    requestAnimationFrame(() => document.getElementById(`items-tab-${next}`)?.focus());
  };
  return (
    <div className={`items-switch is-${value}`} role="tablist" aria-label="My items" onKeyDown={onKey}>
      <span className="items-switch-thumb" aria-hidden="true" />
      {tabs.map((t) => (
        <button
          key={t.id}
          id={`items-tab-${t.id}`}
          type="button"
          role="tab"
          aria-selected={value === t.id}
          aria-controls="items-panel"
          aria-label={t.label}
          tabIndex={value === t.id ? 0 : -1}
          className="items-switch-tab"
          onClick={() => onChange(t.id)}
        >
          <Sprite rows={t.rows} colors={{ d: 'currentColor' }} cell={3} />
        </button>
      ))}
    </div>
  );
}
