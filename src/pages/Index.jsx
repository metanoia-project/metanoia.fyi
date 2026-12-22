import { useEffect, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { useWeb3Auth } from '@web3auth/modal/react';
import { useWalletClient } from 'wagmi';
import { DEMO, useSession } from '../demo.js';
import { isFounder } from '../dao.js';
import { readFaceId } from '../faceChain.js';
import FaceQueue from '../FaceQueue.jsx';
import LoginModal from '../LoginModal.jsx';
import Nav from '../Nav.jsx';
import { getRole } from '../roles.js';
import { getAvatar, getTokenId, getUsername, patchProfile } from '../username.js';
import { ensurePerson } from '../world.js';
import RoomView from '../RoomView.jsx';
import { readRoom, roomLayout } from '../roomStore.js';
import { starterRoom } from '../roomStarter.js';

// The member's room, as they saved it in the builder (/room). The profile
// is only this room (founder's decision 2026-12-17): a member who has not
// built one yet shows the furnished starter room.
function ProfileRoom({ owner }) {
  const [state, setState] = useState({ owner: null, room: null });
  useEffect(() => {
    if (!owner) return undefined;
    let live = true;
    const starter = () => starterRoom().then((r) => live && setState({ owner, room: JSON.parse(roomLayout(r)) }));
    // Demo member: no saved room anywhere, show the furnished starter room.
    if (DEMO) {
      starter().catch(() => {});
      return () => {
        live = false;
      };
    }
    readRoom(owner)
      .then(({ room }) => (room ? live && setState({ owner, room }) : starter()))
      .catch(() => starter());
    return () => {
      live = false;
    };
  }, [owner]);
  const loaded = state.owner === owner;
  if (!loaded) return <p className="soon">…</p>;
  return (
    <section className="profile-room profile-room-only">
      <RoomView layout={state.room || {}} owner={owner} menu />
    </section>
  );
}

export default function Index() {
  const { address: viewed } = useParams();
  const { isConnected, address } = useSession();
  const { web3Auth } = useWeb3Auth();
  const { data: walletClient } = useWalletClient();
  const [chainId, setChainId] = useState(undefined);

  const guest = viewed ? viewed.toLowerCase() : null;
  const self = Boolean(address && (!guest || guest === address.toLowerCase()));
  const owner = self ? address : guest;

  useEffect(() => {
    if (!address) return;
    ensurePerson(address, { username: getUsername(address), avatar: getAvatar(address) });
  }, [address]);

  // The member's own FACE: without one they are sent to make their avatar
  // first.
  useEffect(() => {
    if (!self || !address) return undefined;
    let live = true;
    const cached = getTokenId(address);
    if (cached) setChainId(cached);
    readFaceId(address)
      .then((id) => {
        if (!live) return;
        const resolved = id || cached || null;
        setChainId(resolved);
        // Only the token id is kept: the token's traits are colours only,
        // and would overwrite the full avatar made in this browser.
        if (id) patchProfile(address, { tokenId: id });
      })
      .catch(() => live && !cached && setChainId(null));
    return () => {
      live = false;
    };
  }, [address, self]);

  if (!isConnected && !guest) {
    return (
      <main className="cabinet">
        <Nav />
        <div className="account-empty">
          <LoginModal inline />
        </div>
      </main>
    );
  }
  if (!address && !guest) {
    return (
      <main className="screen">
        <p className="soon">…</p>
      </main>
    );
  }
  if (address && !DEMO && !getUsername(address)) return <Navigate to="/join" replace />;
  const founder = isFounder(address);
  if (!DEMO && self && chainId === undefined) {
    return (
      <main className="screen">
        <p className="soon">…</p>
      </main>
    );
  }
  if (self && !DEMO && !chainId && !founder) return <Navigate to="/avatar" replace />;
  if (self && !getRole(address) && !founder) return <Navigate to="/role" replace />;

  return (
    <main className="cabinet profile profile-only-room">
      <Nav />
      <ProfileRoom owner={owner} />
      {self && founder ? <FaceQueue founder={address} web3Auth={web3Auth} walletClient={walletClient} /> : null}
    </main>
  );
}
