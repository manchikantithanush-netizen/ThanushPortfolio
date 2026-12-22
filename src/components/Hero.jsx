import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import DotField from './reactbits/DotField';
import InViewGate from './InViewGate';
import ErrorBoundary from './ErrorBoundary';
import Scramble from './Scramble';
import { useSmoothScroll } from '../context/SmoothScroll';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { useTier, IS_PHONE } from '../device';
import { useTheme } from '../theme';

/**
 * The fracture the intro's arrow left behind, recomputed with the same
 * geometry so it lines up with where the screen split.
 */
function useScarLine() {
  const [line, setLine] = useState(null);
  useEffect(() => {
    const calc = () => {
      const W = window.innerWidth;
      const H = window.innerHeight;
      const u = Math.min(H * 0.74, W * 1.15);
      const F = { x: W * (W < 700 ? 0.38 : 0.27), y: H * 0.97 };
      const S = { x: F.x + 0.03 * u, y: F.y - 0.7 * u };
      const T = { x: W * 1.05, y: -H * 0.05 };
      const len = Math.hypot(T.x - S.x, T.y - S.y);
      const a = { x: (T.x - S.x) / len, y: (T.y - S.y) / len };
      const far = Math.hypot(W, H) * 2;
      setLine({ W, H, x1: S.x - a.x * far, y1: S.y - a.y * far, x2: S.x + a.x * far, y2: S.y + a.y * far });
    };
    calc();
    window.addEventListener('resize', calc);
    return () => window.removeEventListener('resize', calc);
  }, []);
  return line;
}

export default function Hero({ ready = true }) {
  const { scrollTo } = useSmoothScroll();
  const tier = useTier();
  const theme = useTheme();
  const light = theme === 'light';
  const reduced = usePrefersReducedMotion() || tier === 'lite';
  const ref = useRef(null);
  const scar = useScarLine();

  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const x1 = useTransform(scrollYProgress, [0, 1], ['0vw', '-22vw']);
  const x2 = useTransform(scrollYProgress, [0, 1], ['0vw', '22vw']);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const sink = useTransform(scrollYProgress, [0, 1], ['0px', '120px']);

  return (
    <section id="top" className={`hero ${ready ? 'is-ready' : ''}`} ref={ref}>
      <div className="hero__bg" aria-hidden="true">
        <div className="rays" />
        {!reduced && (
          <ErrorBoundary>
            <InViewGate className="hero__field" margin="200px">
              <DotField
                dotRadius={1.5}
                dotSpacing={IS_PHONE ? 30 : 22}
                bulgeStrength={80}
                glowRadius={260}
                cursorRadius={480}
                key={theme}
                gradientFrom={light ? 'rgba(138, 89, 12, 0.6)' : 'rgba(233, 201, 143, 0.55)'}
                gradientTo={light ? 'rgba(47, 47, 212, 0.4)' : 'rgba(108, 108, 255, 0.35)'}
                glowColor={light ? 'rgba(138, 89, 12, 0.12)' : 'rgba(233, 201, 143, 0.16)'}
                autoWander={tier === 'touch'}
              />
            </InViewGate>
          </ErrorBoundary>
        )}
        {scar && (
          <svg className="scar" viewBox={`0 0 ${scar.W} ${scar.H}`} preserveAspectRatio="none">
            <line x1={scar.x1} y1={scar.y1} x2={scar.x2} y2={scar.y2} className="scar__glow" pathLength="1" />
            <line x1={scar.x1} y1={scar.y1} x2={scar.x2} y2={scar.y2} className="scar__line" pathLength="1" />
          </svg>
        )}
      </div>

      <div className="hero__inner wrap">
        <motion.div className="hero__top" style={{ opacity: fade }}>
          <span className="tag">Developer / Dubai</span>
          <span className="tag tag--ghost">Apps · Games · Web · Hardware</span>
        </motion.div>

        <h1 className="hero__name" aria-label="Thanush Manchikanti">
          <motion.span className="hero__line" style={IS_PHONE ? undefined : { x: x1 }}>
            <Scramble text="Thanush" play={ready} duration={900} />
          </motion.span>
          <motion.span className="hero__line hero__line--shift" style={IS_PHONE ? undefined : { x: x2 }}>
            <Scramble text="Manchikanti" play={ready} duration={1200} />
          </motion.span>
        </h1>

        <motion.div className="hero__bottom" style={{ opacity: fade, y: sink }}>
          <button className="tag tag--btn" onClick={() => scrollTo('#work')}>
            scroll ↓
          </button>

          <p className="hero__lead">
            I'm 16 and I make apps, games, websites and things with Arduino and ESP32. In
            Grade 11, based in Dubai.
          </p>

          <button className="hero__now tag tag--btn" onClick={() => scrollTo('#work')}>
            Featured: <strong>Synthese</strong> <span className="tag__chip">▸</span>
          </button>
        </motion.div>
      </div>
    </section>
  );
}
