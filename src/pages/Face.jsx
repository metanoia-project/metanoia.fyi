import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useWeb3Auth } from '@web3auth/modal/react';
import { useWalletClient } from 'wagmi';
import { DEMO, useSession } from '../demo.js';
import AvatarStudio from '../AvatarStudio.jsx';
import { SignInLink } from '../MemberGate.jsx';
import { normalize, pngDataUrl } from '../avatar.js';
import { readFaceId } from '../faceChain.js';
import { getMintRequest } from '../mintQueue.js';
import { getAvatar, getUsername, patchProfile } from '../username.js';
import { ensurePerson } from '../world.js';
import { mintFace } from '../mintFace.js';

export default function Face() {
  const { isConnected, address } = useSession();
  const { web3Auth } = useWeb3Auth();
  const { data: walletClient } = useWalletClient();
  const [traits, setTraits] = useState(() => normalize({}));
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [queued, setQueued] = useState(() => Boolean(getMintRequest(address)));
  const [error, setError] = useState('');
  const [owned, setOwned] = useState(undefined);

  const username = getUsername(address);

  useEffect(() => {
    const saved = getAvatar(address);
    if (saved) setTraits(normalize(saved));
    setQueued(Boolean(getMintRequest(address)));
  }, [address]);

  useEffect(() => {
    if (!address) return undefined;
    let live = true;
    readFaceId(address)
      .then((id) => {
        if (live) setOwned(id);
      })
      .catch(() => {
        if (live) setOwned(null);
      });
    return () => {
      live = false;
    };
  }, [address]);

  if (!DEMO && address && !username) return <Navigate to="/join" replace />;
  if (isConnected && owned === undefined) {
    return (
      <main className="screen">
        <p className="soon">…</p>
      </main>
    );
  }
  if (owned) return <Navigate to="/" replace />;
  if (address && done) return <Navigate to="/role" replace />;
  if (address && queued) {
    return (
      <main className="screen">
        <p className="soon">…</p>
      </main>
    );
  }

  return (
    <main className="studio">
      <p className="soon">Create digital yourself. A dropped look cannot be minted again.</p>
      <AvatarStudio traits={traits} setTraits={setTraits} error={error} />
      {!isConnected ? <SignInLink>Sign in to keep this face</SignInLink> : null}
      {isConnected ? (
        <button
          className="join"
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError('');
            try {
              const image = await pngDataUrl(traits);
              const minted = await mintFace({
                web3Auth,
                walletClient,
                address,
                traits,
                image,
              });
              if (minted?.queued) {
                setQueued(true);
                setBusy(false);
                return;
              }
              patchProfile(address, {
                avatar: traits,
                tokenId: minted.tokenId || null,
                tx: minted.tx || null,
                contract: minted.contract || null,
              });
              ensurePerson(address, { username, avatar: traits });
              setDone(true);
            } catch (e) {
              setError(e.message || String(e));
              setBusy(false);
            }
          }}
        >
          {busy ? '…' : 'Keep this face'}
        </button>
      ) : null}
    </main>
  );
}
