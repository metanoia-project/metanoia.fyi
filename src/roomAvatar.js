// The member's avatar in their room: the official avatar itself, the same
// picture as on the profile (src/avatar.js), at one screen pixel for each
// of its art pixels as 2 x 2 room pixels (the art is drawn in 4 x 4 blocks
// at 256 px), so it stands in the room one to one, at the room's scale.

import { avatarFrames, normalize } from './avatar.js';
import { ownerTraits } from './ownerTraits.js';
import { localTokenPng, readFaceId, readTokenImage } from './faceChain.js';
import { DEMO } from './demo.js';
import { putSprite, sprite } from './roomArt.js';
import { setAvatarSprite } from './roomItems.js';
import { poseSet, posable, sitFrame, SIT_ANCHOR } from './avatarPoses.js';

const BLOCK = 4;
// Room pixels for each art pixel: 2 keeps him in proportion with the
// furniture and walls.
const SCALE = 2;
const made = new Map(); // traits key -> sprite name

function shrink(img) {
  const big = document.createElement('canvas');
  big.width = img.width;
  big.height = img.height;
  big.getContext('2d').drawImage(img, 0, 0);
  const from = big.getContext('2d').getImageData(0, 0, big.width, big.height).data;
  const c = document.createElement('canvas');
  const n = Math.floor(img.width / BLOCK);
  const m = Math.floor(img.height / BLOCK);
  c.width = n * SCALE;
  c.height = m * SCALE;
  const ctx = c.getContext('2d');
  const out = ctx.createImageData(c.width, c.height);
  // One pixel for each block: the block's middle.
  for (let y = 0; y < c.height; y += 1) {
    for (let x = 0; x < c.width; x += 1) {
      const bx = Math.floor(x / SCALE);
      const by = Math.floor(y / SCALE);
      const k = ((by * BLOCK + BLOCK / 2) * big.width + bx * BLOCK + BLOCK / 2) * 4;
      out.data.set(from.subarray(k, k + 4), (y * c.width + x) * 4);
    }
  }
  ctx.putImageData(out, 0, 0);
  return c;
}

const loadImg = (url) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });

// Make the owner's avatar sprite and point the room's avatar piece at it.
// The picture in the member's FACE token is the official avatar: 64 x 64,
// one pixel for each art pixel, on its background colour. Take it as it is,
// the background cut away from the edges in, each pixel as SCALE x SCALE.
const tokens = new Map(); // address -> sprite name, or null
const smalls = new Map(); // address -> the token picture as it is, background cut away
async function tokenAvatar(address) {
  const key = String(address || '').toLowerCase();
  if (!key) return null;
  if (tokens.has(key)) return tokens.get(key);
  let name = null;
  try {
    // Demo member (npm run dev:demo): wears FACE #2 from public/nft, no chain read.
    const id = DEMO ? 2 : await readFaceId(address);
    const url = DEMO ? localTokenPng(id) : id ? await readTokenImage(id) : null;
    if (url) {
      const img = await loadImg(url);
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height);
      const W = c.width;
      const H = c.height;
      const same = (k, r, g, b) => Math.abs(d.data[k] - r) + Math.abs(d.data[k + 1] - g) + Math.abs(d.data[k + 2] - b) < 12;
      const [r, g, b] = d.data;
      const seen = new Uint8Array(W * H);
      const stack = [];
      for (let i = 0; i < W; i += 1) stack.push(i, (H - 1) * W + i);
      for (let j = 0; j < H; j += 1) stack.push(j * W, j * W + W - 1);
      while (stack.length) {
        const p = stack.pop();
        if (seen[p] || !same(p * 4, r, g, b)) continue;
        seen[p] = 1;
        d.data[p * 4 + 3] = 0;
        const px = p % W;
        if (px > 0) stack.push(p - 1);
        if (px < W - 1) stack.push(p + 1);
        if (p >= W) stack.push(p - W);
        if (p < W * (H - 1)) stack.push(p + W);
      }
      const out = document.createElement('canvas');
      out.width = W * SCALE;
      out.height = H * SCALE;
      const o = out.getContext('2d');
      const tmp = document.createElement('canvas');
      tmp.width = W;
      tmp.height = H;
      tmp.getContext('2d').putImageData(d, 0, 0);
      smalls.set(key, tmp);
      o.imageSmoothingEnabled = false;
      o.drawImage(tmp, 0, 0, W * SCALE, H * SCALE);
      name = `avatar:token:${key}`;
      putSprite(name, out);
    }
  } catch {
    name = null;
  }
  tokens.set(key, name);
  return name;
}

export async function makeOwnerAvatar(address) {
  const token = await tokenAvatar(address);
  if (token) {
    setAvatarSprite(token);
    return token;
  }
  const traits = normalize((await ownerTraits(address)) || {});
  const key = JSON.stringify(traits);
  let name = made.get(key);
  if (!name || !sprite(name)) {
    const { open } = await avatarFrames(traits);
    const img = await loadImg(open);
    name = `avatar:${made.size + 1}`;
    putSprite(name, shrink(img));
    made.set(key, name);
  }
  setAvatarSprite(name);
  return name;
}

// The same picture, a pixel at a time, for each art pixel SCALE x SCALE.
function enlarge(c) {
  const out = document.createElement('canvas');
  out.width = c.width * SCALE;
  out.height = c.height * SCALE;
  const o = out.getContext('2d');
  o.imageSmoothingEnabled = false;
  o.drawImage(c, 0, 0, out.width, out.height);
  return out;
}

// The poses of the member's avatar (walking, sitting, throwing the yo-yo),
// made from the picture in the FACE token as sprites the room can draw:
// { stand: name, walk: [names], sit: (long, shin) => name, throw: [names] }; null when there is no such
// picture (an avatar drawn from its traits has no poses yet).
const posed = new Map();
export async function avatarPoses(address) {
  const key = String(address || '').toLowerCase();
  if (posed.has(key)) return posed.get(key);
  await tokenAvatar(address);
  const small = smalls.get(key);
  let names = null;
  if (small && posable(small)) {
    const set = poseSet(small);
    const put = (c, n, anchor) => {
      putSprite(n, enlarge(c), anchor);
      return n;
    };
    names = {
      stand: tokens.get(key),
      walk: set.walk.map((c, i) => put(c, `avatar:${key}:walk:${i}`)),
      // Seated on a given seat: thighs `long` columns, shins `shin` rows.
      sit: (long, shin) => {
        const n = `avatar:${key}:sit:${long}:${shin}`;
        return sprite(n) ? n : put(sitFrame(small, long, shin), n, [SIT_ANCHOR.x * SCALE, SIT_ANCHOR.y * SCALE]);
      },
      throw: set.throw.map((c, i) => put(c, `avatar:${key}:throw:${i}`)),
    };
  }
  posed.set(key, names);
  return names;
}
