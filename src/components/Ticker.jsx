import { useEffect, useRef } from 'react';
import { scrollState } from '../context/SmoothScroll';
import { useTier, IS_PHONE } from '../device';

const ITEMS = ['Flutter', 'Swift', 'Unity', 'C#', 'ESP32', 'Arduino', 'React', 'TypeScript', 'Firebase', 'Cybersecurity'];

/**
 * A tilted strip of tools. It drifts on its own, runs faster and skews in
 * the direction you scroll, then eases back.
 */
export default function Ticker() {
  const trackRef = useRef(null);
  const lite = useTier() === 'lite';

  useEffect(() => {
    const track = trackRef.current;
    if (!track || lite) return undefined;
    let x = 0;
    let skew = 0;
    let raf;
    let last = performance.now();
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const v = IS_PHONE ? 0 : scrollState.velocity;
      const half = track.scrollWidth / 2;
      x -= (60 + Math.abs(v) * 40) * dt * (v < -0.5 ? -1 : 1);
      if (x <= -half) x += half;
      if (x > 0) x -= half;
      skew += (Math.max(-12, Math.min(12, -v * 0.6)) - skew) * 0.12;
      track.style.transform = `translate3d(${x}px,0,0) skewX(${skew}deg)`;
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      track.style.transform = '';
    };
  }, [lite]);

  const run = (
    <span className="ticker__run">
      {ITEMS.map((t) => (
        <span key={t}>
          {t}
          <i aria-hidden="true">✱</i>
        </span>
      ))}
    </span>
  );

  return (
    <div className="ticker" aria-label={`Tools: ${ITEMS.join(', ')}`}>
      <div className="ticker__track" ref={trackRef} aria-hidden="true">
        {run}
        {run}
      </div>
    </div>
  );
}
