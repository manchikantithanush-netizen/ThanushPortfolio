import { useEffect, useRef, useState } from 'react';

const CHAPTERS = ['#work', '#about', '#contact'];

/**
 * Replaces the scrollbar: a hairline across the top of the screen that
 * fills as you scroll, with notches where each section starts and a
 * glyph head carrying the percentage (shown while scrolling).
 */
export default function ScrollProgress() {
  const fillRef = useRef(null);
  const headRef = useRef(null);
  const pctRef = useRef(null);
  const [marks, setMarks] = useState([]);
  const [active, setActive] = useState(false);

  useEffect(() => {
    let raf = 0;
    let idle = 0;
    let max = 1;

    const measure = () => {
      const doc = document.documentElement;
      max = Math.max(1, doc.scrollHeight - window.innerHeight);
      setMarks(
        CHAPTERS.map((sel) => {
          const el = document.querySelector(sel);
          if (!el) return null;
          const y = el.getBoundingClientRect().top + window.scrollY;
          return Math.min(1, Math.max(0, y / max));
        }).filter((m) => m !== null)
      );
    };

    const draw = () => {
      raf = 0;
      const p = Math.min(1, Math.max(0, window.scrollY / max));
      if (fillRef.current) fillRef.current.style.transform = `scaleX(${p})`;
      if (headRef.current) {
        headRef.current.style.left = `${p * 100}%`;
        headRef.current.style.setProperty('--p', p.toFixed(3));
      }
      if (pctRef.current) pctRef.current.textContent = `${String(Math.round(p * 100)).padStart(3, '0')}%`;
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(draw);
      setActive(true);
      clearTimeout(idle);
      idle = setTimeout(() => setActive(false), 900);
    };

    const onResize = () => {
      measure();
      draw();
    };

    measure();
    draw();
    // images/fonts can change the page height after load
    const ro = new ResizeObserver(onResize);
    ro.observe(document.body);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(idle);
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <div className={`progress ${active ? 'is-active' : ''}`} aria-hidden="true">
      <div className="progress__track" />
      <div className="progress__fill" ref={fillRef} />
      {marks.map((m, i) => (
        <span key={i} className="progress__mark" style={{ left: `${m * 100}%` }} />
      ))}
      <div className="progress__head" ref={headRef}>
        <span className="progress__glyph">▸</span>
        <span className="progress__pct mono" ref={pctRef}>000%</span>
      </div>
    </div>
  );
}
