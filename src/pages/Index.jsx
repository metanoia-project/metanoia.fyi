import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useWeb3Auth, useWeb3AuthConnect } from '@web3auth/modal/react';
import { useAccount, useWalletClient } from 'wagmi';
import FacePreview from '../FacePreview.jsx';
import { isFounder } from '../dao.js';
import { localTokenPng, readFaceId, readTokenMeta } from '../faceChain.js';
import FaceQueue from '../FaceQueue.jsx';
import Nav from '../Nav.jsx';
import { getRole } from '../roles.js';
import { getAvatar, getTokenId, getUsername, patchProfile } from '../username.js';
import { addHomePost, listHomePosts, removeHomePost } from '../homePosts.js';
import {
  ensurePerson,
  inhabitant,
  listThing,
  nickOf,
  statusLabel,
  thingsOf,
} from '../world.js';

function blobSrc(url) {
  if (!url?.startsWith('data:image')) return url;
  const comma = url.indexOf(',');
  const mime = url.slice(5, url.indexOf(';')) || 'image/png';
  const binary = atob(url.slice(comma + 1));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return URL.createObjectURL(new Blob([bytes], { type: mime }));
}

function Inventory({ owner, canList, onChange }) {
  const held = thingsOf(owner);
  const [prices, setPrices] = useState({});
  if (!held.length) return null;

  return (
    <>
      <h2 className="home-section">Inventory</h2>
      <ul className="note-list">
        {held.map((thing) => (
          <li key={thing.id} className="world-card">
            <p className="world-meta">{statusLabel(thing.status)}</p>
            <strong>{thing.name}</strong>
            <p className="note">{thing.note || thing.form || 'No note yet.'}</p>
            {canList && thing.status === 'held' ? (
              <form
                className="world-actions"
                onSubmit={(event) => {
                  event.preventDefault();
                  listThing(owner, thing.id, prices[thing.id] || '');
                  onChange();
                }}
              >
                <input
                  className="auth-input"
                  placeholder="Price or gift note"
                  value={prices[thing.id] || ''}
                  onChange={(event) =>
                    setPrices((prev) => ({ ...prev, [thing.id]: event.target.value }))
                  }
                />
                <button className="join" type="submit">
                  List
                </button>
              </form>
            ) : null}
          </li>
        ))}
      </ul>
    </>
  );
}

