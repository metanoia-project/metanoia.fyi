import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Nav from '../Nav.jsx';
import LoginModal from '../LoginModal.jsx';
import { useSession } from '../demo.js';
import { listFollowers } from '../follows.js';
import { notificationsOf } from '../notifications.js';

const STAMP = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

export default function Notifications() {
  const { isConnected, address } = useSession();
  const [followers, setFollowers] = useState([]);

  useEffect(() => {
    if (!address) return undefined;
    let live = true;
    listFollowers(address)
      .then((rows) => live && setFollowers(rows))
      .catch(() => live && setFollowers([]));
    return () => {
      live = false;
    };
  }, [address]);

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

  const rows = notificationsOf(address, followers);
  const todo = rows.filter((r) => r.action);
  const rest = rows.filter((r) => !r.action);

  const list = (items) => (
    <ul className="notif-list">
      {items.map((row) => (
        <li key={row.key}>
          <Link to={row.to}>
            <span className="notif-text">{row.text}</span>
            {row.action ? <span className="notif-action">{row.action}</span> : null}
            {row.at ? <time className="notif-time">{STAMP.format(new Date(row.at))}</time> : null}
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <main className="cabinet profile">
      <Nav />
      <div className="settings">
        {!rows.length ? <p className="profile-empty">No notifications yet.</p> : null}
        {todo.length ? (
          <section className="settings-group">
            <h2 className="settings-title">Needs you · {todo.length}</h2>
            {list(todo)}
          </section>
        ) : null}
        {rest.length ? (
          <section className="settings-group">
            <h2 className="settings-title">Updates</h2>
            {list(rest)}
          </section>
        ) : null}
      </div>
    </main>
  );
}
