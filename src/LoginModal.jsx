import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AUTH_CONNECTION, WALLET_CONNECTORS } from '@web3auth/modal';
import { useWeb3Auth, useWeb3AuthConnect } from '@web3auth/modal/react';
import BrandIcon from './BrandIcon.jsx';
import PixelText from './PixelText.jsx';

// Our own login window in the pixel style. It calls the MetaMask Embedded
// Wallets SDK directly (connectTo), so their widget never shows. The same
// window serves new and returning people.
export default function LoginModal({ onClose, inline = false }) {
  const { connectTo, loading, isConnected, error } = useWeb3AuthConnect();
  const { isInitialized, initError } = useWeb3Auth();
  const [busy, setBusy] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const [email, setEmail] = useState('');

  useEffect(() => {
    if (isConnected && onClose) onClose();
  }, [isConnected, onClose]);

  useEffect(() => {
    if (inline) return undefined;
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [inline, onClose]);

  const waiting = loading || busy;
  const off = waiting || !isInitialized;

  const run = (connector, params) => {
    setBusy(true);
    const pending = params === undefined ? connectTo(connector) : connectTo(connector, params);
    Promise.resolve(pending)
      .catch(() => {})
      .finally(() => setBusy(false));
  };
  const social = (authConnection, extraLoginOptions) =>
    run(WALLET_CONNECTORS.AUTH, { authConnection, extraLoginOptions });

  const message = initError
    ? initError.message || String(initError)
    : error
      ? /invalid auth connection/i.test(error.message || '')
        ? 'This login is not turned on yet.'
        : error.message || String(error)
      : '';

  const panel = (
    <div
      className={`px-login${inline ? ' px-login-inline' : ''}`}
      role={inline ? 'region' : 'dialog'}
      aria-modal={inline ? undefined : true}
      aria-label="Log in"
    >
      {inline ? null : (
        <button className="px-login-close" type="button" aria-label="Close" onClick={onClose}>
          <PixelText text="x" cell={2} />
        </button>
      )}
      <PixelText className="px-login-title" text="log in" cell={4} />

      <button
        className="px-btn"
        type="button"
        disabled={off}
        onClick={() => social(AUTH_CONNECTION.GOOGLE)}
      >
        <BrandIcon name="google" />
        <span>Google</span>
      </button>
      <button
        className="px-btn"
        type="button"
        disabled={off}
        onClick={() => social(AUTH_CONNECTION.APPLE)}
      >
        <BrandIcon name="apple" />
        <span>Apple</span>
      </button>
      <button
        className="px-btn"
        type="button"
        disabled={off}
        onClick={() => social(AUTH_CONNECTION.TWITTER)}
      >
        <BrandIcon name="x" />
        <span>X</span>
      </button>
      {emailOpen ? (
        <form
          className="px-btn px-login-email"
          onSubmit={(e) => {
            e.preventDefault();
            const login_hint = email.trim();
            if (login_hint) social(AUTH_CONNECTION.EMAIL_PASSWORDLESS, { login_hint });
          }}
        >
          <BrandIcon name="email" />
          <input
            className="px-input"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="Email"
            aria-label="Email"
            autoFocus
            value={email}
            disabled={waiting}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button
            className="px-go"
            type="submit"
            aria-label="Continue"
            disabled={off || !email.trim()}
          >
            →
          </button>
        </form>
      ) : (
        <button className="px-btn" type="button" disabled={off} onClick={() => setEmailOpen(true)}>
          <BrandIcon name="email" />
          <span>Email</span>
        </button>
      )}
      <button
        className="px-btn"
        type="button"
        disabled={off}
        onClick={() => run(WALLET_CONNECTORS.METAMASK)}
      >
        <BrandIcon name="metamask" />
        <span>MetaMask</span>
      </button>

      {waiting ? <p className="px-login-note">…</p> : null}
      {message ? <p className="px-login-error">{message}</p> : null}
    </div>
  );

  if (inline) return panel;

  return createPortal(
    <div
      className="px-login-backdrop"
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
    >
      {panel}
    </div>,
    document.body,
  );
}
