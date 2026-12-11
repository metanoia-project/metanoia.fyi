import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import FacePreview from '../FacePreview.jsx';
import MemberGate, { useMember } from '../MemberGate.jsx';
import Nav from '../Nav.jsx';
import { getAvatar, listProfiles } from '../username.js';
import { ensurePerson, loadWorld } from '../world.js';

function Board() {
  const { address, username } = useMember();
  useEffect(() => {
    ensurePerson(address, { username, avatar: getAvatar(address) });
  }, [address, username]);
  const fromWorld = loadWorld().inhabitants;
  const seen = new Set(fromWorld.map((person) => person.id));
  const extra = listProfiles()
    .filter((profile) => profile.username && !seen.has(profile.address))
    .map((profile) => ({
      id: profile.address,
      nick: profile.username,
      avatar: profile.avatar || null,
    }));
  const rows = [...fromWorld, ...extra];

  return (
    <main className="cabinet">
      <Nav />
      <ul className="note-list">
        {rows.map((person) => {
          const href = person.id === address.toLowerCase() ? '/' : `/u/${person.id}`;
          return (
            <li key={person.id}>
              <Link className="world-face" to={href}>
                {person.avatar ? <FacePreview traits={person.avatar} className="face-thumb" /> : <span className="face-thumb" />}
                <strong>{person.nick}</strong>
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
}

export default function Inhabitants() {
  return (
    <MemberGate>
      <Board />
    </MemberGate>
  );
}
