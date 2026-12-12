import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MemberGate, { useMember } from '../MemberGate.jsx';
import Nav from '../Nav.jsx';
import { listedThings, nickOf, statusLabel, takeThing } from '../world.js';

function Board() {
  const { address } = useMember();
  const navigate = useNavigate();
  const [tick, setTick] = useState(0);
  void tick;
  const rows = listedThings();

  return (
    <main className="cabinet">
      <Nav />
      {rows.length === 0 ? (
        <p className="soon">Nothing listed.</p>
      ) : (
        <ul className="note-list">
          {rows.map((thing) => {
            const mine = thing.holderId === address.toLowerCase();
            return (
              <li key={thing.id} className="world-card">
                <p className="world-meta">{statusLabel(thing.status)}</p>
                <strong>{thing.name}</strong>
                <p className="note">{thing.note || thing.form || 'No note yet.'}</p>
                <p className="soon">
                  Maker {nickOf(thing.makerId)}
                  {thing.holderId ? ` · holder ${nickOf(thing.holderId)}` : ''}
                </p>
                {mine ? (
                  <p className="soon">Yours. Waiting.</p>
                ) : (
                  <button
                    className="join"
                    type="button"
                    onClick={() => {
                      takeThing(address, thing.id);
                      setTick((n) => n + 1);
                      navigate('/');
                    }}
                  >
                    Take {thing.listedPrice || 'as gift'}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}

export default function Market() {
  return (
    <MemberGate>
      <Board />
    </MemberGate>
  );
}
