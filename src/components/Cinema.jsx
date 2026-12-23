import { useEffect, useRef } from 'react';
import { scrollState } from '../context/SmoothScroll';
import { sfx, flightSound } from '../sound';
import { IS_PHONE } from '../device';
import { getTheme } from '../theme';

/*
 * The site's "camera" layer, one fixed canvas plus a few DOM bits:
 *   - glyph dust drifting at different depths, pushed by scrolling
 *   - between scenes the intro's arrow crosses the screen, scrubbed by the
 *     scroll position (scroll back and it rewinds), shedding an ASCII trail
 *   - a timecode with the current scene
 */

const DUST = '<>/\\{}[]=+*#01;:'.split('');
const TRAIL = '<>/\\{}[]=+*#01$&?!;:ABCDEFXZ'.split('');
// Colours per theme. Dust and trail store an index, so a theme switch
// recolours everything already on screen.
const PALETTE = {
  dark: {
    dust: ['236,230,216', '233,201,143', '233,201,143', '108,108,255'],
    dustAlpha: 1,
    trail: ['#e9c98f', '#e9c98f', '#f3eee3', '#ff6a2b', '#8e8cff'],
    head: '#fff6e6',
    shaft: '#ece6d8',
    fletch: '#e9c98f',
    red: '#ff3b3b',
    blue: '#4a4aff',
    blend: 'lighter',
    glow: 'rgba(233, 201, 143, 0.8)',
  },
  light: {
    dust: ['21,20,29', '138,89,12', '138,89,12', '47,47,212'],
    dustAlpha: 0.7,
    trail: ['#8a590c', '#8a590c', '#15141d', '#b83d0c', '#2f2fd4'],
    head: '#15141d',
    shaft: '#2a2836',
    fletch: '#8a590c',
    red: '#e0242a',
    blue: '#2a2ae0',
    blend: 'multiply',
    glow: 'rgba(138, 89, 12, 0.3)',
  },
};
let P = PALETTE.dark;
const SCENES = [
  ['#top', 'Opening'],
  ['#work', 'Work'],
  ['#about', 'About'],
  ['#certified', 'Certified'],
  ['#contact', 'Contact'],
];
const pick = (a) => a[(Math.random() * a.length) | 0];
const pad = (n) => String(n).padStart(2, '0');

