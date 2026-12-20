// Albums for the record crate (docs/room-functions.md): search the album
// catalogue through the warehouse, and turn a cover into pixels in the
// room's style. Playing comes later.

function base() {
  return (import.meta.env.VITE_WAREHOUSE_URL || '/warehouse').replace(/\/$/, '');
}

// [{ album, title, by, cover }], at most 12.
export async function searchAlbums(q, signal) {
  const res = await fetch(`${base()}/albums?q=${encodeURIComponent(q)}`, { signal });
  if (!res.ok) throw new Error('Album search failed');
  return (await res.json()).albums || [];
}

// Books from Open Library (open to browsers, no key): [{ work, title, by,
// year, cover }], at most 12. Only books with a cover.
export async function searchBooks(q, signal) {
  const res = await fetch(`https://openlibrary.org/search.json?limit=12&fields=key,title,author_name,first_publish_year,cover_i&q=${encodeURIComponent(q)}`, { signal });
  if (!res.ok) throw new Error('Book search failed');
  const data = await res.json();
  return (data.docs || [])
    .filter((d) => d.cover_i && /^\/works\/OL\d+W$/.test(d.key || ''))
    .map((d) => ({
      work: `ol:${d.key.slice(7)}`,
      title: String(d.title || '').slice(0, 120),
      by: String(d.author_name?.[0] || '').slice(0, 120),
      year: d.first_publish_year || null,
      cover: `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg`,
    }));
}

const covers = new Map(); // `${url}|${n}` -> Promise<{ canvas, data, avg } | null>

// A cover n x n pixels: shrunk in steps (so each pixel is an average of the
// picture under it) and its colours cut to a few levels, like the room.
// h: rows, for a book's taller cover (n columns).
export function pixelCover(url, n = 12, h = n) {
  const key = `${url}|${n}|${h}`;
  if (!covers.has(key))
    covers.set(
      key,
      new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          let src = img;
          let sw = img.width;
          let sh = img.height;
          while (sw / 2 > n && sh / 2 > h) {
            sw = Math.round(sw / 2);
            sh = Math.round(sh / 2);
            const c = document.createElement('canvas');
            c.width = sw;
            c.height = sh;
            const x = c.getContext('2d');
            x.imageSmoothingQuality = 'high';
            x.drawImage(src, 0, 0, sw, sh);
            src = c;
          }
          const c = document.createElement('canvas');
          c.width = n;
          c.height = h;
          const x = c.getContext('2d', { willReadFrequently: true });
          x.imageSmoothingQuality = 'high';
          x.drawImage(src, 0, 0, n, h);
          const d = x.getImageData(0, 0, n, h);
          const sum = [0, 0, 0];
          const STEP = 255 / 5;
          for (let i = 0; i < d.data.length; i += 4) {
            for (let k = 0; k < 3; k += 1) {
              sum[k] += d.data[i + k];
              d.data[i + k] = Math.round(Math.round(d.data[i + k] / STEP) * STEP);
            }
            d.data[i + 3] = 255;
          }
          x.putImageData(d, 0, 0);
          const hex = (v) => Math.round(v / (n * h)).toString(16).padStart(2, '0');
          resolve({ canvas: c, data: d.data, avg: `#${sum.map(hex).join('')}`.toUpperCase() });
        };
        img.onerror = () => resolve(null);
        img.src = url;
      }),
    );
  return covers.get(key);
}
