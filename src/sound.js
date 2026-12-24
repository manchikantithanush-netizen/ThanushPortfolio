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
function tone(freq, dur, { type = 'square', vol = 0.5, to, delay = 0, detune = 0 } = {}) {
  if (!live()) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  o.detune.value = detune;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g);
  g.connect(master);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function noise(dur, { vol = 0.4, freq = 2000, to, q = 0.8, delay = 0, type = 'bandpass', attack = 0.005 } = {}) {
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
  g.connect(master);
  src.start(t0);
  src.stop(t0 + dur + 0.05);
}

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
// Only the arrow makes sound: soft air swooshes. Every other cue is kept
// as a silent no-op so the components that call them don't need to know.
const jitter = (n) => (Math.random() * 2 - 1) * n;
const silent = () => {};

export const sfx = {
  // UI and intro cues that used to beep: silent now
  hover: silent,
  click: silent,
  open: silent,
  close: silent,
  copy: silent,
  decode: silent,
  toggleOn: silent,
  land: silent,
  sparkle: silent,
  emerge: silent,
  draw: silent,
  charge: silent,
  crack: silent,
  split: silent,
  reveal: silent,

  // Prepable's "data corrupted": a falling static smear, garbled blips
  // and a low two-tone error buzz
  corrupt: () => {
    noise(0.3, { vol: 0.26, freq: 3200, to: 260, q: 2.5 });
    for (let i = 0; i < 6; i += 1) {
      tone(N(24 - i * 4 + [0, 1, 6][(Math.random() * 3) | 0]), 0.035, { delay: 0.03 + i * 0.045, vol: 0.14, detune: jitter(40) });
    }
    tone(N(-14), 0.32, { delay: 0.3, vol: 0.2, to: N(-22) });
    tone(N(-13), 0.32, { delay: 0.3, vol: 0.1, to: N(-21), detune: 25 });
  },

  // the scroll arrow appearing: a rising whoosh
  launch: () => {
    if (!throttle('launch', 400)) return;
    noise(0.4, { vol: 0.2, freq: 700 + jitter(100), to: 4800, q: 1.1 });
  },
  // the intro arrow leaving the bow: a sharp air rush
  release: () => {
    noise(0.06, { vol: 0.35, freq: 5000, type: 'highpass', q: 0.4 });
    noise(0.6, { vol: 0.32, freq: 500, to: 5500, q: 1, delay: 0.02 });
  },
  // the same arrow in slow motion: a low, stretched whoosh
  slowmo: (dur) => {
    noise(dur, { vol: 0.12, freq: 240, to: 900, q: 2.5, attack: 0.4 });
  },
};

// ---------- the arrow's continuous flight sound ----------
// A noise "air" channel following the arrow: louder and brighter with
// scroll speed, panned to where it is on screen. (Its square "engine"
// voice is kept at zero.)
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
  v.og.gain.setTargetAtTime(0, t, 0.05);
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
