import { useLayoutEffect, useRef } from 'react';
import { useInView } from 'framer-motion';
import { useTier } from '../device';
import { sfx } from '../sound';

const GLYPHS = '<>/\\{}[]=+*#01$&?!;:ABCDEFXZ';
const rand = () => GLYPHS[(Math.random() * GLYPHS.length) | 0];
const noise = (text) => text.replace(/\S/g, rand);

/**
 * Text that starts as glyph noise and decodes left to right.
 * Plays when scrolled into view, or when `play` turns true (if given).
 * Screen readers get the real text via aria-label.
 */
export default function Scramble({ text, as: Tag = 'span', play, duration = 1000, className = '' }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '0px 0px -12% 0px' });
  const lite = useTier() === 'lite';
  const go = play === undefined ? inView : play;

  // The effect owns the text node; React renders the element empty.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (lite) {
      el.textContent = text;
      return undefined;
    }
    if (!go) {
      el.textContent = noise(text);
      return undefined;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.textContent = text;
      return undefined;
    }

    let raf;
    sfx.decode();
    const start = performance.now();
    const len = text.length;
    const step = (now) => {
      const p = Math.min(1, (now - start) / duration);
      let out = '';
      for (let i = 0; i < len; i += 1) {
        const c = text[i];
        const at = (i / len) * 0.65;
        out += c === ' ' || p >= at + 0.35 ? c : rand();
      }
      el.textContent = out;
      if (p < 1) raf = requestAnimationFrame(step);
      else el.textContent = text;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [go, text, duration, lite]);

  return (
    <Tag ref={ref} className={className} aria-label={text} />
  );
}
