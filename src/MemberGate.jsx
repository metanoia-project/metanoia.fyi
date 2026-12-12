import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useWeb3AuthConnect } from '@web3auth/modal/react';
import { useAccount } from 'wagmi';
import { isFounder } from './dao.js';
import { readFaceId, readMemberCount } from './faceChain.js';
import { getUsername } from './username.js';

export function useMember() {
  const { isConnected } = useWeb3AuthConnect();
  const { address } = useAccount();
  const [faceId, setFaceId] = useState(undefined);
  const [members, setMembers] = useState(undefined);
  const username = getUsername(address);

  useEffect(() => {
    if (!address) {
      setFaceId(undefined);
      return undefined;
    }
    let live = true;
    readFaceId(address)
      .then((id) => {
        if (live) setFaceId(id);
      })
      .catch(() => {
        if (live) setFaceId(null);
      });
    return () => {
      live = false;
    };
  }, [address]);

  useEffect(() => {
    let live = true;
    readMemberCount()
      .then((count) => {
        if (live) setMembers(count);
      })
      .catch(() => {
        if (live) setMembers(0);
      });
    return () => {
      live = false;
    };
  }, []);

  return { isConnected, address, username, faceId, members };
}

export default function MemberGate({ children }) {
  const { isConnected, address, username, faceId } = useMember();

  if (!isConnected) return <Navigate to="/" replace />;
  if (!address) {
    return (
      <main className="screen">
        <p className="soon">…</p>
      </main>
    );
  }
  if (!username) return <Navigate to="/join" replace />;
  if (isFounder(address)) return children;
  if (faceId === undefined) {
    return (
      <main className="screen">
        <p className="soon">…</p>
      </main>
    );
  }
  if (!faceId) return <Navigate to="/avatar" replace />;
  return children;
}
