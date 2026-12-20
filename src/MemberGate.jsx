import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import Nav from './Nav.jsx';
import LoginButton from './LoginButton.jsx';
import { DEMO, useSession } from './demo.js';
import { isFounder } from './dao.js';
import { readFaceId, readMemberCount } from './faceChain.js';
import { getUsername } from './username.js';

export function useMember() {
  const { isConnected, address } = useSession();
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

  // Signed in and set up (name and face, or founder): may vote, fund, post.
  const canAct = Boolean(
    (DEMO || isConnected) && address && (DEMO || (username && (isFounder(address) || faceId))),
  );

  return { isConnected, address, username, faceId, members, canAct };
}

// Shown to guests in place of an action: everything is readable without
// signing in, only doing something asks for it (decision 0009).
export function SignInLink({ children = 'Log in' }) {
  return <LoginButton>{children}</LoginButton>;
}

// Wraps pages that only make sense for a member, such as forms that create
// something. Guests see a sign-in prompt instead of being sent away.
export default function MemberGate({ children, action = 'continue' }) {
  const { isConnected, address, username, faceId } = useMember();

  if (DEMO) return children;

  if (!isConnected) {
    return (
      <main className="cabinet">
        <Nav />
        <p className="soon">Log in to {action}.</p>
        <SignInLink />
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
