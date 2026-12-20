import { useEffect, useRef, useState } from 'react';
import Nav from '../Nav.jsx';

// A page of the old static site (public/v3) inside the new site: our header
// on top, the v3 page below it. See public/v3/README.md.
export default function Legacy({ file, title }) {
  const frameRef = useRef(null);
  const [height, setHeight] = useState(600);

  useEffect(() => {
    function fit() {
      const top = frameRef.current ? frameRef.current.getBoundingClientRect().top + window.scrollY : 0;
      setHeight(Math.max(400, window.innerHeight - top));
    }
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  return (
    <main className="legacy">
      <Nav />
      <iframe
        ref={frameRef}
        className="legacy-frame"
        src={`${import.meta.env.BASE_URL}v3/${file}`}
        title={title}
        style={{ height }}
      />
    </main>
  );
}
