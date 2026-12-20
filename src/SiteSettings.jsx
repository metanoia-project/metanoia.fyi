import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useWeb3AuthDisconnect } from '@web3auth/modal/react';
import { applyTheme, readTheme } from './ThemeSwitch.jsx';
import { useSession } from './demo.js';
import { SUBNAV_STYLES, setSubnavStyle, useSubnavStyle } from './subnavStyle.js';

// Three dots in the top right corner: theme switch, and sign in or log out.
// Carried over from the old static site (v3, .site-settings).
export default function SiteSettings() {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState(readTheme);
  const { isConnected } = useSession();
  const { disconnect } = useWeb3AuthDisconnect();
  const rootRef = useRef(null);
  const subnav = useSubnavStyle();

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (!open) return undefined;
    function onDown(e) {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    }
    function onKey(e) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const light = theme === 'light';

  return (
    <div ref={rootRef} className={`site-settings${open ? ' is-open' : ''}`}>
      <button
        type="button"
        className="site-settings-trigger"
        aria-label="Settings"
        aria-expanded={open}
        aria-controls="site-settings-panel"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="site-settings-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
      </button>
      {open && (
        <div id="site-settings-panel" className="site-settings-panel">
          <div className="site-settings-row">
            <span className="site-settings-label">Theme</span>
            <button
              type="button"
              className="site-settings-toggle"
              role="switch"
              aria-checked={light}
              onClick={() => setTheme(light ? 'dark' : 'light')}
            >
              <span className="site-settings-toggle-label">{light ? 'Light' : 'Dark'}</span>
              <span className="site-settings-track">
                <span className="site-settings-knob" />
              </span>
            </button>
          </div>
          <div className="site-settings-row">
            <span className="site-settings-label">Sub-pages</span>
            <span className="site-settings-choice">
              {SUBNAV_STYLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={subnav === s.id ? 'is-on' : undefined}
                  aria-pressed={subnav === s.id}
                  onClick={() => setSubnavStyle(s.id)}
                >
                  {s.label}
                </button>
              ))}
            </span>
          </div>
          {!isConnected && (
            <div className="site-settings-row site-settings-row-end">
              <Link className="site-settings-link" to="/join" onClick={() => setOpen(false)}>
                Log in
              </Link>
            </div>
          )}
          {isConnected && (
            <div className="site-settings-row site-settings-row-end">
              <button
                type="button"
                className="site-settings-link"
                onClick={() => {
                  setOpen(false);
                  disconnect();
                }}
              >
                Log out
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
