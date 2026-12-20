import { useEffect, useState } from 'react';
import { useWeb3Auth, useWeb3AuthConnect } from '@web3auth/modal/react';
import { useAccount } from 'wagmi';
import { Navigate } from 'react-router-dom';
import Nav from '../Nav.jsx';
import LoginModal from '../LoginModal.jsx';
import { readFaceId } from '../faceChain.js';
import { isFounder } from '../dao.js';
import { getRole } from '../roles.js';
import { getUsername, parseUsername, patchProfile, setUsername } from '../username.js';

export default function Join() {
  const { isConnected } = useWeb3AuthConnect();
  const { status } = useWeb3Auth();
  const { address } = useAccount();
  const [saved, setSaved] = useState(null);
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
    return (
      <main className="cabinet">
        <Nav />
        <div className="account-empty">
          <LoginModal inline />
        </div>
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
