import { useLocation } from 'react-router-dom';
import Nav from '../Nav.jsx';
import { pageOf } from '../sections.js';

export default function UnderConstruction() {
  const { pathname } = useLocation();
  const page = pageOf(pathname);

  return (
    <main className="cabinet">
      <Nav />
      {page && <p className="soon">{page.label}</p>}
      <p className="under-construction">This page is under construction</p>
    </main>
  );
}
