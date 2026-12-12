import { useEffect, useState } from 'react';
import Nav from '../Nav.jsx';
import { groupIssues, issuesUrl, loadIssues } from '../roadmap.js';

export default function Roadmap() {
  const [groups, setGroups] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    loadIssues()
      .then((rows) => setGroups(groupIssues(rows)))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <main className="cabinet">
      <Nav />
      <h1 className="home-section">Roadmap</h1>
      <p className="soon roadmap-meta">Open tasks and decisions of the DAO</p>
      {error ? <p className="soon">Could not load tasks: {error}</p> : null}
      {!groups && !error ? <p className="soon">Loading…</p> : null}
      {groups?.map((group) => {
        const done = group.rows.filter((row) => row.state === 'closed').length;
        return (
          <section key={group.label}>
            <h2 className="home-section roadmap-group">
              {group.title} · {done}/{group.rows.length}
            </h2>
            <ul className="proposal-list">
              {group.rows.map((row) => (
                <li key={row.number}>
                  <a className="proposal-row" href={row.url} target="_blank" rel="noreferrer">
                    <span className="roadmap-title">
                      {row.state === 'closed' ? '✓ ' : ''}
                      {row.title}
                    </span>
                    <span className="soon roadmap-meta">
                      #{row.number} · {row.state === 'closed' ? 'done' : 'open'}
                      {row.comments ? ` · ${row.comments} comments` : ''}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <a className="join" href={issuesUrl()} target="_blank" rel="noreferrer">
        Discuss on GitHub
      </a>
    </main>
  );
}
