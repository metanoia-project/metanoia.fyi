// A small pixel painter for Metanoia's own room pieces, drawn to match the
// look of the TINY-HOUSE! pack without using any of its pixels. The rules it
// follows are in docs/art-style.md.
//
// Coordinates: u and v are floor units of 1/8 of a room tile (a room tile
// is 50 cm, so a unit is 6.25 cm). One unit along u moves 2 px right and
// 1 px down, along v 2 px left and 1 px down: an exact 2:1 isometry, the
// pack's (its 64 px floor tile is 2 x 2 of our tiles). z is height in
// pixels, 0.4 px a centimetre, as in the pack.
//
// A piece is drawn as parts, back to front. Each part is a set of flat
// faces filled with one tone of its material ramp. After painting, every
// part gets a 1 px outline in its darkest tone where it meets empty space
// or a part drawn in front of it, and its top gets a light edge where it
// meets its own sides.

import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

// Tone order in a ramp: highlight, top, lit side, shaded side, outline.
export const HI = 0;
export const TOP = 1;
export const LIT = 2;
export const SHADE = 3;
export const LINE = 4;

export const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

export function canvas(w, h, ox, oy) {
  const n = w * h;
  const c = {
    w,
    h,
    ox,
    oy,
    rgb: new Uint8Array(n * 3),
    alpha: new Uint8Array(n),
    part: new Int32Array(n).fill(-1), // part id, -1 empty
    face: new Int8Array(n).fill(-1), // tone used
    parts: [], // id -> ramp
  };
  return c;
}

// Floor point to screen.
export const project = (c, u, v, z = 0) => [c.ox + (u - v) * 2, c.oy + (u + v) - z];

export function inside(poly, x, y) {
  let r = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) r = !r;
  }
  return r;
}

// Fill a screen polygon with a tone of the current part.
export function fill(c, id, poly, tone) {
  const xs = poly.map((p) => p[0]);
  const ys = poly.map((p) => p[1]);
  const x0 = Math.max(0, Math.floor(Math.min(...xs)));
  const x1 = Math.min(c.w - 1, Math.ceil(Math.max(...xs)));
  const y0 = Math.max(0, Math.floor(Math.min(...ys)));
  const y1 = Math.min(c.h - 1, Math.ceil(Math.max(...ys)));
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      if (inside(poly, x + 0.5, y + 0.5)) set(c, id, x, y, tone);
    }
  }
}

export function set(c, id, x, y, tone) {
  if (x < 0 || y < 0 || x >= c.w || y >= c.h) return;
  const k = y * c.w + x;
  const col = hex(c.parts[id][tone]);
  c.rgb.set(col, k * 3);
  c.alpha[k] = 255;
  c.part[k] = id;
  c.face[k] = tone;
}

export function part(c, ramp, opts = {}) {
  c.parts.push(ramp);
  const id = c.parts.length - 1;
  c.meta = c.meta || [];
  c.meta[id] = opts;
  return id;
}

// A box from (u0, v0, z0) to (u1, v1, z1): its top, its +v side (facing
// down-left) and its +u side (facing down-right). The pack lights the face
// a piece is seen from (its front) and shades the other; it draws one view
// and mirrors it, so the light is not tied to a side of the room. By default
// the +v side is the lit front; opts.front = 'u' lights the +u side instead.
export function box(c, ramp, u0, u1, v0, v1, z0, z1, opts = {}) {
  const id = part(c, ramp, opts);
  const P = (u, v, z) => project(c, u, v, z);
  const [fv, fu] = opts.front === 'u' ? [SHADE, LIT] : [LIT, SHADE];
  fill(c, id, [P(u0, v1, z0), P(u1, v1, z0), P(u1, v1, z1), P(u0, v1, z1)], fv);
  fill(c, id, [P(u1, v0, z0), P(u1, v1, z0), P(u1, v1, z1), P(u1, v0, z1)], fu);
  fill(c, id, [P(u0, v0, z1), P(u1, v0, z1), P(u1, v1, z1), P(u0, v1, z1)], TOP);
  return id;
}

// A flat shape standing upright across u at depth v, with thickness t
// along v: outline given as [u, z] points. Its face looks down-left.
export function slab(c, ramp, v, t, shape, opts) {
  const id = part(c, ramp, opts);
  const back = shape.map(([u, z]) => project(c, u, v, z));
  const front = shape.map(([u, z]) => project(c, u, v + t, z));
  // The thickness shows on the right edge and the top: draw the back copy
  // in the shaded tone, then the front face over it.
  fill(c, id, back, SHADE);
  fill(c, id, front, LIT);
  return id;
}

