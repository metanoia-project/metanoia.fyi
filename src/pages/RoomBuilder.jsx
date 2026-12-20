import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSignMessage } from 'wagmi';
import Nav from '../Nav.jsx';
import RoomStudio from '../RoomStudio.jsx';
import LoginButton from '../LoginButton.jsx';
import { normalizeRoom, withAvatar } from '../room.js';
import { itemsOf, readRoom, roomLayout, roomMessage, saveRoom } from '../roomStore.js';
import { DEMO, useSession } from '../demo.js';
import { starterRoom } from '../roomStarter.js';

// The profile builder. A signed-in member starts from the room they saved
// and saves it back with a wallet signature: the room, its windows and doors,
// and the things in it with the books and records they hold.
export default function RoomBuilder() {
  const { isConnected, address } = useSession();
  const { signMessageAsync } = useSignMessage();
  const [room, setRoom] = useState(() => withAvatar(normalizeRoom({})));
  const [saved, setSaved] = useState(null); // layout text last saved or loaded
  const [state, setState] = useState(''); // '', 'saving', 'error'
  const [error, setError] = useState('');

  // A member without a saved room starts from the furnished one.
  useEffect(() => {
    let live = true;
    const starter = () => starterRoom().then((r) => live && setRoom((now) => (now.items.some((i) => i.type !== 'avatar') ? now : r)));
    if (!isConnected || !address || DEMO) {
      starter();
      return () => {
        live = false;
      };
    }
    readRoom(address)
      .then(({ room: r }) => {
        if (!live) return;
        if (!r) {
          starter();
          return;
        }
        const items = itemsOf(r);
        setRoom(withAvatar(normalizeRoom({ ...r, items })));
        setSaved(roomLayout(normalizeRoom({ ...r, items })));
      })
      .catch(() => starter());
    return () => {
      live = false;
    };
  }, [isConnected, address]);

  const layout = roomLayout(room);
  const dirty = layout !== saved;

  const save = async () => {
    setState('saving');
    setError('');
    try {
      const message = await roomMessage(address, layout);
      // The wallet asks the member to sign; if its window never shows (a
      // popup behind the page, MetaMask on the phone), say so instead of
      // waiting for ever.
      setState('signing');
      const signature = await Promise.race([
        signMessageAsync({ message }),
        new Promise((_, no) => setTimeout(() => no(new Error('The wallet did not answer. Open your wallet, confirm the signature request, and try again.')), 90000)),
      ]);
      setState('saving');
      await saveRoom(address, layout, message, signature);
      setSaved(layout);
      setState('');
    } catch (e) {
      setState('error');
      setError(e.shortMessage || e.message || String(e));
    }
  };

  let action;
  if (DEMO) action = <span className="room-save-note">Saving needs a real login</span>;
  else if (!isConnected || !address) action = <LoginButton className="px-btn room-save-btn">Log in to save</LoginButton>;
  else {
    action = (
      <>
        <button className="px-btn room-save-btn" type="button" disabled={!dirty || state === 'saving' || state === 'signing'} onClick={save}>
          {state === 'signing' ? 'Confirm in your wallet…' : state === 'saving' ? 'Saving…' : dirty ? 'Save room' : 'Saved'}
        </button>
        {saved && !dirty ? (
          <Link className="room-save-link" to={`/profile/${address}`}>
            View on profile
          </Link>
        ) : null}
      </>
    );
  }

  return (
    <>
      <Nav />
      <main className="room-page">
        <div className="room-save">
          {action}
          {error ? <span className="auth-error">{error}</span> : null}
        </div>
        <RoomStudio room={room} setRoom={setRoom} owner={address} />
      </main>
    </>
  );
}
