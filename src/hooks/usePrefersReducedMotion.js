import { useEffect, useState } from 'react';

/**
 * Tracks the user's `prefers-reduced-motion` setting so we can switch off
 * smooth scrolling, canvas effects, and large transitions for people who
 * ask their OS for less motion.
 */
export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(mq.matches);
    update();
    // Safari before 14 only has the older addListener API.
    if (mq.addEventListener) {
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }
    mq.addListener(update);
    return () => mq.removeListener(update);
  }, []);

  return reduced;
}
