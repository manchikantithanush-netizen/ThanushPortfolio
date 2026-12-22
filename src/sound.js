import { useSyncExternalStore } from 'react';

/*
 * 8-bit sound, synthesised with Web Audio: square and triangle oscillators
 * plus a noise channel, like an old console. No audio files.
 *
 * Browsers only allow sound after the visitor interacts, so it starts off
 * and is turned on with the Sound toggle; the choice is remembered.
 * Every effect is a no-op while sound is off.
 */

const KEY = 'sound';
let enabled = typeof window !== 'undefined' && localStorage.getItem(KEY) === 'on';
let ctx = null;
let master = null;
let noiseBuf = null;
const listeners = new Set();

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.16;
  // a gentle low-pass keeps raw square waves from being harsh
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 6500;
  // (separate connect calls: older Safari's connect() doesn't chain)
  master.connect(lp);
  lp.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
  return ctx;
}

const live = () => enabled && ctx && ctx.state === 'running';

// ---------- primitives ----------
function tone(freq, dur, { type = 'square', vol = 0.5, to, delay = 0, attack = 0.004, vib, detune = 0, dest } = {}) {
  if (!live()) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.detune.value = detune;
  o.frequency.setValueAtTime(freq, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
  // vibrato: { rate (Hz), depth (Hz), grow (true = starts at 0 and deepens) }
  if (vib) {
    const lfo = ctx.createOscillator();
    const lg = ctx.createGain();
    lfo.frequency.value = vib.rate;
    lg.gain.setValueAtTime(vib.grow ? 0 : vib.depth, t0);
    if (vib.grow) lg.gain.linearRampToValueAtTime(vib.depth, t0 + dur);
    lfo.connect(lg);
    lg.connect(o.frequency);
    lfo.start(t0);
    lfo.stop(t0 + dur + 0.02);
  }
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g);
  g.connect(dest || master);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function noise(dur, { vol = 0.4, freq = 2000, to, q = 0.8, delay = 0, type = 'bandpass', attack = 0.005, dest } = {}) {
  if (!live()) return;
  const t0 = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t0);
  if (to) f.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f);
  f.connect(g);
  g.connect(dest || master);
  src.start(t0);
  src.stop(t0 + dur + 0.05);
}

const arp = (notes, step, opts = {}) =>
  notes.forEach((n, i) => tone(n, opts.len ?? step * 1.6, { ...opts, delay: (opts.delay ?? 0) + i * step }));

// note helper: semitones from A4
const N = (s) => 440 * Math.pow(2, s / 12);

// throttling so hovers and decodes never pile up
const lastAt = {};
const throttle = (key, ms) => {
  const now = performance.now();
  if (lastAt[key] && now - lastAt[key] < ms) return false;
  lastAt[key] = now;
  return true;
};

// ---------- effects ----------
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19];
const rnd = (a) => a[(Math.random() * a.length) | 0];
const jitter = (n) => (Math.random() * 2 - 1) * n;

// Each section the arrow lands in gets its own little motif.
const MOTIFS = [
  [0, 4, 7, 12],
  [0, 7, 12, 16, 19],
  [12, 7, 3, 7, 15],
  [0, 5, 9, 12, 17],
];

