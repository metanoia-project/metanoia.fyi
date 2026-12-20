import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMember, SignInLink } from './MemberGate.jsx';
import { getUsername } from './username.js';
import { listFollowers, readFollows, setFollow } from './follows.js';
import { hideGuestbook, listFollowing, readGuestbook, writeGuestbook } from './guestbook.js';
import { listRuns } from './runs.js';
import { listTasks } from './tasks.js';

// The computer in a member's room, opened: a screen with three tabs
// (docs/room-functions.md). People: followers, following, follow and
// messages. Projects: the member's projects and tasks. Guestbook: visitors
// leave a line; the owner hides one.

const lc = (a) => String(a || '').toLowerCase();
const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;
const nameOf = (a) => getUsername(a) || short(a);

function Person({ address }) {
  return (
    <li>
      <Link to={`/profile/${address}`}>{nameOf(address)}</Link>
    </li>
  );
}

function People({ owner, viewer }) {
  const [counts, setCounts] = useState(null);
  const [followers, setFollowers] = useState([]);
  const [following, setFollowing] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const load = () =>
    Promise.all([readFollows(owner, viewer), listFollowers(owner), listFollowing(owner)])
      .then(([c, a, b]) => {
        setCounts(c);
        setFollowers(a.map((r) => r.follower));
        setFollowing(b.map((r) => r.followee));
        setError('');
      })
      .catch(() => setError('People are not available right now.'));
  useEffect(() => {
    load();
  }, [owner, viewer]); // eslint-disable-line react-hooks/exhaustive-deps
  const self = viewer && lc(viewer) === lc(owner);
  const follow = async () => {
    setBusy(true);
    await setFollow(viewer, owner, !counts?.followed).catch(() => null);
    await load();
    setBusy(false);
  };
  const followsNow = Boolean(counts?.followed);
  return (
    <div className="pc-people">
      {error ? <p className="cu-empty">{error}</p> : null}
      <div className="pc-actions">
        {self ? null : viewer ? (
          <button type="button" className="settings-link" disabled={busy || !counts} onClick={follow}>
            {followsNow ? 'Unfollow' : 'Follow'}
          </button>
        ) : (
          <SignInLink>Log in to follow</SignInLink>
        )}
        <button type="button" className="settings-link" disabled title="Messages come next">
          Message
        </button>
      </div>
      <div className="pc-cols">
        <section>
          <h4>Followers {counts ? `· ${counts.followers}` : ''}</h4>
          {followers.length ? <ul>{followers.map((a) => <Person key={a} address={a} />)}</ul> : <p className="cu-empty">No followers yet.</p>}
        </section>
        <section>
          <h4>Following {counts ? `· ${counts.following}` : ''}</h4>
          {following.length ? <ul>{following.map((a) => <Person key={a} address={a} />)}</ul> : <p className="cu-empty">Not following anyone yet.</p>}
        </section>
      </div>
      <p className="pc-note">Messages between members are coming soon.</p>
    </div>
  );
}

// Projects (runs) the member started, backs, designs or makes, and tasks
// they set or took.
function Projects({ owner }) {
  const me = lc(owner);
  const runs = listRuns().filter(
    (r) => r.author === me || r.designer === me || r.manufacturer === me || (r.funders || []).some((f) => lc(f.address) === me),
  );
  const tasks = listTasks().filter((t) => t.author === me || t.assignee === me);
  const roleIn = (r) =>
    r.author === me ? 'Started' : r.designer === me ? 'Designer' : r.manufacturer === me ? 'Manufacturer' : 'Backer';
  return (
    <div className="pc-projects">
      <section>
        <h4>Projects</h4>
        {runs.length ? (
          <ul>
            {runs.map((r) => (
              <li key={r.id}>
                <Link to={`/projects/${r.id}`}>{r.model}</Link> <span className="pc-meta">{roleIn(r)} · {r.status}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="cu-empty">No projects yet.</p>
        )}
      </section>
      <section>
        <h4>Tasks</h4>
        {tasks.length ? (
          <ul>
            {tasks.map((t) => (
              <li key={t.id}>
                <Link to={`/tasks/${t.id}`}>{t.title}</Link> <span className="pc-meta">{t.author === me ? 'Set' : 'Doing'} · {t.status}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="cu-empty">No tasks yet.</p>
        )}
      </section>
    </div>
  );
}

function Guestbook({ owner, viewer }) {
  const isOwner = viewer && lc(viewer) === lc(owner);
  const [list, setList] = useState(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const load = () =>
    readGuestbook(owner, { owner: isOwner })
      .then((l) => {
        setList(l);
        setError('');
      })
      .catch(() => setError('The guestbook is not available right now.'));
  useEffect(() => {
    load();
  }, [owner, isOwner]); // eslint-disable-line react-hooks/exhaustive-deps
  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    try {
      await writeGuestbook(owner, viewer, text.trim());
      setText('');
      await load();
    } catch {
      setError('Could not write it. Try again.');
    }
    setBusy(false);
  };
  return (
    <div className="pc-guestbook">
      {isOwner ? null : viewer ? (
        <form className="pc-write" onSubmit={send}>
          <textarea value={text} maxLength={500} rows={2} placeholder="Leave a line for the owner" onChange={(e) => setText(e.target.value)} />
          <button type="submit" className="settings-link" disabled={busy || !text.trim()}>
            Sign the guestbook
          </button>
        </form>
      ) : (
        <SignInLink>Log in to sign the guestbook</SignInLink>
      )}
      {error ? <p className="cu-empty">{error}</p> : null}
      {list && !list.length ? <p className="cu-empty">Nobody has signed yet.</p> : null}
      <ul className="pc-entries">
        {(list || []).map((g) => (
          <li key={g.id} className={g.hidden ? 'is-hidden' : ''}>
            <p>{g.body}</p>
            <span className="pc-meta">
              <Link to={`/profile/${g.author}`}>{nameOf(g.author)}</Link> · {new Date(g.created_at).toLocaleDateString()}
              {isOwner ? (
                <button
                  type="button"
                  className="settings-link"
                  onClick={() => hideGuestbook(owner, g.id, !g.hidden).then(load).catch(() => null)}
                >
                  {g.hidden ? 'Show' : 'Hide'}
                </button>
              ) : null}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const TABS = [
  ['people', 'People'],
  ['projects', 'Projects'],
  ['guestbook', 'Guestbook'],
];

export default function RoomComputer({ owner }) {
  const { address } = useMember();
  const [tab, setTab] = useState('people');
  return (
    <div className="pc-screen">
      <div className="pc-tabs" role="tablist">
        {TABS.map(([id, name]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'is-on' : ''} onClick={() => setTab(id)}>
            {name}
          </button>
        ))}
      </div>
      <div className="pc-body" role="tabpanel">
        {tab === 'people' ? <People owner={owner} viewer={address} /> : null}
        {tab === 'projects' ? <Projects owner={owner} /> : null}
        {tab === 'guestbook' ? <Guestbook owner={owner} viewer={address} /> : null}
      </div>
    </div>
  );
}