export default function Index() {
  const { address: viewed } = useParams();
  const { isConnected } = useWeb3AuthConnect();
  const { web3Auth } = useWeb3Auth();
  const { address } = useAccount();
  const { data: walletClient } = useWalletClient();
  const [chainId, setChainId] = useState(undefined);
  const [tokenImage, setTokenImage] = useState(null);
  const [chainTraits, setChainTraits] = useState(null);
  const [draft, setDraft] = useState('');
  const [tick, setTick] = useState(0);
  const [posts, setPosts] = useState([]);
  const [postError, setPostError] = useState('');

  const guest = viewed ? viewed.toLowerCase() : null;
  const self = Boolean(address && (!guest || guest === address.toLowerCase()));
  const owner = self ? address : guest;
  const username = getUsername(self ? address : owner) || (owner ? inhabitant(owner)?.nick : null);
  const avatar = getAvatar(owner) || inhabitant(owner)?.avatar;

  useEffect(() => {
    if (!address) return;
    ensurePerson(address, { username: getUsername(address), avatar: getAvatar(address) });
  }, [address]);

  useEffect(() => {
    if (!owner) {
      setPosts([]);
      return undefined;
    }
    let live = true;
    listHomePosts(owner)
      .then((rows) => {
        if (live) setPosts(rows);
      })
      .catch((e) => {
        if (live) setPostError(e.message || String(e));
      });
    return () => {
      live = false;
    };
  }, [owner, tick]);

  useEffect(() => {
    if (!owner) return undefined;
    let live = true;
    let blob;
    const cached = getTokenId(owner);
    if (self && cached) {
      setChainId(cached);
      setTokenImage(localTokenPng(cached));
    }
    readFaceId(owner)
      .then(async (id) => {
        if (!live) return;
        const resolved = id || cached || null;
        if (self) setChainId(resolved);
        if (self && id) patchProfile(address, { tokenId: id });
        if (!resolved) {
          if (self) setTokenImage(null);
          return;
        }
        const local = localTokenPng(resolved);
        if (local) setTokenImage(local);
        const meta = await readTokenMeta(resolved);
        if (!live) return;
        if (meta.traits) {
          setChainTraits(meta.traits);
          if (self) {
            patchProfile(address, { avatar: meta.traits });
            ensurePerson(address, { username: getUsername(address), avatar: meta.traits });
          }
        }
        const onchain = meta.image;
        if (!onchain || onchain === local) return;
        if (onchain.startsWith('http') && onchain.includes('metanoia.fyi')) return;
        blob = blobSrc(onchain);
        setTokenImage(blob);
      })
      .catch(() => {
        if (!live) return;
        if (self && !cached) setChainId(null);
      });
    return () => {
      live = false;
      if (blob) URL.revokeObjectURL(blob);
    };
  }, [address, owner, self]);

  if (!isConnected) {
    return (
      <main className="home">
        <p className="home-slot">title</p>
        <p className="home-slot">text</p>
        <Link className="join" to="/join">
          Join
        </Link>
      </main>
    );
  }

  if (!address) {
    return (
      <main className="screen">
        <p className="soon">…</p>
      </main>
    );
  }

  if (!getUsername(address)) return <Navigate to="/join" replace />;
  const founder = isFounder(address);
  if (self && chainId === undefined) {
    return (
      <main className="screen">
        <p className="soon">…</p>
      </main>
    );
  }
  if (self && !chainId && !founder) return <Navigate to="/avatar" replace />;
  const role = getRole(address);
  if (self && !role && !founder) return <Navigate to="/role" replace />;

  const shownTraits = avatar || chainTraits;

  return (
    <main className="cabinet">
      <Nav />
      <div className="home-person">
        {tokenImage ? (
          <img
            className="home-face"
            src={tokenImage}
            alt=""
            onError={(event) => {
              event.currentTarget.style.display = 'none';
              setTokenImage(null);
            }}
          />
        ) : (
          <FacePreview traits={shownTraits} className="home-face" />
        )}
        <p className="home-name">{username || nickOf(owner)}</p>
      </div>
      {self && founder ? (
        <FaceQueue founder={address} web3Auth={web3Auth} walletClient={walletClient} />
      ) : null}
      {self ? (
        <form
          className="note-form"
          onSubmit={async (event) => {
            event.preventDefault();
            setPostError('');
            try {
              await addHomePost(address, draft);
              setDraft('');
              setTick((n) => n + 1);
            } catch (e) {
              setPostError(e.message || String(e));
            }
          }}
        >
          <textarea
            id="home-post"
            className="note-input"
            name="note"
            rows={3}
            maxLength={500}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <button className="join" type="submit" disabled={!draft.trim()}>
            Post
          </button>
          {postError ? <p className="auth-error">{postError}</p> : null}
        </form>
      ) : null}
      {posts.length ? (
        <ul className="note-list">
          {posts.map((post) => (
            <li key={post.id} className="note">
              {post.body}
              {self ? (
                <button
                  className="note-forget"
                  type="button"
                  onClick={async () => {
                    setPostError('');
                    try {
                      await removeHomePost(address, post.id);
                      setTick((n) => n + 1);
                    } catch (e) {
                      setPostError(e.message || String(e));
                    }
                  }}
                >
                  Delete
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {owner ? (
        <Inventory
          owner={owner}
          canList={self}
          onChange={() => setTick((n) => n + 1)}
        />
      ) : null}
    </main>
  );
}
