import { NavLink, useLocation } from 'react-router-dom';
import { useWeb3AuthDisconnect } from '@web3auth/modal/react';
import { useAccount } from 'wagmi';
import { SECTIONS, sectionOf } from './sections.js';
import WalletBar from './WalletBar.jsx';

function linkClass({ isActive }) {
  return isActive ? 'join is-active' : 'join';
}

export default function Nav() {
  const { pathname } = useLocation();
  const { isConnected } = useAccount();
  const { disconnect } = useWeb3AuthDisconnect();
  const current = sectionOf(pathname);

  return (
    <>
      <nav className="dao-nav">
        {SECTIONS.map((section) => (
          <NavLink
            key={section.id}
            className={() => linkClass({ isActive: current?.id === section.id })}
            to={section.pages[0].path}
          >
            {section.label}
          </NavLink>
        ))}
        {isConnected && (
          <button className="join" type="button" onClick={() => disconnect()}>
            Leave
          </button>
        )}
      </nav>
      {current && (
        <nav className="dao-subnav">
          {current.pages.map((page) => (
            <NavLink key={page.path} className={linkClass} to={page.path} end>
              {page.label}
            </NavLink>
          ))}
        </nav>
      )}
      {isConnected && <WalletBar />}
    </>
  );
}
