import { useEffect, useState } from 'react';
import { AUTH_CONNECTION, WALLET_CONNECTORS } from '@web3auth/modal';
import { useWeb3Auth, useWeb3AuthConnect } from '@web3auth/modal/react';
import { useAccount } from 'wagmi';
import { Navigate } from 'react-router-dom';
import { readFaceId } from '../faceChain.js';
import { isFounder } from '../dao.js';
import { getRole } from '../roles.js';
import { getUsername, parseUsername, patchProfile, setUsername } from '../username.js';

export default function Join() {
  const { connectTo, loading, isConnected, error } = useWeb3AuthConnect();
  const { isInitialized, initError, status } = useWeb3Auth();
  const { address } = useAccount();
  const [saved, setSaved] = useState(null);
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState('');
  const [draft, setDraft] = useState('');
  const [formError, setFormError] = useState('');
  const [chainId, setChainId] = useState(undefined);

  const username =
    address && saved?.address === address.toLowerCase()
      ? saved.username
      : getUsername(address);

  useEffect(() => {
    if (!address) return undefined;
    let live = true;
    readFaceId(address)
      .then((id) => {
        if (!live) return;
        if (id) patchProfile(address, { tokenId: id });
        setChainId(id);
      })
      .catch(() => {
        if (live) setChainId(null);
      });
    return () => {
      live = false;
    };
  }, [address]);

  if (!isConnected) {
    const waiting = loading || busy;
    const login = (connector, params) => {
      setBusy(true);
      const pending = params === undefined ? connectTo(connector) : connectTo(connector, params);
      Promise.resolve(pending).finally(() => setBusy(false));
    };
    const loginAuth = (authConnection, extraLoginOptions) => {
      login(WALLET_CONNECTORS.AUTH, { authConnection, extraLoginOptions });
    };

    return (
      <main className="screen">
        <form
          className="auth"
          onSubmit={(event) => {
            event.preventDefault();
            const login_hint = email.trim();
            if (!login_hint) return;
            loginAuth(AUTH_CONNECTION.EMAIL_PASSWORDLESS, { login_hint });
          }}
        >
          <label className="auth-field">
            Email
            <input
              className="auth-input"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              disabled={waiting}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <button className="auth-primary" type="submit" disabled={waiting || !isInitialized}>
            {waiting ? 'Connecting...' : 'Login with Email'}
          </button>
          <div className="auth-social">
            <button
              className="auth-secondary"
              type="button"
              disabled={waiting || !isInitialized}
              onClick={() => loginAuth(AUTH_CONNECTION.GOOGLE)}
            >
              Login with Google
            </button>
            <button
              className="auth-secondary"
              type="button"
              disabled={waiting || !isInitialized}
              onClick={() => loginAuth(AUTH_CONNECTION.APPLE)}
            >
              Login with Apple
            </button>
            <button
              className="auth-secondary"
              type="button"
              disabled={waiting || !isInitialized}
              onClick={() => loginAuth(AUTH_CONNECTION.TWITTER)}
            >
              Login with X
            </button>
            <button
              className="auth-secondary"
              type="button"
              disabled={waiting || !isInitialized}
              onClick={() => login(WALLET_CONNECTORS.METAMASK)}
            >
              Login with MetaMask
            </button>
          </div>
          {formError ? <p className="auth-error">{formError}</p> : null}
          {initError ? <p className="auth-error">{initError.message || String(initError)}</p> : null}
          {error ? (
            <p className="auth-error">
              {/invalid auth connection/i.test(error.message || '')
                ? 'This login is not enabled on the Embedded Wallets dashboard. Turn it on under Social Connections, then try again.'
                : error.message || String(error)}
            </p>
          ) : null}
        </form>
      </main>
    );
  }

  if (!address || status === 'connecting' || status === 'authorizing') {
    return (
      <main className="screen">
        <p className="soon">…</p>
      </main>
    );
  }

  if (!username) {
    return (
      <main className="screen">
        <form
          className="joined"
          onSubmit={(event) => {
            event.preventDefault();
            const parsed = parseUsername(draft);
            if (parsed.error) {
              setFormError(parsed.error);
              return;
            }
            setUsername(address, parsed.username);
            setSaved({ address: address.toLowerCase(), username: parsed.username });
          }}
        >
          <label className="soon" htmlFor="username">
            Username
          </label>
          <input
            id="username"
            className="username"
            name="username"
            autoComplete="username"
            autoFocus
            maxLength={24}
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              setFormError('');
            }}
          />
          {formError ? <p className="soon">{formError}</p> : null}
          <button className="join" type="submit">
            Enter
          </button>
        </form>
      </main>
    );
  }

  if (chainId === undefined) {
    return (
      <main className="screen">
        <p className="soon">…</p>
      </main>
    );
  }

  if (isFounder(address)) return <Navigate to="/" replace />;
  if (!chainId) return <Navigate to="/avatar" replace />;
  if (!getRole(address)) return <Navigate to="/role" replace />;
  return <Navigate to="/" replace />;
}
