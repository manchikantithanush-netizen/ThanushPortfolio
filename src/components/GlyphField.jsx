import { useEffect, useRef } from 'react';

const CHARS = '<>/\\{}[]=+*01#$%&?!;:_-'.split('');

/**
 * A field of glyphs that slowly mutates, and scrambles harder around the
 * cursor. Built to be cheap: it never clears the canvas, it only repaints the
 * handful of cells that change each tick, ticks at a capped rate, and caps
 * the pixel ratio.
 *
 * colors[0] is the dim base colour; later colours are progressively rarer.
 */
export default function GlyphField({
  colors = ['#22223f', '#3434ff', '#ff6a2b', '#f3eee3'],
  weights = [0.72, 0.2, 0.06, 0.02],
  bg = '#0b0b14',
  cell = 15,
  fps = 24,
  rate = 0.01,
  cursorRadius = 140,
  className = '',
}) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d', { alpha: false });
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const cw = Math.round(cell * 0.72);
    const ch = Math.round(cell * 1.35);
    const font = `${cell}px ui-monospace, Menlo, monospace`;

    let cols = 0;
    let rows = 0;
    let glyph = new Uint8Array(0);
    let tone = new Uint8Array(0);
    let w = 0;
    let h = 0;
    let raf = 0;
    let last = 0;
    const mouse = { x: -1e4, y: -1e4 };

    const pickTone = () => {
      let r = Math.random();
      for (let i = 0; i < weights.length; i += 1) {
        r -= weights[i];
        if (r <= 0) return i;
      }
      return 0;
    };

    const draw = (i) => {
      const x = (i % cols) * cw;
      const y = ((i / cols) | 0) * ch;
      ctx.fillStyle = bg;
      ctx.fillRect(x, y, cw, ch);
      ctx.fillStyle = colors[tone[i]];
      ctx.fillText(CHARS[glyph[i]], x, y + 2);
    };

    const setup = () => {
      const rect = canvas.parentElement.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = font;
      ctx.textBaseline = 'top';
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      cols = Math.ceil(w / cw);
      rows = Math.ceil(h / ch);
      const n = cols * rows;
      glyph = new Uint8Array(n);
      tone = new Uint8Array(n);
      for (let i = 0; i < n; i += 1) {
        glyph[i] = (Math.random() * CHARS.length) | 0;
        tone[i] = pickTone();
        draw(i);
      }
    };

    const mutate = (i, hot) => {
      glyph[i] = (Math.random() * CHARS.length) | 0;
      tone[i] = hot ? 1 + ((Math.random() * (colors.length - 1)) | 0) : pickTone();
      draw(i);
    };

    const tick = (t) => {
      raf = requestAnimationFrame(tick);
      if (t - last < 1000 / fps || document.hidden) return;
      last = t;

      const n = cols * rows;
      const count = Math.max(1, (n * rate) | 0);
      for (let k = 0; k < count; k += 1) mutate((Math.random() * n) | 0, false);

      // Cursor: scramble a random sample of cells inside the radius.
      if (mouse.x > -cursorRadius && mouse.x < w + cursorRadius) {
        const c0 = Math.max(0, ((mouse.x - cursorRadius) / cw) | 0);
        const c1 = Math.min(cols - 1, ((mouse.x + cursorRadius) / cw) | 0);
        const r0 = Math.max(0, ((mouse.y - cursorRadius) / ch) | 0);
        const r1 = Math.min(rows - 1, ((mouse.y + cursorRadius) / ch) | 0);
        const r2 = cursorRadius * cursorRadius;
        for (let r = r0; r <= r1; r += 1) {
          for (let c = c0; c <= c1; c += 1) {
            const dx = c * cw + cw / 2 - mouse.x;
            const dy = r * ch + ch / 2 - mouse.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < r2 && Math.random() < 0.35 * (1 - d2 / r2)) {
              mutate(r * cols + c, true);
            }
          }
        }
      }
    };

    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    };
    const onLeave = () => {
      mouse.x = -1e4;
      mouse.y = -1e4;
    };

    let resizeTimer;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(setup, 150);
    };

    setup();
    raf = requestAnimationFrame(tick);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(resizeTimer);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('resize', onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <canvas ref={ref} className={className} style={{ display: 'block', width: '100%', height: '100%' }} />;
}