export const sfx = {
  hover: () => throttle('hover', 70) && tone(N(19 + rnd(PENTA)), 0.03, { vol: 0.1 }),
  click: () => throttle('click', 60) && tone(N(14 + rnd([0, 2, 4])), 0.05, { vol: 0.24, to: N(21) }),
  open: () => arp([N(7), N(11), N(14)], 0.04, { vol: 0.2 }),
  close: () => arp([N(14), N(11), N(7)], 0.04, { vol: 0.18 }),
  copy: () => arp([N(23), N(28)], 0.07, { vol: 0.25, len: 0.16 }), // coin
  decode: () => {
    if (!throttle('decode', 140)) return;
    for (let i = 0; i < 6; i += 1) tone(N(24 + ((Math.random() * 12) | 0)), 0.025, { vol: 0.07, delay: i * 0.045 });
  },
  toggleOn: () => arp([N(0), N(4), N(7), N(12)], 0.06, { vol: 0.22 }),

  // ---- the arrow on the site ----
  launch: () => {
    if (!throttle('launch', 400)) return;
    const r = jitter(2);
    tone(N(28 + r), 0.18, { vol: 0.22, to: N(4 + r) });
    tone(N(35 + r), 0.12, { vol: 0.08, to: N(16 + r), delay: 0.02 });
    noise(0.35, { vol: 0.2, freq: 900, to: 5000, q: 1.2 });
  },
  land: (scene) => {
    if (!throttle('land', 600)) return;
    tone(120, 0.25, { type: 'triangle', vol: 0.45, to: 45 });
    noise(0.12, { vol: 0.35, freq: 1500, to: 400, type: 'lowpass' });
    const m = MOTIFS[scene % MOTIFS.length];
    arp(m.map((n) => N(n + 7)), 0.075, { vol: 0.14, delay: 0.12, len: 0.12 });
    arp(m.map((n) => N(n - 5)), 0.075, { type: 'triangle', vol: 0.12, delay: 0.12, len: 0.14 });
  },
  sparkle: () => throttle('sparkle', 110) && tone(N(31 + rnd(PENTA)), 0.04, { vol: 0.05, type: Math.random() < 0.5 ? 'square' : 'triangle' }),

  // ---- intro ----
  emerge: () => {
    tone(N(-33), 2.4, { type: 'triangle', vol: 0.35, attack: 0.6 });
    tone(N(-21), 2.4, { type: 'triangle', vol: 0.12, attack: 0.9, vib: { rate: 4, depth: 2 } });
    arp([N(0), N(7), N(12), N(16), N(19), N(24)], 0.18, { type: 'triangle', vol: 0.12, len: 0.5, delay: 0.3 });
  },
  draw: (dur) => {
    tone(N(-17), dur, { vol: 0.06, to: N(-5), attack: 0.3 });
    // wood creak: a few low, slightly random clicks while the bow bends
    for (let i = 0; i < 5; i += 1) noise(0.05, { vol: 0.12, freq: 300 + Math.random() * 300, q: 6, delay: 0.2 + i * (dur / 6) + jitter(0.05) });
  },
  charge: (dur) => {
    // 1. arpeggio that climbs and speeds up
    let t = 0;
    let i = 0;
    while (t < dur - 0.08) {
      const k = t / dur;
      const step = 0.1 - 0.068 * k;
      const note = -10 + Math.floor(k * 30) + [0, 4, 7][i % 3];
      tone(N(note), step * 1.3, { vol: 0.04 + 0.11 * k, delay: t });
      t += step;
      i += 1;
    }
    // 2. power hum: two detuned squares rising, vibrato deepening
    tone(N(-26), dur, { vol: 0.09, to: N(-2), attack: dur * 0.8, vib: { rate: 9, depth: 14, grow: true } });
    tone(N(-26), dur, { vol: 0.07, to: N(-2), attack: dur * 0.8, detune: 14, vib: { rate: 11, depth: 10, grow: true } });
    // 3. crackling energy
    noise(dur, { vol: 0.12, freq: 1200, to: 7000, q: 3, attack: dur * 0.85 });
    // 4. "fully charged" ping
    arp([N(24), N(31), N(36)], 0.05, { vol: 0.16, delay: dur - 0.16, len: 0.1 });
  },
  release: () => {
    const r = jitter(1.5);
    noise(0.05, { vol: 0.75, freq: 6000, type: 'highpass', q: 0.4 }); // string snap
    tone(N(3 + r), 0.5, { type: 'triangle', vol: 0.45, to: N(-30), vib: { rate: 18, depth: 25 } }); // bow twang
    tone(N(31 + r), 0.24, { vol: 0.28, to: N(-5) }); // pew
    tone(N(31 + r), 0.24, { vol: 0.14, to: N(-5), detune: 22, delay: 0.012 });
    tone(110, 0.4, { type: 'triangle', vol: 0.6, to: 36 }); // sub thump
    noise(0.55, { vol: 0.3, freq: 500, to: 5500, q: 1, delay: 0.03 }); // air rush
  },
  slowmo: (dur) => {
    noise(dur, { vol: 0.1, freq: 240, to: 900, q: 2.5, attack: 0.4 });
    tone(N(-36), dur, { type: 'triangle', vol: 0.2, to: N(-40), attack: 0.5 });
    // the shot, stretched out
    tone(N(19), dur * 0.85, { vol: 0.05, to: N(-12), attack: 0.3, vib: { rate: 3, depth: 6 } });
    // slow heartbeat
    for (let b = 0.35; b < dur - 0.4; b += 0.8) {
      tone(70, 0.18, { type: 'triangle', vol: 0.4, to: 40, delay: b });
      tone(62, 0.16, { type: 'triangle', vol: 0.28, to: 38, delay: b + 0.2 });
    }
    // glyphs ticking past in slow time
    for (let k = 0; k < 10; k += 1) tone(N(26 + rnd(PENTA)), 0.06, { vol: 0.035, type: 'triangle', delay: 0.3 + Math.random() * (dur - 0.6) });
  },
  crack: () => {
    noise(0.55, { vol: 0.6, freq: 1800, to: 280, type: 'lowpass', q: 0.5 });
    tone(N(-24), 0.6, { type: 'triangle', vol: 0.5, to: N(-45) });
    for (let k = 0; k < 9; k += 1) tone(N(30 + ((Math.random() * 14) | 0)), 0.03, { vol: 0.1, delay: k * 0.03 + Math.random() * 0.03 }); // shards
  },
  split: () => {
    arp([N(24), N(19), N(15), N(12), N(7), N(3), N(0)], 0.05, { vol: 0.12 });
    noise(1.0, { vol: 0.18, freq: 5000, to: 400, q: 0.7, delay: 0.05 });
  },
  // "data corrupted": a falling noise smear, garbled blips, a low error buzz
  corrupt: () => {
    noise(0.3, { vol: 0.28, freq: 3200, to: 260, q: 2.5 });
    for (let i = 0; i < 6; i += 1) {
      tone(N(24 - i * 4 + rnd([0, 1, 6])), 0.035, { delay: 0.03 + i * 0.045, vol: 0.16, detune: rnd([-40, 0, 40]) });
    }
    tone(N(-14), 0.32, { delay: 0.3, vol: 0.22, to: N(-22) });
    tone(N(-13), 0.32, { delay: 0.3, vol: 0.12, to: N(-21), detune: 25 });
  },
  reveal: () => arp([N(0), N(7), N(12), N(19)], 0.09, { type: 'triangle', vol: 0.25, len: 0.45 }),
};

