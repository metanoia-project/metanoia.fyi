// A member's avatar traits: what this browser or the demo world knows of
// them (the full set, from the avatar builder), else the colours their FACE
// token carries on chain (only colours: hair style, glasses and the rest are
// not in the token). The room draws the avatar from the token's picture
// itself when there is one (src/roomAvatar.js); these traits colour the
// rail and the yo-yos, and draw the avatar when there is no token.

import { readFaceId, readTokenMeta } from './faceChain.js';
import { getAvatar } from './username.js';
import { inhabitant } from './world.js';

const known = new Map(); // address -> traits from chain
const pending = new Map();

const lc = (a) => String(a || '').toLowerCase();

// What is known right now, without waiting.
export function ownerTraitsNow(address) {
  if (!address) return null;
  return getAvatar(address) || inhabitant(address)?.avatar || known.get(lc(address)) || null;
}

// The traits from the member's FACE token; falls back to ownerTraitsNow.
export function ownerTraits(address) {
  const key = lc(address);
  if (!key) return Promise.resolve(null);
  if (known.has(key)) return Promise.resolve(known.get(key));
  if (!pending.has(key)) {
    pending.set(
      key,
      readFaceId(address)
        .then(async (id) => {
          const meta = id ? await readTokenMeta(id) : null;
          if (meta?.traits) known.set(key, meta.traits);
          return ownerTraitsNow(address);
        })
        .catch(() => ownerTraitsNow(address)),
    );
  }
  return pending.get(key);
}
