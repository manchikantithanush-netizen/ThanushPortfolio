import { createContext, useCallback, useContext, useEffect, useRef } from 'react';
import Lenis from 'lenis';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { useTier } from '../device';

const SmoothScrollContext = createContext({ scrollTo: () => {}, lock: () => {} });

/**
 * Live scroll numbers for effects that run their own animation loop
 * (ambient glyphs, the ticker). Read it inside requestAnimationFrame.
 * velocity is in px per frame, smoothed.
 */
export const scrollState = { y: 0, velocity: 0 };

// Height of the fixed nav, so anchored sections don't hide underneath it.
const NAV_OFFSET = -72;

export function SmoothScrollProvider({ children }) {
  const lenisRef = useRef(null);
  const prefersReduced = usePrefersReducedMotion();
  const lite = useTier() === 'lite';
  const reduced = prefersReduced || lite;

  // Track scroll velocity for both Lenis and native scrolling.
  useEffect(() => {
    let lastY = window.scrollY;
    let raf;
    const loop = () => {
      const y = window.scrollY;
      const v = y - lastY;
      lastY = y;
      scrollState.y = y;
      scrollState.velocity += (v - scrollState.velocity) * 0.25;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    // Respect reduced-motion: fall back to the browser's native scrolling.
    if (reduced) return undefined;

    const lenis = new Lenis({
      lerp: 0.09,
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.6,
    });
    lenisRef.current = lenis;

    let rafId;
    const raf = (time) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reduced]);

  const scrollTo = useCallback(
    (target, options = {}) => {
      const lenis = lenisRef.current;
      if (lenis) {
        lenis.scrollTo(target, { offset: NAV_OFFSET, duration: 1.2, ...options });
        return;
      }
      // Reduced-motion / fallback path.
      if (target === 0 || target === 'top') {
        window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
        return;
      }
      const el = typeof target === 'string' ? document.querySelector(target) : target;
      if (el && el.scrollIntoView) {
        el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      }
    },
    [reduced]
  );

  // Freeze page scrolling (e.g. while a modal is open).
  const lock = useCallback((on) => {
    const lenis = lenisRef.current;
    document.documentElement.style.overflow = on ? 'hidden' : '';
    if (lenis) {
      if (on) lenis.stop();
      else lenis.start();
    }
  }, []);

  return (
    <SmoothScrollContext.Provider value={{ scrollTo, lock }}>
      {children}
    </SmoothScrollContext.Provider>
  );
}

export const useSmoothScroll = () => useContext(SmoothScrollContext);
