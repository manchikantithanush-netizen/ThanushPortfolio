import { useEffect, useRef } from 'react';
import { useSmoothScroll } from '../context/SmoothScroll';
import { downgradeToLite, typicalFps } from '../device';
import { sfx } from '../sound';
import SoundToggle from './SoundToggle';

/*
 * Opening sequence, all canvas, driven by one timeline (seconds):
 *   emerge  -> an archer made of glyphs materialises under light rays
 *   draw    -> she draws the bow, energy gathers at the arrowhead
 *   release -> the arrow crosses the screen in slow motion, leaving a glyph
 *              trail and a crack (a separate "world clock" slows everything)
 *   hold    -> the crack runs the full width, flash + chromatic spike
 *   split   -> the frame breaks along the crack and falls away, revealing the site
 *
 * Rendering: the figure is drawn as soft shapes into a tiny offscreen canvas
 * (one pixel per character cell), read back, and printed as ASCII. The whole
 * frame then goes through an RGB-split pass for chromatic aberration.
 */

const T = {
  emerge: [0.15, 2.3],
  draw: [2.1, 4.1],
  charge: [2.7, 4.25],
  release: 4.25,
  flight: [4.3, 8.2],
  hold: [8.2, 8.65],
  split: [8.65, 10.0],
};

// Arrow speed profile: fast off the string, near-frozen mid-flight, fast out.
const SLOW_K = 0.94;
const warp = (x) => x + (SLOW_K / (2 * Math.PI)) * Math.sin(2 * Math.PI * x);
const slowAt = (x) => Math.max(0.05, (1 + SLOW_K * Math.cos(2 * Math.PI * x)) / (1 + SLOW_K));

const RAMP = ' .,:;-~=+*x%#@';
const GLYPHS = '<>/\\{}[]=+*#01$&?!;:ABCDEFXZ';
const COL = {
  orange: '#ff6a2b',
  white: '#ffffff',
  gold: '#ffd9a0',
  paper: '#f3eee3',
  violet: '#8e8cff',
  cobalt: '#3a3aff',
};
const BUCKET_COLORS = [COL.orange, COL.white, COL.gold, COL.paper, COL.violet, COL.cobalt];

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const seg = (t, [a, b]) => clamp01((t - a) / (b - a));
const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeOut = (x) => 1 - Math.pow(1 - x, 3);
const decay = (dt, dur) => (dt < 0 ? 0 : Math.pow(Math.max(0, 1 - dt / dur), 2));
const rad = (d) => (d * Math.PI) / 180;
const pick = (s) => s[(Math.random() * s.length) | 0];

export function shouldPlayIntro() {
  if (typeof window === 'undefined') return false;
  if (new URLSearchParams(window.location.search).has('intro')) return true;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  return !sessionStorage.getItem('intro-seen');
}