export default function Cinema() {
  const canvasRef = useRef(null);
  const hudRef = useRef(null);
  const sceneRef = useRef(null);
  const tcRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let W = 0;
    let H = 0;
    let docH = 0;
    let bounds = [];

    const resize = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    };
    const measure = () => {
      docH = document.documentElement.scrollHeight;
      bounds = SCENES.map(([sel, name]) => {
        const el = document.querySelector(sel);
        return el ? { top: el.getBoundingClientRect().top + window.scrollY, name } : null;
      }).filter(Boolean);
    };
    resize();
    measure();
    const measureTimer = setInterval(measure, 1000);
    const onResize = () => {
      resize();
      measure();
    };
    window.addEventListener('resize', onResize);

    const mobile = W < 700;
    const dust = Array.from({ length: IS_PHONE ? 18 : mobile ? 36 : 70 }, () => {
      const z = 0.3 + Math.random() * 0.7;
      return {
        x: Math.random() * W,
        y: Math.random() * H,
        z,
        vx: 0,
        vy: 0,
        ch: pick(DUST),
        ci: (Math.random() * 4) | 0,
        a: 0.14 + z * 0.34,
        drift: (Math.random() - 0.5) * 8,
      };
    });
    const parts = [];
    const spawn = (x, y, vx, vy, life, size) => {
      if (parts.length > 400) return;
      parts.push({ x, y, vx, vy, life, max: life, size, ch: pick(TRAIL), ci: (Math.random() * 5) | 0 });
    };


    let prevArrow = null;
    const landed = {};
    let hudText = '';
    let hudShown = null;
    let hudClock = 0;
    let raf = 0;
    let last = performance.now();

    // The arrow is set in type, like everything else: a box-drawing shaft
    // that flickers into code, a bold head, gold fletching. Lit with the
    // intro's RGB split and a tight glow instead of a flare.
    const SHAFT = 11;
    const shaft = Array.from({ length: SHAFT }, () => '─');
    let shaftClock = 0;
    const ARROW_FONT = '600 17px ui-monospace, Menlo, Consolas, "Roboto Mono", monospace';
    const CELL = 9.6;

    const drawArrowText = (alphaMul, core) => {
      // origin at the tip, pointing along +x
      ctx.fillStyle = core ? P.head : ctx.fillStyle;
      ctx.globalAlpha = alphaMul;
      ctx.fillText('>', -CELL * 0.9, 0);
      for (let k = 0; k < SHAFT; k += 1) {
        const fade = 1 - k / (SHAFT + 3);
        ctx.globalAlpha = alphaMul * fade;
        if (core) ctx.fillStyle = k < 3 ? P.head : P.shaft;
        ctx.fillText(shaft[k], -CELL * (k + 2), 0);
      }
      ctx.globalAlpha = alphaMul * 0.9;
      if (core) ctx.fillStyle = P.fletch;
      ctx.fillText('«', -CELL * (SHAFT + 2), 0);
      ctx.fillText('«', -CELL * (SHAFT + 2.8), 0);
      ctx.globalAlpha = 1;
    };

    const drawArrow = (x, y, tx, ty, speed, dt) => {
      shaftClock += dt;
      if (shaftClock > 0.06) {
        shaftClock = 0;
        for (let k = 0; k < SHAFT; k += 1) {
          shaft[k] = Math.random() < 0.12 ? pick(TRAIL) : Math.random() < 0.3 ? '━' : '─';
        }
      }
      const ang = Math.atan2(ty, tx);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.font = ARROW_FONT;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';

      // motion ghosts, stronger when scrolling fast
      const ghosts = Math.min(4, (speed / 6) | 0);
      for (let gI = 1; gI <= ghosts; gI += 1) {
        ctx.save();
        ctx.translate(-gI * (6 + speed * 0.6), 0);
        ctx.fillStyle = P.fletch;
        drawArrowText(0.16 / gI, false);
        ctx.restore();
      }

      // chromatic split
      const split = 1.5 + Math.min(3, speed * 0.08);
      ctx.globalCompositeOperation = P.blend;
      ctx.save();
      ctx.translate(0, -split);
      ctx.fillStyle = P.red;
      drawArrowText(0.55, false);
      ctx.restore();
      ctx.save();
      ctx.translate(0, split);
      ctx.fillStyle = P.blue;
      drawArrowText(0.6, false);
      ctx.restore();
      ctx.globalCompositeOperation = 'source-over';

      // core with a tight glow
      ctx.shadowColor = P.glow;
      ctx.shadowBlur = 8;
      drawArrowText(1, true);
      ctx.shadowBlur = 0;
      ctx.restore();
      ctx.textAlign = 'start';
    };

    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (document.hidden) {
        flightSound(false, 0, 0.5, 0);
        return;
      }

      const v = scrollState.velocity;
      const sy = window.scrollY;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      P = PALETTE[getTheme()] || PALETTE.dark;
      ctx.clearRect(0, 0, W, H);
      ctx.textBaseline = 'middle';

      // ---- arrow between scenes (scrubbed by scroll) ----
      let arrow = null;
      // (phones skip the arrow entirely)
      for (let i = 1; i < (IS_PHONE ? 0 : bounds.length); i += 1) {
        const start = bounds[i].top - H * 1.0;
        const end = bounds[i].top - H * 0.1;
        const p = (sy - start) / (end - start);
        if (p > 0 && p < 1) {
          const fromLeft = i % 2 === 1;
          const x0 = fromLeft ? -0.15 * W : 1.15 * W;
          const x1 = fromLeft ? 1.15 * W : -0.15 * W;
          const P0 = { x: x0, y: 0.92 * H };
          const C = { x: 0.5 * W, y: 0.78 * H };
          const P1 = { x: x1, y: 0.08 * H };
          const q = 1 - p;
          const x = q * q * P0.x + 2 * q * p * C.x + p * p * P1.x;
          const y = q * q * P0.y + 2 * q * p * C.y + p * p * P1.y;
          let tx = 2 * q * (C.x - P0.x) + 2 * p * (P1.x - C.x);
          let ty = 2 * q * (C.y - P0.y) + 2 * p * (P1.y - C.y);
          const tl = Math.hypot(tx, ty) || 1;
          tx /= tl;
          ty /= tl;
          arrow = { i, x, y, tx, ty, p };
          break;
        }
      }

      if (arrow) {
        if (prevArrow && prevArrow.i === arrow.i) {
          const dx = arrow.x - prevArrow.x;
          const dy = arrow.y - prevArrow.y;
          const dist = Math.hypot(dx, dy);
          const n = Math.min(40, (dist / 8) | 0);
          if (n > 10) sfx.sparkle();
          const back = Math.sign(dx * arrow.tx + dy * arrow.ty) || 1;
          for (let k = 0; k < n; k += 1) {
            const f = k / n;
            const px = prevArrow.x + dx * f;
            const py = prevArrow.y + dy * f;
            const side = (Math.random() - 0.5) * 70;
            const along = -(20 + Math.random() * 70) * back;
            spawn(px, py, arrow.tx * along - arrow.ty * side, arrow.ty * along + arrow.tx * side, 0.7 + Math.random() * 0.8, 11 + Math.random() * 7);
          }
          // the arrow parts the dust
          for (const m of dust) {
            const ex = m.x - arrow.x;
            const ey = m.y - arrow.y;
            const d2 = ex * ex + ey * ey;
            if (d2 < 9000) {
              const d = Math.sqrt(d2) || 1;
              m.vx += (ex / d) * 160;
              m.vy += (ey / d) * 160;
            }
          }
        }
        if (!prevArrow && v > 0.5) sfx.launch();
        if (arrow.p > 0.92 && v > 0 && !landed[arrow.i]) {
          landed[arrow.i] = true;
          sfx.land(arrow.i);
        } else if (arrow.p < 0.8) {
          landed[arrow.i] = false;
        }
        prevArrow = arrow;
      } else {
        prevArrow = null;
      }

      flightSound(!!arrow, Math.abs(v), arrow ? arrow.x / W : 0.5, arrow ? arrow.p : 0);

      // ---- dust ----
      const scramble = 0.004 + Math.min(0.25, Math.abs(v) * 0.006);
      const damp = Math.exp(-3 * dt);
      for (const m of dust) {
        m.vx *= damp;
        m.vy *= damp;
        m.y += -8 * m.z * dt - v * m.z * 0.45 + m.vy * dt;
        m.x += (m.drift + m.vx) * dt;
        if (m.y < -20) {
          m.y = H + 20;
          m.x = Math.random() * W;
        } else if (m.y > H + 20) {
          m.y = -20;
          m.x = Math.random() * W;
        }
        if (m.x < -20) m.x = W + 20;
        else if (m.x > W + 20) m.x = -20;
        if (Math.random() < scramble) m.ch = pick(DUST);

        const size = 10 + m.z * 8;
        ctx.font = `${size | 0}px ui-monospace, Menlo, monospace`;
        const col = P.dust[m.ci];
        const a = m.a * P.dustAlpha;
        ctx.fillStyle = `rgba(${col},${a})`;
        ctx.fillText(m.ch, m.x, m.y);

        const streak = IS_PHONE ? 0 : Math.min(160, Math.abs(v) * m.z * 3);
        if (streak > 6) {
          const dir = v > 0 ? 1 : -1;
          const g = ctx.createLinearGradient(m.x, m.y, m.x, m.y + streak * dir);
          g.addColorStop(0, `rgba(${col},${a * 0.8})`);
          g.addColorStop(1, `rgba(${col},0)`);
          ctx.fillStyle = g;
          ctx.fillRect(m.x + size * 0.25, dir > 0 ? m.y : m.y - streak, 1, streak);
        }
      }

      // ---- trail glyphs ----
      for (let i = parts.length - 1; i >= 0; i -= 1) {
        const q = parts[i];
        q.life -= dt;
        if (q.life <= 0) {
          parts.splice(i, 1);
          continue;
        }
        const d = Math.exp(-2.2 * dt);
        q.vx *= d;
        q.vy *= d;
        q.x += q.vx * dt;
        q.y += q.vy * dt - v * 0.5;
        if (Math.random() < 0.12) q.ch = pick(TRAIL);
        ctx.globalAlpha = Math.min(1, (q.life / q.max) * 1.4);
        ctx.fillStyle = P.trail[q.ci];
        ctx.font = `${q.size | 0}px ui-monospace, Menlo, monospace`;
        ctx.fillText(q.ch, q.x, q.y);
      }
      ctx.globalAlpha = 1;

      if (arrow) drawArrow(arrow.x, arrow.y, arrow.tx, arrow.ty, Math.abs(v), dt);

      // ---- timecode (updated ~12 times a second) ----
      hudClock += dt;
      if (hudClock > 0.08) {
        hudClock = 0;
        const max = Math.max(1, docH - H);
        const secs = (Math.min(1, sy / max) * 150) | 0;
        const frames = (((Math.min(1, sy / max) * 150) % 1) * 24) | 0;
        let scene = bounds[0]?.name ?? '';
        let idx = 1;
        bounds.forEach((b, i) => {
          if (sy + H * 0.5 >= b.top) {
            scene = b.name;
            idx = i + 1;
          }
        });
        const text = `SC ${pad(idx)} · ${scene}|00:${pad((secs / 60) | 0)}:${pad(secs % 60)}:${pad(frames)}`;
        if (text !== hudText) {
          hudText = text;
          const [a, b] = text.split('|');
          sceneRef.current.textContent = a;
          tcRef.current.textContent = b;
        }
        const show = sy > H * 0.5 && sy < docH - H * 1.3;
        if (show !== hudShown) {
          hudShown = show;
          hudRef.current.classList.toggle('is-on', show);
        }
      }
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      flightSound(false, 0, 0.5, 0);
      clearInterval(measureTimer);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} className="cinema" aria-hidden="true" />
      <div ref={hudRef} className="hud mono" aria-hidden="true">
        <span ref={sceneRef} />
        <span ref={tcRef} className="hud__tc" />
      </div>
    </>
  );
}
