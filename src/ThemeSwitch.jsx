import { useEffect, useState } from 'react';

const KEY = 'metanoia-theme';

export function readTheme() {
  try {
    return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function applyTheme(theme) {
  document.documentElement.classList.toggle('theme-light', theme === 'light');
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* ignore */
  }
}

export default function ThemeSwitch() {
  const [theme, setTheme] = useState(readTheme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  return (
    <div className="theme-switch" role="group" aria-label="backdrop">
      <button
        type="button"
        className={theme === 'light' ? 'is-on' : ''}
        aria-pressed={theme === 'light'}
        onClick={() => setTheme('light')}
      >
        light
      </button>
      <button
        type="button"
        className={theme === 'dark' ? 'is-on' : ''}
        aria-pressed={theme === 'dark'}
        onClick={() => setTheme('dark')}
      >
        dark
      </button>
    </div>
  );
}
