import { useSyncExternalStore } from 'react';

/*
 * Light / dark theme. The choice is saved; with no saved choice the site
 * starts dark (its original look). index.html applies the saved theme
 * before the page paints, so there's no flash of the wrong colours.
 * The start screen and intro always stay dark (they set
 * data-theme="dark" on themselves).
 */
const KEY = 'theme';
const META = { dark: '#05050b', light: '#f1ece1' };

let theme =
  typeof document !== 'undefined' && document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
const listeners = new Set();

function apply() {
  const html = document.documentElement;
  html.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', META[theme]);
}

export const getTheme = () => theme;

export function setTheme(next) {
  theme = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    /* private mode: just don't remember */
  }
  // a brief cross-fade instead of an instant flip
  const html = document.documentElement;
  html.classList.add('theme-fading');
  apply();
  setTimeout(() => html.classList.remove('theme-fading'), 450);
  listeners.forEach((l) => l());
}

export function useTheme() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => theme,
    () => 'dark'
  );
}
