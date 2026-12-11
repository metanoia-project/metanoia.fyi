import MemberGate, { useMember } from '../MemberGate.jsx';
import Nav from '../Nav.jsx';
import { FOUNDER, isFounder } from '../dao.js';

function Board() {
  const { address } = useMember();

  return (
    <main className="cabinet">
      <Nav />
      <p className="soon">USDC</p>
      <p className="soon">Safe</p>
      <p className="soon">T1 Execution</p>
      <p className="soon">{FOUNDER}</p>
      <p className="soon">{isFounder(address) ? 'signer' : 'member'}</p>
    </main>
  );
}

export default function Treasury() {
  return (
    <MemberGate>
      <Board />
    </MemberGate>
  );
}
