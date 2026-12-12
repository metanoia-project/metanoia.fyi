import { NavLink } from 'react-router-dom';
import { useWeb3AuthDisconnect } from '@web3auth/modal/react';
import { useAccount } from 'wagmi';
import { isFounder } from './dao.js';
import WalletBar from './WalletBar.jsx';

const LINKS = [
  { to: '/', label: 'Home' },
  { to: '/square', label: 'Square' },
  { to: '/market', label: 'Market' },
  { to: '/inhabitants', label: 'Inhabitants' },
  { to: '/roadmap', label: 'Roadmap' },
];

export default function Nav() {
  const { address } = useAccount();
  const { disconnect } = useWeb3AuthDisconnect();
  const links = isFounder(address) ? [...LINKS, { to: '/roles', label: 'Roles' }] : LINKS;

  return (
    <>
      <nav className="dao-nav">
        {links.map((link) => (
          <NavLink
            key={link.to}
            className={({ isActive }) => (isActive ? 'join is-active' : 'join')}
            to={link.to}
            end={link.to === '/'}
          >
            {link.label}
          </NavLink>
        ))}
        <button className="join" type="button" onClick={() => disconnect()}>
          Leave
        </button>
      </nav>
      <WalletBar />
    </>
  );
}
