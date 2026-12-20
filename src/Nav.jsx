import { NavLink, useLocation } from 'react-router-dom';
import { useAccount } from 'wagmi';
import { HEADER_SECTIONS, sectionOf } from './sections.js';
import WalletBar from './WalletBar.jsx';
import ParticleNav from './ParticleNav.jsx';
import ParticleNavGlyphs from './ParticleNavGlyphs.jsx';
import ParticleSubnav from './ParticleSubnav.jsx';
import { useSubnavStyle } from './subnavStyle.js';

// Dev-only comparison: ?logo=glyphs shows the earlier version with font symbols.
const Logo =
  import.meta.env.DEV && new URLSearchParams(window.location.search).get('logo') === 'glyphs'
    ? ParticleNavGlyphs
    : ParticleNav;

// Header logo: the yo-yo, built from pixel particles that morph through the
// keyframes of public/yoyo-logo-white.svg. Dev-only ?logo=shapes shows the
// earlier v3 morphing shapes.
const YOYO = `${import.meta.env.BASE_URL}yoyo-logo-white.svg`;
const HEADER_LOGO =
  import.meta.env.DEV && new URLSearchParams(window.location.search).get('logo') === 'shapes' ? null : YOYO;

function linkClass({ isActive }) {
  return isActive ? 'join is-active' : 'join';
}

export default function Nav() {
  const { pathname } = useLocation();
  const { isConnected } = useAccount();
  const current = sectionOf(pathname);
  const style = useSubnavStyle();
  const showSub = current && current.id !== 'docs';
  const inLogo = style === 'logo';

  return (
    <>
      <Logo
        sections={HEADER_SECTIONS}
        current={current?.id}
        currentPath={pathname}
        nested={style === 'logo'}
        logo={HEADER_LOGO}
      />
      {showSub && style === 'particles' ? (
        <ParticleSubnav pages={current.pages} currentPath={pathname} />
      ) : null}
      {showSub && style !== 'particles' && !inLogo ? (
        <nav className={`dao-subnav subnav-${style}`} aria-label={current.label}>
          {style === 'side' ? <p className="subnav-title">{current.label}</p> : null}
          {current.pages.map((page) => (
            <NavLink key={page.path} className={linkClass} to={page.path} end>
              {page.label}
            </NavLink>
          ))}
        </nav>
      ) : null}
      {isConnected && <WalletBar />}
    </>
  );
}
