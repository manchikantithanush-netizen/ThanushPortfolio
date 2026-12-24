import { useSyncExternalStore } from 'react';

/*
 * Picks how much of the site to run:
 *   full  - desktops and laptops with a mouse
 *   touch - phones and tablets: same experience, tuned for touch
 *   lite  - the simple version: static, no canvases, no intro
 *
 * lite is chosen for anything unusual or weak (TVs, consoles, e-readers,
 * car browsers, Opera Mini, KaiOS), low-power hardware, data saver,
 * reduced motion, or a browser missing what the effects need. It is also
 * switched on at runtime if the device turns out to be too slow.
 *
 * Testing overrides: ?lite, ?touch or ?full in the URL.
 */

const UNUSUAL_UA =
  /SmartTV|SMART-TV|Tizen|Web0S|WebOS|HbbTV|NetCast|BRAVIA|Roku|CrKey|GoogleTV|Android ?TV|AFT[A-Z]|Viera|Aquos|PlayStation|Xbox|Nintendo|Kindle\/|QtCarBrowser|Tesla|Opera Mini|OPiOS|KaiOS|Watch/i;

function supportsEffects() {
  try {
    const c = document.createElement('canvas');
    if (!c.getContext || !c.getContext('2d')) return false;
  } catch {
    return false;
  }
  return (
    'IntersectionObserver' in window &&
    'requestAnimationFrame' in window &&
    typeof CSS !== 'undefined' &&
    CSS.supports('clip-path', 'inset(0)') &&
    CSS.supports('font-stretch', '125%')
  );
}

export function detectTier() {
  if (typeof window === 'undefined') return 'lite';
  const q = new URLSearchParams(window.location.search);
  if (q.has('lite')) return 'lite';
  if (q.has('full')) return 'full';
  if (q.has('touch')) return 'touch';

  const nav = window.navigator;
  const mq = (s) => window.matchMedia(s).matches;
  const ua = nav.userAgent || '';

  if (UNUSUAL_UA.test(ua) && !/Android.*Mobile|iPhone|iPad/.test(ua)) return 'lite';
  if (!supportsEffects()) return 'lite';
  if (mq('(prefers-reduced-motion: reduce)')) return 'lite';
  if (mq('(prefers-reduced-data: reduce)') || nav.connection?.saveData) return 'lite';
  if (nav.hardwareConcurrency && nav.hardwareConcurrency <= 2) return 'lite';
  if (nav.deviceMemory && nav.deviceMemory <= 2) return 'lite';
  if (mq('(pointer: none)') && !mq('(any-pointer: fine)')) return 'lite'; // remote-controlled screens
  if (Math.min(window.screen.width, window.screen.height) < 300) return 'lite'; // watches, tiny screens

  const touch = mq('(pointer: coarse)') || (nav.maxTouchPoints > 0 && !mq('(any-pointer: fine)'));
  return touch ? 'touch' : 'full';
}

/**
 * Phones (not tablets): a touch screen whose short side is under 600px.
 * They keep the touch experience but with toned-down motion and no
 * scroll arrow. ?phone forces it for testing on a computer.
 */
export const IS_PHONE =
  typeof window !== 'undefined' &&
  (new URLSearchParams(window.location.search).has('phone') ||
    (window.matchMedia('(pointer: coarse)').matches &&
      Math.min(window.screen.width, window.screen.height) < 600));

// ---------- a tiny store so components re-render on a runtime downgrade ----------
let tier = typeof window === 'undefined' ? 'lite' : detectTier();
const listeners = new Set();

const applyClass = () => {
  if (typeof document === 'undefined') return;
  const el = document.documentElement;
  el.classList.remove('tier-full', 'tier-touch', 'tier-lite');
  el.classList.add(`tier-${tier}`);
  el.classList.toggle('is-phone', IS_PHONE);
};
applyClass();

export function getTier() {
  return tier;
}

export function downgradeToLite(reason) {
  if (tier === 'lite') return;
  // eslint-disable-next-line no-console
  console.info(`Switching to the simple version: ${reason}`);
  tier = 'lite';
  applyClass();
  listeners.forEach((l) => l());
}

export function useTier() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => tier,
    () => 'lite'
  );
}

/**
 * Typical frame rate from a list of frame times (ms). Uses the median, so a
 * few one-off hitches (audio starting, a video decoding, fonts arriving)
 * don't count against a device that is otherwise smooth.
 */
export function typicalFps(frameTimes) {
  if (!frameTimes.length) return 60;
  const sorted = [...frameTimes].sort((a, b) => a - b);
  return 1000 / sorted[Math.floor(sorted.length / 2)];
}

/**
 * Watches the frame rate for a few seconds and calls downgradeToLite if it
 * stays low. Waits for the page to settle first, and ignores time spent in
 * a background tab.
 */
export function watchFrameRate({ settle = 1.5, seconds = 4, minFps = 24 } = {}) {
  if (tier === 'lite' || new URLSearchParams(window.location.search).has('full')) return () => {};
  const times = [];
  let elapsed = 0;
  let last = performance.now();
  const begin = last + settle * 1000;
  let raf;
  const loop = (now) => {
    const dt = now - last;
    last = now;
    if (now >= begin && document.visibilityState === 'visible' && dt < 1000) {
      times.push(dt);
      elapsed += dt;
    }
    if (elapsed >= seconds * 1000) {
      const fps = typicalFps(times);
      if (fps < minFps) downgradeToLite(`low frame rate (${fps.toFixed(0)} fps)`);
      return;
    }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(raf);
}
