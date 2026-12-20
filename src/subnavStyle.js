import { useEffect, useState } from 'react';

// Look of the sub-page menu under the logo. While we compare variants it is
// a UI setting in the three-dots menu (local only).
export const SUBNAV_STYLES = [
  { id: 'line', label: 'Line' },
  { id: 'side', label: 'Side' },
  { id: 'particles', label: 'Particles' },
  { id: 'logo', label: 'In logo' },
];

const KEY = 'metanoia-subnav';
const EVENT = 'metanoia:subnav';

export function readSubnavStyle() {
  try {
    const v = localStorage.getItem(KEY);
    return SUBNAV_STYLES.some((s) => s.id === v) ? v : 'logo';
  } catch {
    return 'logo';
  }
}

export function setSubnavStyle(id) {
  try {
    localStorage.setItem(KEY, id);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useSubnavStyle() {
  const [style, setStyle] = useState(readSubnavStyle);
  useEffect(() => {
    const sync = () => setStyle(readSubnavStyle());
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);
  return style;
}