// A flat disc lying at height z, centred on (cu, cv), radius r units.
export function disc(c, id, cu, cv, r, z, tone, n = 48) {
  const pts = [];
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2;
    pts.push(project(c, cu + r * Math.cos(a), cv + r * Math.sin(a), z));
  }
  fill(c, id, pts, tone);
}

// The same, standing across v at depth u: outline given as [v, z] points,
// thickness t along u. Its face looks down-right.
export function slabU(c, ramp, u, t, shape, opts) {
  const id = part(c, ramp, opts);
  fill(c, id, shape.map(([v, z]) => project(c, u, v, z)), SHADE);
  fill(c, id, shape.map(([v, z]) => project(c, u + t, v, z)), LIT);
  return id;
}

// A line in a part's face, in floor coordinates.
export function line(c, id, a, b, tone) {
  let [x0, y0] = a.map(Math.round);
  const [x1, y1] = b.map(Math.round);
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    set(c, id, x0, y0, tone);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x0 += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y0 += sy;
    }
  }
}

// A soft floor shadow, as in the pack: near-black at half opacity, under
// everything else.
export function shadow(c, poly, color = '#18191b', a = 128) {
  const col = hex(color);
  const xs = poly.map((p) => p[0]);
  const ys = poly.map((p) => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y += 1) {
    for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x += 1) {
      if (x < 0 || y < 0 || x >= c.w || y >= c.h) continue;
      const k = y * c.w + x;
      if (c.alpha[k] || !inside(poly, x + 0.5, y + 0.5)) continue;
      c.rgb.set(col, k * 3);
      c.alpha[k] = a;
    }
  }
}

// Outlines and top edges.
export function finish(c) {
  const { w, h } = c;
  const out = [];
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : c.part[y * w + x]);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const id = at(x, y);
      if (id < 0) continue;
      const k = y * w + x;
      const meta = c.meta[id] || {};
      let edge = false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = at(x + dx, y + dy);
        if (n === -1) edge = true;
        // A part in front draws its outline over the one behind; parts that
        // belong together (meta.group) do not outline each other.
        else if (n > id && !(meta.group && c.meta[n]?.group === meta.group)) edge = true;
      }
      if (edge && !meta.noOutline) out.push([k, id, LINE]);
      else if (c.face[k] === TOP && at(x, y + 1) === id && c.face[k + w] !== TOP && !meta.noHi) out.push([k, id, HI]);
    }
  }
  for (const [k, id, tone] of out) {
    c.rgb.set(hex(c.parts[id][tone]), k * 3);
    c.face[k] = tone;
  }
}

// Write an RGBA PNG.
export function save(c, file) {
  const { w, h } = c;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y += 1) {
    raw[y * (w * 4 + 1)] = 0;
    for (let x = 0; x < w; x += 1) {
      const k = y * w + x;
      const o = y * (w * 4 + 1) + 1 + x * 4;
      raw[o] = c.rgb[k * 3];
      raw[o + 1] = c.rgb[k * 3 + 1];
      raw[o + 2] = c.rgb[k * 3 + 2];
      raw[o + 3] = c.alpha[k];
    }
  }
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let r = n;
    for (let i = 0; i < 8; i += 1) r = r & 1 ? 0xedb88320 ^ (r >>> 1) : r >>> 1;
    return r >>> 0;
  });
  const crc = (buf) => {
    let r = 0xffffffff;
    for (const b of buf) r = crcTable[(r ^ b) & 0xff] ^ (r >>> 8);
    return (r ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const cr = Buffer.alloc(4);
    cr.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, cr]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  writeFileSync(
    file,
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk('IHDR', ihdr),
      chunk('IDAT', deflateSync(raw, { level: 9 })),
      chunk('IEND', Buffer.alloc(0)),
    ]),
  );
}

// Frames side by side in one sheet, as the pack keeps its animations.
export function saveSheet(frames, file) {
  const { w, h } = frames[0];
  const out = canvas(w * frames.length, h, 0, 0);
  frames.forEach((f, i) => {
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const k = y * w + x;
        const o = y * out.w + i * w + x;
        out.rgb.set(f.rgb.subarray(k * 3, k * 3 + 3), o * 3);
        out.alpha[o] = f.alpha[k];
      }
    }
  });
  save(out, file);
}

// Keep only the pixels for which keep(x, y) is true: a piece seen through
// an opening of another.
export function clip(c, keep) {
  for (let y = 0; y < c.h; y += 1) {
    for (let x = 0; x < c.w; x += 1) {
      const k = y * c.w + x;
      if (c.alpha[k] && !keep(x + 0.5, y + 0.5)) {
        c.alpha[k] = 0;
        c.part[k] = -1;
      }
    }
  }
}