// ---------- the arrow's continuous flight sound ----------
// A noise "air" channel and a stepped square "engine", both following the
// arrow: louder and brighter with scroll speed, pitch stepping up with its
// progress, panned to where it is on screen.
let fv = null;
function flightVoice() {
  if (fv) return fv;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = 1.4;
  const ng = ctx.createGain();
  ng.gain.value = 0;
  const osc = ctx.createOscillator();
  osc.type = 'square';
  const og = ctx.createGain();
  og.gain.value = 0;
  const out = ctx.createGain();
  const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  src.connect(bp);
  bp.connect(ng);
  ng.connect(out);
  osc.connect(og);
  og.connect(out);
  if (pan) {
    out.connect(pan);
    pan.connect(master);
  } else {
    out.connect(master);
  }
  src.start();
  osc.start();
  fv = { bp, ng, osc, og, pan };
  return fv;
}

export function flightSound(active, speed, x01, p) {
  if (!live()) {
    if (fv && ctx) {
      fv.ng.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
      fv.og.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    }
    return;
  }
  if (!active && !fv) return;
  const v = flightVoice();
  const t = ctx.currentTime;
  const s = Math.min(1, speed / 22);
  v.ng.gain.setTargetAtTime(active ? 0.008 + 0.34 * s : 0, t, active ? 0.04 : 0.12);
  v.bp.frequency.setTargetAtTime(350 + 2600 * s + 900 * p, t, 0.05);
  v.og.gain.setTargetAtTime(active ? 0.06 * s : 0, t, active ? 0.06 : 0.12);
  const step = Math.round(p * 12) * 2; // 8-bit stepping, whole tones
  v.osc.frequency.setTargetAtTime(N(-26 + step), t, 0.01);
  if (v.pan) v.pan.pan.setTargetAtTime(Math.max(-0.9, Math.min(0.9, x01 * 2 - 1)), t, 0.05);
}

// ---------- on/off ----------
export function isSoundOn() {
  return enabled;
}

export async function setSound(on) {
  enabled = on;
  localStorage.setItem(KEY, on ? 'on' : 'off');
  if (on) {
    ensure();
    if (ctx && ctx.state !== 'running') {
      try {
        await ctx.resume();
      } catch {
        /* blocked until the next interaction */
      }
    }
    sfx.toggleOn();
  }
  listeners.forEach((l) => l());
}

/**
 * If sound was left on last visit, the context still needs a gesture to
 * start: resume it on the first pointer or key press.
 */
export function primeOnFirstGesture() {
  if (typeof window === 'undefined') return;
  const go = () => {
    if (enabled) {
      ensure();
      ctx?.resume?.();
    }
    window.removeEventListener('pointerdown', go);
    window.removeEventListener('keydown', go);
  };
  window.addEventListener('pointerdown', go);
  window.addEventListener('keydown', go);
}

export function useSound() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => enabled,
    () => false
  );
}

