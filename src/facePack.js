import { PALETTES, SLOTS } from './avatar.js';

function packValue(slot, value) {
  if (value == null || value === false || value === 'none' || value === 'off') {
    return '0x000000';
  }
  if (typeof value === 'string' && value.charAt(0) === '#') {
    return `0x${value.slice(1).toLowerCase()}`;
  }
  if (value === true) return '0xffffff';
  const text = String(value);
  if (slot.kind === 'choice' && slot.options) {
    const index = slot.options.indexOf(text) + 1;
    return `0x${index.toString(16).padStart(6, '0')}`;
  }
  let n = 0;
  for (let i = 0; i < text.length; i += 1) n = (n * 33 + text.charCodeAt(i)) % 0xffffff;
  return `0x${n.toString(16).padStart(6, '0')}`;
}

export function packTraits(traits) {
  const on = SLOTS.map((slot) => {
    const value = traits[slot.id];
    return value != null && value !== false && value !== 'none' && value !== 'off';
  });
  const color = SLOTS.map((slot) => packValue(slot, traits[slot.id]));
  return { on, color };
}

export { PALETTES };
