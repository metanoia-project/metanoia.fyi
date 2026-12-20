// Plain, readable page frame for the Protocol section (no mat; Timothy 2026-12-18: simple and clear, it is the hardest part).
import Nav from './Nav.jsx';
import PixelText from './PixelText.jsx';
import './projects.css';

export default function ProtocolShell({ title, lead, action, children }) {
  return (
    <main className="cabinet pr-page">
      <Nav />
      <div className="pr-wrap">
        <header className="pr-head">
          <h1>
            <PixelText text={title} cell={4} />
          </h1>
          {action || null}
        </header>
        {lead ? <p className="pr-lead">{lead}</p> : null}
        {children}
      </div>
    </main>
  );
}
