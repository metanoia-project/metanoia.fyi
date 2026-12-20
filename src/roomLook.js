// The owner's look for their room: the colours of the clothes on the rail
// and of the yo-yos on the table, from their avatar and what they hold.

import { normalize } from './avatar.js';
import { ownerTraitsNow } from './ownerTraits.js';
import { thingsOf } from './world.js';
import { catalogue } from './WardrobeRail.jsx';
import { yoyosOf } from './YoyoShelf.jsx';

const SLOT_OF = { 'tee-logo': 'logo-tee' };

export function ownerLook(address) {
  const t = normalize(ownerTraitsNow(address) || {});
  const rail = {};
  for (const piece of catalogue(t)) rail[SLOT_OF[piece.id] || piece.id] = piece.color;
  const list = yoyosOf(t, address ? thingsOf(address) : []);
  return { rail, yoyos: list.map((y) => y.color), traits: t, list };
}
