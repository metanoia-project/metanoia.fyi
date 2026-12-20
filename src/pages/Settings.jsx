import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  useEnableMFA,
  useManageMFA,
  useWalletUI,
  useWeb3AuthConnect,
  useWeb3AuthDisconnect,
  useWeb3AuthUser,
} from '@web3auth/modal/react';
import { useSignMessage } from 'wagmi';
import Nav from '../Nav.jsx';
import { contactMessage, readContact, saveContact } from '../contact.js';
import LoginModal from '../LoginModal.jsx';
import { DEMO, useSession } from '../demo.js';
import { applyTheme, readTheme } from '../ThemeSwitch.jsx';
import { getRole } from '../roles.js';
import { isFounder } from '../dao.js';
import { getUsername, parseUsername, setUsername } from '../username.js';

// Account settings. Login, email and two-factor belong to MetaMask Embedded
// Wallets (Web3Auth): we can show them and open their screens, not change them.

const LOGIN_NAMES = {
  google: 'Google',
  apple: 'Apple',
  twitter: 'X',
  email_passwordless: 'Email',
  metamask: 'MetaMask',
};

function ContactEmail({ address }) {
  const { signMessageAsync } = useSignMessage();
  const [contact, setContact] = useState(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  useEffect(() => {
    let live = true;
    readContact(address)
      .then((row) => live && setContact(row))
      .catch(() => live && setContact({ set: false, offline: true }));
    return () => {
      live = false;
    };
  }, [address]);

  const save = async (email) => {
    setBusy(true);
    setNote('');
    try {
      const message = contactMessage(address, email);
      const signature = await signMessageAsync({ message });
      const row = await saveContact(address, message, signature);
      setContact(row);
      setEditing(false);
      setDraft('');
    } catch (e) {
      setNote(/rejected|denied/i.test(e?.message || '') ? 'Cancelled' : e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  if (!contact) return <span className="settings-note">…</span>;
  if (contact.offline) return <span className="settings-note">Unavailable right now</span>;

  if (!editing) {
    return (
      <>
        <span>{contact.set ? contact.masked : '—'}</span>
        <button className="settings-link" type="button" onClick={() => setEditing(true)}>
          {contact.set ? 'Change' : 'Add'}
        </button>
        {contact.set ? (
          <button className="settings-link" type="button" disabled={busy} onClick={() => save('')}>
            Remove
          </button>
        ) : null}
        {note ? <span className="settings-note">{note}</span> : null}
      </>
    );
  }

  return (
    <form
      className="settings-inline"
      onSubmit={(event) => {
        event.preventDefault();
        const email = draft.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
          setNote('Check the address');
          return;
        }
        save(email);
      }}
    >
      <input
        className="settings-input"
        type="email"
        name="contact-email"
        autoComplete="email"
        autoFocus
        value={draft}
        disabled={busy}
        onChange={(event) => {
          setDraft(event.target.value);
          setNote('');
        }}
      />
      <button className="settings-link" type="submit" disabled={busy || !draft.trim()}>
        {busy ? 'Confirm in wallet…' : 'Save'}
      </button>
      <button className="settings-link" type="button" disabled={busy} onClick={() => setEditing(false)}>
        Cancel
      </button>
      {note ? <span className="settings-note">{note}</span> : null}
    </form>
  );
}

function Row({ label, children }) {
  return (
    <div className="settings-row">
      <span className="settings-label">{label}</span>
      <div className="settings-value">{children}</div>
    </div>
  );
}

export default function Settings() {
  const { isConnected, address } = useSession();
  const { connectorName } = useWeb3AuthConnect();
  const { userInfo, isMFAEnabled } = useWeb3AuthUser();
  const { enableMFA, loading: enabling } = useEnableMFA();
  const { manageMFA, loading: managing } = useManageMFA();
  const { showWalletUI, loading: walletLoading } = useWalletUI();
  const { disconnect } = useWeb3AuthDisconnect();

  const [theme, setTheme] = useState(readTheme);
  const [draft, setDraft] = useState('');
  const [nameNote, setNameNote] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (address) setDraft(getUsername(address) || '');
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

  const embedded = connectorName === 'auth';
  const method =
    LOGIN_NAMES[connectorName === 'metamask' ? 'metamask' : userInfo?.authConnection || userInfo?.typeOfLogin] ||
    (DEMO ? 'Demo' : '—');
  const role = getRole(address);
  const short = `${address.slice(0, 6)}…${address.slice(-4)}`;
  const saved = getUsername(address) || '';

  const tryIt = async (fn) => {
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(e?.message || String(e));
    }
  };

  return (
    <main className="cabinet profile">
      <Nav />
      <div className="settings">
        <section className="settings-group">
          <h2 className="settings-title">Account</h2>
          <Row label="Signed in with">{method}</Row>
          <Row label="Login email">{userInfo?.email || '—'}</Row>
          <Row label="Contact email">
            {DEMO ? <span className="settings-note">Needs a real login</span> : <ContactEmail address={address} />}
          </Row>
          <Row label="Address">
            <button
              className="settings-link settings-address"
              type="button"
              onClick={() =>
                navigator.clipboard?.writeText(address).then(() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                })
              }
            >
              {copied ? 'Copied' : short}
            </button>
            <a
              className="settings-link"
              href={`https://basescan.org/address/${address}`}
              target="_blank"
              rel="noreferrer"
            >
              Basescan ↗
            </a>
          </Row>
        </section>

        <section className="settings-group">
          <h2 className="settings-title">Profile</h2>
          <Row label="Username">
            <form
              className="settings-inline"
              onSubmit={(event) => {
                event.preventDefault();
                const parsed = parseUsername(draft);
                if (parsed.error) {
                  setNameNote(parsed.error);
                  return;
                }
                setUsername(address, parsed.username);
                setNameNote('Saved');
              }}
            >
              <input
                className="settings-input"
                name="username"
                maxLength={24}
                value={draft}
                onChange={(event) => {
                  setDraft(event.target.value);
                  setNameNote('');
                }}
              />
              <button className="settings-link" type="submit" disabled={!draft.trim() || draft === saved}>
                Save
              </button>
              {nameNote ? <span className="settings-note">{nameNote}</span> : null}
            </form>
          </Row>
          <Row label="Role">
            <span>
              {role
                ? `${role.role}${role.status === 'verified' ? ' ✓' : ' (pending)'}`
                : isFounder(address)
                  ? 'Founder'
                  : '—'}
            </span>
            {!isFounder(address) ? (
              <Link className="settings-link" to="/role">
                Change
              </Link>
            ) : null}
          </Row>
          <Row label="Avatar">
            <Link className="settings-link" to="/avatar">
              Edit
            </Link>
          </Row>
        </section>

        {embedded ? (
          <section className="settings-group">
            <h2 className="settings-title">Security</h2>
            <Row label="Two-factor">
              <span>{isMFAEnabled ? 'On' : 'Off'}</span>
              {isMFAEnabled ? (
                <button
                  className="settings-link"
                  type="button"
                  disabled={managing}
                  onClick={() => tryIt(() => manageMFA())}
                >
                  Manage
                </button>
              ) : (
                <button
                  className="settings-link"
                  type="button"
                  disabled={enabling}
                  onClick={() => tryIt(() => enableMFA())}
                >
                  Turn on
                </button>
              )}
            </Row>
            <Row label="Wallet">
              <button
                className="settings-link"
                type="button"
                disabled={walletLoading}
                onClick={() => tryIt(() => showWalletUI())}
              >
                Open
              </button>
            </Row>
          </section>
        ) : null}

        <section className="settings-group">
          <h2 className="settings-title">Appearance</h2>
          <Row label="Theme">
            {['dark', 'light'].map((t) => (
              <button
                key={t}
                type="button"
                className={`settings-link${theme === t ? ' is-on' : ''}`}
                aria-pressed={theme === t}
                onClick={() => {
                  setTheme(t);
                  applyTheme(t);
                }}
              >
                {t === 'dark' ? 'Dark' : 'Light'}
              </button>
            ))}
          </Row>
        </section>

        {error ? <p className="px-login-error">{error}</p> : null}

        <button className="px-btn settings-logout" type="button" onClick={() => disconnect()}>
          Log out
        </button>
      </div>
    </main>
  );
}