// ---------- background soundtrack ----------
/*
 * A 4-bar chiptune loop in A minor (Am F C G) at 100 BPM, scheduled a
 * little ahead of time on the audio clock. The arrangement follows the
 * section on screen and changes on the next bar:
 *   0 hero    bass + gentle arpeggio
 *   1 work    + kick and hats, busier arpeggio
 *   2 about   slow, soft, half-time
 *   3 contact full drums, higher, more urgent
 */
const MUSIC_KEY = 'music';
let musicOn = typeof window === 'undefined' || localStorage.getItem(MUSIC_KEY) !== 'off';
const musicListeners = new Set();

const STEP = 60 / 100 / 4; // one 16th note
const CHORDS = [
  { bass: -24, tones: [0, 3, 7] }, // Am
  { bass: -28, tones: [-4, 0, 3] }, // F
  { bass: -21, tones: [3, 7, 10] }, // C
  { bass: -26, tones: [-2, 2, 5] }, // G
];
const ARR = [
  { bass: [0, 8], arpEvery: 2, arpOct: 12, arpVol: 0.05, arpType: 'square', kick: [], hat: false, snare: [] },
  { bass: [0, 3, 6, 8, 11, 14], arpEvery: 1, arpOct: 12, arpVol: 0.04, arpType: 'square', kick: [0, 8], hat: true, snare: [] },
  { bass: [0], arpEvery: 4, arpOct: 0, arpVol: 0.06, arpType: 'triangle', kick: [], hat: false, snare: [] },
  { bass: [0, 2, 3, 6, 8, 10, 11, 14], arpEvery: 1, arpOct: 24, arpVol: 0.03, arpType: 'square', kick: [0, 6, 8, 11], hat: true, snare: [4, 12] },
];

let mGain = null;
let timer = null;
let nextTime = 0;
let step = 0;
let section = 0;
let pending = 0;

function scheduleStep(t, st) {
  const bar = Math.floor(st / 16) % 4;
  const s16 = st % 16;
  if (s16 === 0) section = pending; // arrangement changes on the bar
  const a = ARR[section];
  const c = CHORDS[bar];
  const delay = Math.max(0, t - ctx.currentTime);
  const opt = (o) => ({ ...o, delay, dest: mGain });

  if (a.bass.includes(s16)) tone(N(c.bass), STEP * (a.bass.length <= 2 ? 6 : 1.6), opt({ type: 'triangle', vol: 0.32 }));
  if (s16 % a.arpEvery === 0) {
    const k = (s16 / a.arpEvery) | 0;
    const note = c.tones[k % 3] + a.arpOct + (k % 6 >= 3 ? 12 : 0);
    tone(N(note), STEP * 0.9, opt({ type: a.arpType, vol: a.arpVol }));
  }
  if (a.kick.includes(s16)) tone(150, 0.14, opt({ type: 'triangle', vol: 0.45, to: 45 }));
  if (a.hat && s16 % 2 === 1) noise(0.03, opt({ vol: 0.06, freq: 8000, type: 'highpass', q: 0.5 }));
  if (a.snare.includes(s16)) noise(0.1, opt({ vol: 0.14, freq: 1800, q: 0.9 }));
}

function tick() {
  if (!live() || document.hidden) {
    if (ctx) nextTime = ctx.currentTime + 0.05;
    return;
  }
  while (nextTime < ctx.currentTime + 0.12) {
    scheduleStep(nextTime, step);
    nextTime += STEP;
    step += 1;
  }
}

export const music = {
  start() {
    if (timer || !ctx) return;
    if (!mGain) {
      mGain = ctx.createGain();
      mGain.connect(master);
    }
    mGain.gain.cancelScheduledValues(ctx.currentTime);
    mGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    mGain.gain.exponentialRampToValueAtTime(0.55, ctx.currentTime + 2.5);
    step = 0;
    section = pending;
    nextTime = ctx.currentTime + 0.1;
    timer = setInterval(tick, 25);
  },
  stop() {
    if (!timer) return;
    clearInterval(timer);
    timer = null;
    if (mGain && ctx) {
      mGain.gain.cancelScheduledValues(ctx.currentTime);
      mGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.15);
    }
  },
  setSection(i) {
    pending = Math.max(0, Math.min(ARR.length - 1, i));
  },
  ready: () => live(),
};

export function setMusic(on) {
  musicOn = on;
  localStorage.setItem(MUSIC_KEY, on ? 'on' : 'off');
  musicListeners.forEach((l) => l());
}

export function useMusic() {
  return useSyncExternalStore(
    (cb) => {
      musicListeners.add(cb);
      return () => musicListeners.delete(cb);
    },
    () => musicOn,
    () => false
  );
}