export default function Intro({ onDone }) {
  const rootRef = useRef(null);
  const viewRef = useRef(null);
  const fxRef = useRef(null);
  const aRef = useRef(null);
  const bRef = useRef(null);
  const skipRef = useRef(() => {});
  const { scrollTo } = useSmoothScroll();

  useEffect(() => {
    scrollTo(0, { immediate: true });
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    html.style.overflow = 'hidden';

    const root = rootRef.current;
    const block = (e) => e.preventDefault();
    root.addEventListener('wheel', block, { passive: false });
    root.addEventListener('touchmove', block, { passive: false });

    // ---------- canvases ----------
    const W = window.innerWidth;
    const H = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const PW = Math.round(W * dpr);
    const PH = Math.round(H * dpr);
    const size = (c) => {
      c.width = PW;
      c.height = PH;
      return c;
    };
    const view = size(viewRef.current);
    const vctx = view.getContext('2d');
    const scene = size(document.createElement('canvas'));
    const ctx = scene.getContext('2d');
    const tmp = size(document.createElement('canvas'));
    const tctx = tmp.getContext('2d');
    const fx = size(fxRef.current);
    const fctx = fx.getContext('2d');
    const halfA = size(aRef.current);
    const halfB = size(bRef.current);

    const mobile = W < 700;
    const CW = mobile ? 6 : 7;
    const CH = mobile ? 10 : 11;
    const gw = Math.ceil(W / CW);
    const gh = Math.ceil(H / CH);
    const sil = document.createElement('canvas');
    sil.width = gw;
    sil.height = gh;
    const g = sil.getContext('2d', { willReadFrequently: true });
    g.setTransform(1 / CW, 0, 0, 1 / CH, 0, 0);

    const rnd = new Float32Array(gw * gh).map(() => Math.random());
    const rnd2 = new Float32Array(gw * gh).map(() => Math.random());

    // ---------- figure geometry ----------
    const u = Math.min(H * 0.74, W * 1.15);
    const F = { x: W * (mobile ? 0.38 : 0.27), y: H * 0.97 };
    const P = (x, y) => ({ x: F.x + x * u, y: F.y + y * u });
    const add = (a, b, k = 1) => ({ x: a.x + b.x * k, y: a.y + b.y * k });
    const lerpP = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });

    const S = P(0.03, -0.7); // bow shoulder
    const S2 = P(-0.035, -0.705); // draw shoulder
    const Hc = P(0.035, -0.8); // head
    const target = { x: W * 1.05, y: -H * 0.05 };
    const aimLen = Math.hypot(target.x - S.x, target.y - S.y);
    const aim = { x: (target.x - S.x) / aimLen, y: (target.y - S.y) / aimLen };
    const perp = { x: -aim.y, y: aim.x };
    const B = add(S, aim, 0.29 * u); // bow hand
    const anchor = P(0.045, -0.755); // chin

    const bowGeom = (dp) => {
      const back = (0.05 + 0.05 * dp) * u;
      const tipU = add(add(B, perp, -0.27 * u), aim, -back);
      const tipD = add(add(B, perp, 0.27 * u), aim, -back);
      const mid = lerpP(tipU, tipD, 0.5);
      const ctrl = { x: 2 * B.x - mid.x, y: 2 * B.y - mid.y };
      return { tipU, tipD, mid, ctrl };
    };
    const ARROW = 0.46 * u;
    const releaseTail = lerpP(bowGeom(1).mid, anchor, 1);
    const tip0 = add(releaseTail, aim, ARROW);

    // ---------- crack line across the whole screen ----------
    const ts = [];
    if (aim.x) ts.push((0 - B.x) / aim.x, (W - B.x) / aim.x);
    if (aim.y) ts.push((0 - B.y) / aim.y, (H - B.y) / aim.y);
    const inside = ts.filter((k) => {
      const x = B.x + aim.x * k;
      const y = B.y + aim.y * k;
      return x >= -0.5 && x <= W + 0.5 && y >= -0.5 && y <= H + 0.5;
    });
    const snap = (p) => ({ x: Math.min(W, Math.max(0, p.x)), y: Math.min(H, Math.max(0, p.y)) });
    const E0 = snap(add(B, aim, Math.min(...inside)));
    const E1 = snap(add(B, aim, Math.max(...inside)));
    const L = Math.hypot(E1.x - E0.x, E1.y - E0.y);
    const sOf = (p) => (p.x - E0.x) * aim.x + (p.y - E0.y) * aim.y;
    const sStart = Math.max(0, sOf(B));

    const crack = [];
    const n = Math.ceil(L / 26);
    for (let i = 0; i <= n; i += 1) {
      const s = (i / n) * L;
      const edge = i === 0 || i === n;
      const off = edge ? 0 : (Math.random() - 0.5) * 14 + (Math.random() < 0.15 ? (Math.random() - 0.5) * 18 : 0);
      const p = add(add(E0, aim, s), perp, off);
      crack.push({ x: p.x, y: p.y, s });
    }
    crack[0] = { ...E0, s: 0 };
    crack[n] = { ...E1, s: L };

    const branches = Array.from({ length: mobile ? 10 : 18 }, () => {
      const i = 1 + ((Math.random() * (n - 1)) | 0);
      const side = Math.random() < 0.5 ? -1 : 1;
      const pts = [crack[i]];
      let dir = rad((Math.random() - 0.5) * 70);
      for (let k = 0; k < 2 + ((Math.random() * 2) | 0); k += 1) {
        const len = 12 + Math.random() * 26;
        const c = Math.cos(dir);
        const sn = Math.sin(dir);
        const d = {
          x: (perp.x * side * c + aim.x * sn) * len,
          y: (perp.y * side * c + aim.y * sn) * len,
        };
        const last = pts[pts.length - 1];
        pts.push({ x: last.x + d.x, y: last.y + d.y });
        dir += rad((Math.random() - 0.5) * 50);
      }
      return { s: crack[i].s, pts };
    });

    // Polygons for the two halves: crack plus the screen corners on each side.
    const PM = 2 * W + 2 * H;
    const perim = (p) => {
      if (p.y <= 0.5) return p.x;
      if (p.x >= W - 0.5) return W + p.y;
      if (p.y >= H - 0.5) return W + H + (W - p.x);
      return 2 * W + H + (H - p.y);
    };
    const corners = [
      { x: 0, y: 0, s: 0 },
      { x: W, y: 0, s: W },
      { x: W, y: H, s: W + H },
      { x: 0, y: H, s: 2 * W + H },
    ];
    const between = (sa, sb) => {
      const span = (sb - sa + PM) % PM;
      return corners
        .map((c) => ({ ...c, o: (c.s - sa + PM) % PM }))
        .filter((c) => c.o > 0 && c.o < span)
        .sort((a, b) => a.o - b.o);
    };
    const s0 = perim(E0);
    const s1 = perim(E1);
    const polyA = [...crack, ...between(s1, s0)];
    const polyB = [...crack.slice().reverse(), ...between(s0, s1)];
    const cornerA = between(s1, s0);
    const mid = crack[(n / 2) | 0];
    const ca0 = cornerA.length
      ? cornerA.reduce((acc, c) => ({ x: acc.x + c.x / cornerA.length, y: acc.y + c.y / cornerA.length }), { x: 0, y: 0 })
      : add(mid, perp, 1);
    const signA = (ca0.x - mid.x) * perp.x + (ca0.y - mid.y) * perp.y >= 0 ? 1 : -1;
    const nA = { x: perp.x * signA, y: perp.y * signA };
    const clip = (poly) => `polygon(${poly.map((p) => `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`).join(',')})`;

    // ---------- ambient ----------
    const dust = Array.from({ length: mobile ? 70 : 140 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      v: 4 + Math.random() * 14,
      s: Math.random() < 0.85 ? 1 : 2,
      a: 0.15 + Math.random() * 0.45,
      ph: Math.random() * 6,
    }));
    const rayO = { x: F.x + 0.25 * u, y: -0.15 * H };
    const rays = Array.from({ length: 7 }, (_, i) => ({
      ang: rad(95 + i * 9 + (Math.random() - 0.5) * 6),
      w: rad(2 + Math.random() * 4),
      a: 0.05 + Math.random() * 0.06,
      warm: i % 3 === 0,
      ph: Math.random() * 6,
    }));
    const vignette = (() => {
      const m = Math.max(W, H);
      const grad = ctx.createRadialGradient(W / 2, H / 2, m * 0.28, W / 2, H / 2, m * 0.8);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(0,0,0,0.8)');
      return grad;
    })();

    const particles = [];
    const motes = [];

    // ---------- drawing helpers ----------
    const tapered = (x, y, ang, len, wid) => {
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      const w = (lx, ly) => [x + lx * c - ly * s, y + lx * s + ly * c];
      const [ax, ay] = w(0, 0);
      const [bx, by] = w(len * 0.45, -wid * 2);
      const [cx, cy] = w(len, 0);
      const [dx, dy] = w(len * 0.45, wid * 2);
      g.moveTo(ax, ay);
      g.quadraticCurveTo(bx, by, cx, cy);
      g.quadraticCurveTo(dx, dy, ax, ay);
    };

    const wing = (root, sc, angOff, alpha, w, spread, phase) => {
      const layers = [
        { n: 14, k: 1, wid: 0.024, a: 0.5 },
        { n: 11, k: 0.64, wid: 0.032, a: 0.55 },
        { n: 9, k: 0.36, wid: 0.04, a: 0.7 },
      ];
      layers.forEach((Ly) => {
        g.beginPath();
        for (let i = 0; i < Ly.n; i += 1) {
          const f = i / (Ly.n - 1);
          const flap = Math.sin(w * 2.1 + phase + f * 0.8) * 0.06 * (0.3 + f);
          const ang = rad(-78 + angOff) - rad(125) * f * (1 + spread * 0.25) + flap - spread * 0.15;
          const boneA = rad(-150 + angOff) - spread * 0.2;
          const bl = u * sc * 0.18 * Math.pow(f, 0.8);
          const bx = root.x + Math.cos(boneA) * bl;
          const by = root.y + Math.sin(boneA) * bl;
          const len = u * sc * Ly.k * (0.3 + 0.26 * Math.sin(Math.PI * Math.min(1, 0.2 + 0.9 * f)));
          tapered(bx, by, ang, len, u * sc * Ly.wid);
        }
        g.fillStyle = `rgba(255,255,255,${Ly.a * alpha})`;
        g.fill();
      });
    };

    const line = (pts, width, alpha) => {
      g.beginPath();
      g.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i += 1) g.lineTo(pts[i].x, pts[i].y);
      g.lineWidth = width;
      g.strokeStyle = `rgba(255,255,255,${alpha})`;
      g.stroke();
    };

    // Draws the archer into the low-res silhouette canvas. Returns arrow tip (or null).
    const drawFigure = (t, w) => {
      g.clearRect(0, 0, W, H);
      g.lineCap = 'round';
      g.lineJoin = 'round';
      const released = t >= T.release;
      const dp = released ? 0 : easeInOut(seg(t, T.draw));
      const spread = 0.25 * seg(t, T.draw) + 0.5 * decay(t - T.release, 0.7);
      const bob = Math.sin(w * 1.3) * 0.004 * u;
      const Pb = (x, y) => ({ x: F.x + x * u, y: F.y + y * u + bob });

      wing(Pb(-0.01, -0.69), 0.82, 14, 0.45, w, spread, 0.4);
      wing(Pb(-0.05, -0.675), 1, 0, 0.75, w, spread, 0);

      // hair
      g.beginPath();
      const hr = add(Hc, { x: -0.012 * u, y: -0.02 * u + bob });
      for (let i = 0; i < 6; i += 1) {
        const ang = rad(160 + i * 8) + Math.sin(w * 2.4 + i * 0.7) * 0.09;
        tapered(hr.x, hr.y, ang, u * (0.15 + 0.025 * i), u * 0.02);
      }
      g.fillStyle = 'rgba(255,255,255,0.72)';
      g.fill();

      // gown + streamers
      const sw = Math.sin(w * 1.7) * 0.025;
      g.beginPath();
      let p = Pb(-0.055, -0.49);
      g.moveTo(p.x, p.y);
      const bz = (a, b, c) => g.bezierCurveTo(a.x, a.y, b.x, b.y, c.x, c.y);
      const qd = (a, b) => g.quadraticCurveTo(a.x, a.y, b.x, b.y);
      bz(Pb(-0.08, -0.3), Pb(-0.16 + sw, -0.12), Pb(-0.24 + sw * 1.5, 0));
      qd(Pb(-0.15, 0.03 + sw * 0.3), Pb(-0.06, 0));
      qd(Pb(0.04, -0.03), Pb(0.15 + sw * 0.5, 0));
      bz(Pb(0.09, -0.15), Pb(0.06, -0.32), Pb(0.05, -0.49));
      g.closePath();
      g.fillStyle = 'rgba(255,255,255,0.78)';
      g.fill();
      g.beginPath();
      p = Pb(-0.05, -0.46);
      tapered(p.x, p.y, rad(172) + Math.sin(w * 2) * 0.1, 0.4 * u, 0.03 * u);
      p = Pb(-0.04, -0.2);
      tapered(p.x, p.y, rad(186) + Math.sin(w * 2.3 + 1) * 0.12, 0.3 * u, 0.025 * u);
      g.fillStyle = 'rgba(255,255,255,0.4)';
      g.fill();

      // fold shading cut out of the gown
      g.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 5; i += 1) {
        const top = Pb(-0.03 + i * 0.018, -0.46);
        const bot = Pb(-0.2 + i * 0.075 + sw * (1 - i * 0.2), -0.01);
        line([top, bot], CW * 1.1, 0.35);
      }
      g.globalCompositeOperation = 'source-over';

      // torso, neck, head, halo
      g.beginPath();
      p = Pb(-0.07, -0.72);
      g.moveTo(p.x, p.y);
      p = Pb(0.07, -0.72);
      g.lineTo(p.x, p.y);
      qd(Pb(0.065, -0.58), Pb(0.045, -0.47));
      p = Pb(-0.05, -0.47);
      g.lineTo(p.x, p.y);
      qd(Pb(-0.075, -0.6), Pb(-0.07, -0.72));
      g.fillStyle = 'rgba(255,255,255,0.95)';
      g.fill();
      line([Pb(0.03, -0.765), Pb(0.02, -0.72)], 0.032 * u, 0.95);
      const hc = add(Hc, { x: 0, y: bob });
      g.beginPath();
      g.arc(hc.x, hc.y, 0.048 * u, 0, Math.PI * 2);
      g.fillStyle = 'rgba(255,255,255,1)';
      g.fill();
      g.beginPath();
      g.ellipse(hc.x - 0.005 * u, hc.y - 0.075 * u, 0.062 * u, 0.016 * u, rad(-8), 0, Math.PI * 2);
      g.lineWidth = Math.max(CW * 0.9, 0.007 * u);
      g.strokeStyle = 'rgba(255,255,255,0.95)';
      g.stroke();

      // bow + string + arms + arrow
      const bow = bowGeom(dp);
      const vib = released ? Math.sin(w * 70) * decay(t - T.release, 0.5) * 0.025 * u : 0;
      const D = released ? add(bow.mid, perp, vib) : lerpP(bow.mid, anchor, dp);
      const E = add(add(D, aim, -0.15 * u), perp, -0.03 * u);

      line([add(S, { x: 0, y: bob }), B], 0.024 * u, 0.95);
      line([add(S2, { x: 0, y: bob }), E, D], 0.022 * u, 0.95);
      g.beginPath();
      g.moveTo(bow.tipU.x, bow.tipU.y);
      g.quadraticCurveTo(bow.ctrl.x, bow.ctrl.y, bow.tipD.x, bow.tipD.y);
      g.lineWidth = Math.max(0.014 * u, CW * 1.2);
      g.strokeStyle = 'rgba(255,255,255,1)';
      g.stroke();
      line([bow.tipU, D, bow.tipD], Math.max(0.004 * u, CW * 0.5), 0.7);

      if (!released) {
        const tip = add(D, aim, ARROW);
        line([D, tip], Math.max(0.006 * u, CW * 0.6), 1);
        g.beginPath();
        const h1 = add(add(tip, aim, -0.04 * u), perp, 0.018 * u);
        const h2 = add(add(tip, aim, -0.04 * u), perp, -0.018 * u);
        g.moveTo(tip.x, tip.y);
        g.lineTo(h1.x, h1.y);
        g.lineTo(h2.x, h2.y);
        g.closePath();
        g.fillStyle = '#fff';
        g.fill();
        return tip;
      }
      return null;
    };

    const buckets = BUCKET_COLORS.map(() => []);
    const Lp = P(0.35, -1.05);
    const LR = 1.2 * u;

    const renderAngel = (t, w, energyAt, energy) => {
      drawFigure(t, w);
      const data = g.getImageData(0, 0, gw, gh).data;
      const em = easeOut(seg(t, T.emerge)) * 1.06;
      const eR = 0.35 * u;
      buckets.forEach((b) => (b.length = 0));
      const RL = RAMP.length - 1;
      const flick = (w * 9) | 0;

      for (let cy = 0; cy < gh; cy += 1) {
        for (let cx = 0; cx < gw; cx += 1) {
          const i = cy * gw + cx;
          const a = data[i * 4 + 3] / 255;
          if (a < 0.05 || rnd[i] > em) continue;
          const px = cx * CW + CW / 2;
          const py = cy * CH + CH / 2;
          const dl = Math.hypot(px - Lp.x, py - Lp.y) / LR;
          const lit = 0.32 + 0.68 * Math.max(0, 1 - dl);
          let e = 0;
          if (energy > 0) e = energy * Math.max(0, 1 - Math.hypot(px - energyAt.x, py - energyAt.y) / eR);
          const lum = Math.min(1, a * lit + e * 0.6);
          const ri = Math.min(RL, (lum * RL + rnd2[i] * 0.8) | 0);
          if (ri < 1) continue;
          const ch = ((rnd2[i] * 997 + flick) | 0) % 47 === 0 ? pick(GLYPHS) : RAMP[ri];
          let b = 5;
          if (e > 0.25) b = 0;
          else if (rnd[i] > em - 0.06 && em < 1) b = 1;
          else if (lum > 0.72) b = 2;
          else if (lum > 0.5) b = 3;
          else if (lum > 0.3) b = 4;
          buckets[b].push(cx * CW, cy * CH, ch);
        }
      }

      ctx.font = `${CH - 1}px ui-monospace, Menlo, Consolas, monospace`;
      ctx.textBaseline = 'top';
      buckets.forEach((b, k) => {
        if (!b.length) return;
        ctx.fillStyle = BUCKET_COLORS[k];
        for (let j = 0; j < b.length; j += 3) ctx.fillText(b[j + 2], b[j], b[j + 1]);
      });
    };

    const drawCrack = (c, lo, hi, intensity, t) => {
      if (hi <= lo) return;
      const pts = [];
      for (let i = 0; i < crack.length; i += 1) {
        const p = crack[i];
        if (p.s < lo) continue;
        if (p.s > hi) {
          const prev = crack[i - 1];
          const k = (hi - prev.s) / (p.s - prev.s);
          pts.push(lerpP(prev, p, k));
          break;
        }
        if (!pts.length && i > 0) {
          const prev = crack[i - 1];
          const k = (lo - prev.s) / (p.s - prev.s);
          pts.push(lerpP(prev, p, k));
        }
        pts.push(p);
      }
      if (pts.length < 2) return;
      const path = () => {
        c.beginPath();
        c.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i += 1) c.lineTo(pts[i].x, pts[i].y);
      };
      c.save();
      c.lineJoin = 'miter';
      c.globalCompositeOperation = 'lighter';
      path();
      c.strokeStyle = `rgba(255,106,43,${0.3 * intensity})`;
      c.lineWidth = 12;
      c.stroke();
      c.globalCompositeOperation = 'source-over';
      path();
      c.strokeStyle = `rgba(255,255,255,${0.95 * intensity})`;
      c.lineWidth = 1.6;
      c.stroke();
      c.lineWidth = 1;
      c.strokeStyle = `rgba(255,240,220,${0.7 * intensity})`;
      branches.forEach((br) => {
        if (br.s < lo || br.s > hi) return;
        c.beginPath();
        c.moveTo(br.pts[0].x, br.pts[0].y);
        for (let i = 1; i < br.pts.length; i += 1) c.lineTo(br.pts[i].x, br.pts[i].y);
        c.stroke();
      });
      // glyphs crawling along the fracture
      c.font = '12px ui-monospace, Menlo, monospace';
      c.textBaseline = 'middle';
      const count = Math.min(60, pts.length);
      for (let k = 0; k < count; k += 1) {
        const p = pts[(Math.random() * pts.length) | 0];
        c.fillStyle = Math.random() < 0.5 ? COL.orange : COL.paper;
        c.globalAlpha = intensity * (0.4 + Math.random() * 0.6);
        const j = (Math.random() - 0.5) * 10;
        c.fillText(pick(GLYPHS), p.x + perp.x * j, p.y + perp.y * j);
      }
      c.globalAlpha = 1;
      c.restore();
      void t;
    };

    const spawn = (x, y, vx, vy, life, opts = {}) => {
      particles.push({
        x,
        y,
        vx,
        vy,
        life,
        max: life,
        ch: pick(GLYPHS),
        size: opts.size ?? 10 + Math.random() * 8,
        color: opts.color ?? (Math.random() < 0.42 ? COL.orange : Math.random() < 0.6 ? COL.paper : COL.violet),
        drag: opts.drag ?? 2.2,
        grav: opts.grav ?? 0,
      });
    };

    const stepParticles = (c, dt) => {
      c.textBaseline = 'middle';
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const q = particles[i];
        q.life -= dt;
        if (q.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        const d = Math.exp(-q.drag * dt);
        q.vx *= d;
        q.vy = q.vy * d + q.grav * dt;
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        if (Math.random() < 0.18) q.ch = pick(GLYPHS);
        c.globalAlpha = Math.min(1, (q.life / q.max) * 1.4);
        c.fillStyle = q.color;
        c.font = `${q.size | 0}px ui-monospace, Menlo, monospace`;
        c.fillText(q.ch, q.x, q.y);
      }
      c.globalAlpha = 1;
    };

    // RGB split: isolate each channel with a multiply, then add them back offset.
    const present = (ca) => {
      vctx.setTransform(1, 0, 0, 1, 0, 0);
      if (ca < 0.6) {
        vctx.globalCompositeOperation = 'copy';
        vctx.drawImage(scene, 0, 0);
        vctx.globalCompositeOperation = 'source-over';
        return;
      }
      vctx.globalCompositeOperation = 'source-over';
      vctx.fillStyle = '#000';
      vctx.fillRect(0, 0, PW, PH);
      const chans = [
        ['#ff0000', -ca, -ca * 0.25],
        ['#00ff00', 0, 0],
        ['#0000ff', ca, ca * 0.25],
      ];
      chans.forEach(([c, dx, dy]) => {
        tctx.globalCompositeOperation = 'source-over';
        tctx.fillStyle = c;
        tctx.fillRect(0, 0, PW, PH);
        tctx.globalCompositeOperation = 'multiply';
        tctx.drawImage(scene, 0, 0);
        vctx.globalCompositeOperation = 'lighter';
        vctx.drawImage(tmp, dx, dy);
      });
      vctx.globalCompositeOperation = 'source-over';
    };

    // ---------- main loop ----------
    let raf = 0;
    let start = performance.now();
    let last = start;
    let splitStarted = false;
    let done = false;
    let prevTip = null;
    // Sound cues on the timeline. A cue only plays if we reached it in real
    // time (not by skipping past it, or by turning sound on later).
    const cues = [
      [T.emerge[0], () => sfx.emerge()],
      [T.draw[0], () => sfx.draw(T.draw[1] - T.draw[0])],
      [T.charge[0], () => sfx.charge(T.release - T.charge[0])],
      [T.release, () => sfx.release()],
      [T.flight[0], () => sfx.slowmo(T.flight[1] - T.flight[0])],
      [T.hold[0], () => sfx.crack()],
      [T.split[0], () => sfx.split()],
      [T.split[1] - 0.45, () => sfx.reveal()],
    ].map(([at, play]) => ({ at, play, done: false }));
    const probeTimes = [];
    let probed = false;
    let wt = 0;
    let trailCarry = 0;
    let ringClock = 0;
    const rings = [];

    const finish = () => {
      if (done) return;
      done = true;
      sessionStorage.setItem('intro-seen', '1');
      onDone?.();
    };

    skipRef.current = () => {
      const t = (performance.now() - start) / 1000;
      if (t < T.hold[0]) start = performance.now() - T.hold[0] * 1000;
    };

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const t = (now - start) / 1000;
      const rawMs = now - last;
      const dt = Math.min(0.05, rawMs / 1000);
      last = now;

      for (const c of cues) {
        if (!c.done && t >= c.at) {
          c.done = true;
          if (t - c.at < 0.3) c.play();
        }
      }

      // Too slow to play smoothly here: switch to the simple site.
      // Skips the first 0.4s (canvases and audio warming up) and judges
      // by the typical frame, not the average, so one hitch doesn't count.
      if (!probed) {
        if (t >= 0.4) probeTimes.push(rawMs);
        if (t >= 2) {
          probed = true;
          const fps = typicalFps(probeTimes);
          if (document.visibilityState === 'visible' && fps < 20) {
            cancelAnimationFrame(raf);
            sessionStorage.setItem('intro-seen', '1');
            downgradeToLite(`intro ran at ${fps.toFixed(0)} fps`);
            return;
          }
        }
      }

      if (t >= T.split[0]) {
        if (!splitStarted) {
          splitStarted = true;
          [halfA, halfB].forEach((h) => {
            const hc = h.getContext('2d');
            hc.drawImage(view, 0, 0);
            h.style.display = 'block';
          });
          halfA.style.clipPath = clip(polyA);
          halfB.style.clipPath = clip(polyB);
          view.style.display = 'none';
          root.classList.add('is-split');
          particles.length = 0;
          for (let k = 0; k < (mobile ? 260 : 520); k += 1) {
            const s = Math.random() * L;
            const base = add(E0, aim, s);
            const side = Math.random() < 0.5 ? 1 : -1;
            const sp = 60 + Math.random() * 380;
            spawn(base.x, base.y, perp.x * side * sp + aim.x * (Math.random() - 0.5) * 140, perp.y * side * sp + aim.y * (Math.random() - 0.5) * 140, 0.6 + Math.random() * 1.1, {
              drag: 1.6,
              grav: 140,
            });
          }
        }
        const p = seg(t, T.split);
        const d = 4 + p * 30 + Math.pow(p, 2.4) * Math.max(W, H) * 0.95;
        halfA.style.transform = `translate(${nA.x * d - aim.x * p * 40}px, ${nA.y * d - aim.y * p * 40}px) rotate(${-7 * p * p}deg)`;
        halfB.style.transform = `translate(${-nA.x * d + aim.x * p * 60}px, ${-nA.y * d + aim.y * p * 60}px) rotate(${9 * p * p}deg)`;
        fctx.setTransform(1, 0, 0, 1, 0, 0);
        fctx.clearRect(0, 0, PW, PH);
        fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        stepParticles(fctx, dt);
        if (t >= T.split[1]) {
          cancelAnimationFrame(raf);
          finish();
        }
        return;
      }

      // world clock (slows during the arrow's flight)
      const fx01 = seg(t, T.flight);
      const inFlight = t >= T.flight[0] && t < T.flight[1];
      const slow = inFlight ? slowAt(fx01) : 1;
      const wdt = dt * slow;
      wt += wdt;
      const flightTip = lerpP(tip0, add(E1, aim, 0.6 * u), warp(fx01));

      // shake + slow-motion camera push toward the arrow
      const shake = 7 * decay(t - T.release, 0.3) + 13 * decay(t - T.hold[0], 0.45);
      const sx = (Math.random() - 0.5) * 2 * shake;
      const sy = (Math.random() - 0.5) * 2 * shake;
      const zoom = inFlight ? 1 + 0.16 * Math.pow(Math.sin(Math.PI * fx01), 2) : 1;
      const zx = flightTip.x * (1 - zoom);
      const zy = flightTip.y * (1 - zoom);
      ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, dpr * (sx + zx), dpr * (sy + zy));

      // background, light, dust
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#05050b';
      ctx.fillRect(-20, -20, W + 40, H + 40);
      const em = easeOut(seg(t, T.emerge));
      ctx.globalCompositeOperation = 'lighter';
      rays.forEach((r) => {
        const a = r.ang + Math.sin(wt * 0.35 + r.ph) * rad(2);
        const len = H * 1.8;
        const grad = ctx.createLinearGradient(rayO.x, rayO.y, rayO.x + Math.cos(a) * len, rayO.y + Math.sin(a) * len);
        const col = r.warm ? '255,200,150' : '150,160,255';
        grad.addColorStop(0, `rgba(${col},${r.a * em})`);
        grad.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(rayO.x, rayO.y);
        ctx.lineTo(rayO.x + Math.cos(a - r.w) * len, rayO.y + Math.sin(a - r.w) * len);
        ctx.lineTo(rayO.x + Math.cos(a + r.w) * len, rayO.y + Math.sin(a + r.w) * len);
        ctx.fill();
      });
      const glow = (x, y, r, col, a) => {
        const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, `rgba(${col},${a})`);
        gr.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = gr;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      };
      const back = P(-0.1, -0.6);
      glow(back.x, back.y, 0.75 * u, '52,52,255', 0.22 * em);
      glow(Hc.x, Hc.y, 0.3 * u, '255,217,160', 0.12 * em);
      dust.forEach((m) => {
        m.y -= m.v * wdt;
        m.x += Math.sin(wt * 0.6 + m.ph) * 6 * wdt;
        if (m.y < -4) {
          m.y = H + 4;
          m.x = Math.random() * W;
        }
        ctx.fillStyle = `rgba(255,236,210,${m.a * (0.3 + 0.7 * em)})`;
        ctx.fillRect(m.x, m.y, m.s, m.s);
      });

      // charge
      const cp = t < T.release ? seg(t, T.charge) : 0;
      const energyAfter = decay(t - T.release, 0.4);
      const energy = t < T.release ? Math.pow(cp, 1.4) : energyAfter;
      ctx.globalCompositeOperation = 'source-over';

      const tipNow = (() => {
        // computed inside renderAngel via drawFigure; recompute cheaply here for glow placement
        if (t >= T.release) return tip0;
        const dp = easeInOut(seg(t, T.draw));
        return add(lerpP(bowGeom(dp).mid, anchor, dp), aim, ARROW);
      })();

      renderAngel(t, wt, tipNow, energy);

      ctx.globalCompositeOperation = 'lighter';
      if (cp > 0) {
        glow(tipNow.x, tipNow.y, 20 + 110 * Math.pow(cp, 1.5), '255,106,43', 0.6 * cp);
        glow(tipNow.x, tipNow.y, 8 + 22 * cp, '255,255,255', 0.8 * cp);
        const spawnN = Math.random() < cp * 6 * dt * 60 ? 2 : 0;
        for (let k = 0; k < spawnN; k += 1) {
          motes.push({ a: Math.random() * Math.PI * 2, r: 90 + Math.random() * 90, v: 120 + Math.random() * 120, ch: pick(GLYPHS) });
        }
      }
      ctx.font = '10px ui-monospace, Menlo, monospace';
      ctx.textBaseline = 'middle';
      for (let i = motes.length - 1; i >= 0; i -= 1) {
        const m = motes[i];
        m.r -= m.v * dt;
        m.a += 3.2 * dt;
        if (m.r < 5 || t >= T.release) {
          motes.splice(i, 1);
          continue;
        }
        ctx.fillStyle = m.r < 40 ? COL.white : COL.gold;
        ctx.globalAlpha = Math.min(1, m.r / 40);
        ctx.fillText(m.ch, tipNow.x + Math.cos(m.a) * m.r, tipNow.y + Math.sin(m.a) * m.r);
      }
      ctx.globalAlpha = 1;

      // release flash
      const rf = decay(t - T.release, 0.3);
      if (rf > 0) glow(B.x, B.y, 200, '255,240,220', 0.85 * rf);

      // arrow in flight + glyph trail
      if (t >= T.flight[0] && t < T.hold[0] + 0.05) {
        const pf = warp(seg(t, T.flight));
        const tip = flightTip;
        if (prevTip) {
          const dist = Math.hypot(tip.x - prevTip.x, tip.y - prevTip.y);
          trailCarry += dist / 6 + wdt * 40;
          const count = Math.min(70, trailCarry | 0);
          trailCarry -= count;
          for (let k = 0; k < count; k += 1) {
            const q = lerpP(prevTip, tip, k / count);
            const j = (Math.random() - 0.5) * 8;
            const follow = Math.random() < 0.35;
            const vAim = follow ? 150 + Math.random() * 380 : -(30 + Math.random() * 120);
            const vPerp = (Math.random() - 0.5) * 110;
            spawn(q.x + perp.x * j, q.y + perp.y * j, aim.x * vAim + perp.x * vPerp, aim.y * vAim + perp.y * vPerp, 0.45 + Math.random() * 0.8, {
              size: 10 + Math.random() * (8 + 10 * (1 - slow)),
            });
          }
        }
        prevTip = tip;

        // air ripples peeling off the arrowhead (visible in slow motion)
        ringClock += wdt;
        if (inFlight && slow < 0.6 && ringClock > 0.12) {
          ringClock = 0;
          rings.push({ x: tip.x, y: tip.y, age: 0 });
        }
        ctx.globalCompositeOperation = 'lighter';
        for (let i = rings.length - 1; i >= 0; i -= 1) {
          const r = rings[i];
          r.age += wdt;
          if (r.age > 0.9) {
            rings.splice(i, 1);
            continue;
          }
          const k = r.age / 0.9;
          ctx.save();
          ctx.translate(r.x, r.y);
          ctx.rotate(Math.atan2(aim.y, aim.x));
          ctx.beginPath();
          ctx.ellipse(-k * 30, 0, 6 + k * 40, 10 + k * 90, 0, -Math.PI / 2, Math.PI / 2);
          ctx.strokeStyle = `rgba(255,220,190,${0.35 * (1 - k)})`;
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.restore();
        }

        if (pf < 1) {
          const travelled = Math.hypot(tip.x - tip0.x, tip.y - tip0.y);
          const tail = add(tip, aim, -Math.min(travelled + ARROW, 420));
          const sg = ctx.createLinearGradient(tail.x, tail.y, tip.x, tip.y);
          sg.addColorStop(0, 'rgba(255,106,43,0)');
          sg.addColorStop(1, 'rgba(255,170,120,0.55)');
          ctx.strokeStyle = sg;
          ctx.lineWidth = 12;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tail.x, tail.y);
          ctx.lineTo(tip.x, tip.y);
          ctx.stroke();
          ctx.globalCompositeOperation = 'source-over';
          const shaft = add(tip, aim, -ARROW);
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(shaft.x, shaft.y);
          ctx.lineTo(tip.x, tip.y);
          ctx.stroke();
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          const h1 = add(add(tip, aim, -16), perp, 7);
          const h2 = add(add(tip, aim, -16), perp, -7);
          ctx.moveTo(tip.x + aim.x * 4, tip.y + aim.y * 4);
          ctx.lineTo(h1.x, h1.y);
          ctx.lineTo(h2.x, h2.y);
          ctx.fill();
          ctx.globalCompositeOperation = 'lighter';
          glow(tip.x, tip.y, 60, '255,200,160', 0.5);
        }
      }

      ctx.globalCompositeOperation = 'source-over';
      stepParticles(ctx, wdt);

      // crack: forward with the arrow, then back to the far edge during hold
      if (t >= T.flight[0]) {
        const tipS = sOf(flightTip);
        const hi = Math.min(L, Math.max(sStart, tipS));
        const lo = t < T.hold[0] ? sStart : sStart * (1 - easeOut(seg(t, [T.hold[0], T.hold[0] + 0.22])));
        const pulse = t >= T.hold[0] ? 0.8 + 0.2 * Math.sin(t * 40) : 1;
        drawCrack(ctx, lo, hi, pulse, t);
      }

      // hold flash
      const hf = decay(t - T.hold[0], 0.35);
      if (hf > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(255,235,215,${0.32 * hf})`;
        ctx.fillRect(-20, -20, W + 40, H + 40);
      }

      ctx.globalCompositeOperation = 'source-over';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, W, H);

      // letterbox bars slide in for the slow-motion shot
      const bars = inFlight ? Math.pow(Math.sin(Math.PI * fx01), 0.6) * H * 0.085 : 0;
      if (bars > 0.5) {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, W, bars);
        ctx.fillRect(0, H - bars, W, bars);
      }

      const flightCA = inFlight ? 2 + 4 * (1 - slow) : 0;
      const ca = (1.2 + 6 * decay(t - T.release, 0.4) + flightCA + 14 * decay(t - T.hold[0], 0.5)) * dpr;
      present(ca);
    };
    raf = requestAnimationFrame(frame);

    const onKey = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        skipRef.current();
      }
    };
    window.addEventListener('keydown', onKey);

    // The scene is laid out for the starting screen size; if the device
    // rotates or the window resizes, end the intro rather than distort it.
    const onResize = () => {
      if (Math.abs(window.innerWidth - W) > 40 || Math.abs(window.innerHeight - H) > 140) {
        cancelAnimationFrame(raf);
        finish();
      }
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      root.removeEventListener('wheel', block);
      root.removeEventListener('touchmove', block);
      html.style.overflow = prevOverflow;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="intro" ref={rootRef} data-theme="dark" data-lenis-prevent role="presentation">
      <canvas ref={viewRef} className="intro__view" aria-hidden="true" />
      <canvas ref={aRef} className="intro__half" aria-hidden="true" />
      <canvas ref={bRef} className="intro__half" aria-hidden="true" />
      <canvas ref={fxRef} className="intro__fx" aria-hidden="true" />
      <SoundToggle className="intro__sound" />
      <button className="tag intro__skip" onClick={() => skipRef.current()} tabIndex={-1} data-sfx="none">
        skip ↵
      </button>
    </div>
  );
}
