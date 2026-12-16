'use client';

import { useSyncExternalStore } from 'react';

// Only the theme name is kept in localStorage (never a token).
function subscribe(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  return () => obs.disconnect();
}
const getSnapshot = () => document.documentElement.classList.contains('dark');

export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, getSnapshot, () => false);
  function toggle() {
    const next = !dark;
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('df-theme', next ? 'dark' : 'light');
    } catch {
      /* private mode: ignore */
    }
  }
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={dark}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted-bg"
    >
      <span aria-hidden="true">{dark ? '☀' : '☾'}</span>
      <span className="hidden sm:inline"> {dark ? 'Light' : 'Dark'}</span>
    </button>
  );
}
