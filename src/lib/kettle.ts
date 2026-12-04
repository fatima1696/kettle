import { lerp, ramp, clamp01 } from './motion';
import { rand } from './rng';

// ---------- water temperature (drives the colour of the 8 slices) ----------
// heatFront: 0..1, how far the heat has spread up the kettle. hot: 0..1, how hot ALL the water is.
export const sliceTemp = (yNorm: number, heatFront: number, hot: number) => {
  const bottom = 1 - yNorm;                         // 1 at the bottom, 0 at the top
  const local = clamp01(heatFront * 1.4 - (1 - bottom) * 0.9) * (0.35 + 0.65 * bottom);
  return clamp01(Math.max(local, hot));
};
export const tempColor = (k: number): [number, number, number] => {
  // cool blue -> warm orange; returns 0..1 rgb
  const c = [0.16, 0.46, 0.82], h = [1.0, 0.45, 0.16];
  return [lerp(c[0], h[0], k), lerp(c[1], h[1], k), lerp(c[2], h[2], k)];
};

// ---------- closed-form bubbles ----------
export type BubbleOpts = {
  seed: string;
  start: number;            // first bubble may be born at/after this time
  life: number;             // seconds from birth at the bottom to the surface
  waterH: number;
  radius: number;           // bubbles spawn within this radius of the kettle axis
  hot: (tBirth: number) => number;   // 0 = cool water above, 1 = everything hot. Decided at birth, per cycle.
  size?: number;
  fade?: number;            // if set, every bubble quietly fades out at this fraction of its life (no sound)
};
export type Bubble = {
  x: number; y: number; z: number; s: number;
  outcome: 'collapse' | 'pop' | 'fade';
  tEvent: number;           // when this cycle's collapse or pop happens
  age: number;
};

const cyc = (i: number, o: BubbleOpts) => {
  const life = o.life * (0.8 + 0.4 * rand(`${o.seed}-${i}-l`));
  const t0 = o.start + rand(`${o.seed}-${i}-o`) * life;
  return { life, t0 };
};
const cycleOutcome = (i: number, k: number, tb: number, o: BubbleOpts) => {
  if (o.fade !== undefined) return { cf: o.fade, outcome: 'fade' as 'pop' | 'collapse' | 'fade' };
  const cool = 0.45 + 0.35 * rand(`${o.seed}-${i}-c${k}`);     // where in its life a bubble collapses when water is cool
  const cf = lerp(cool, 1, ramp(o.hot(tb), 0, 1));
  return { cf, outcome: (cf >= 0.999 ? 'pop' : 'collapse') as 'pop' | 'collapse' | 'fade' };
};

export const bubbleAt = (i: number, t: number, o: BubbleOpts): Bubble | null => {
  const { life, t0 } = cyc(i, o);
  if (t < t0) return null;
  const k = Math.floor((t - t0) / life);
  const tb = t0 + k * life;
  const age = (t - tb) / life;
  const { cf, outcome } = cycleOutcome(i, k, tb, o);
  const tEvent = tb + cf * life;
  const r = o.radius * Math.sqrt(rand(`${o.seed}-${i}-r`));
  const a = rand(`${o.seed}-${i}-a`) * Math.PI * 2;
  const wob = 0.03 * Math.sin(age * 18 + i);
  const size = (o.size ?? 1) * (0.05 + 0.05 * rand(`${o.seed}-${i}-s`));
  let s = 0;
  if (outcome === 'fade') {
    if (age > cf) return null;
    s = ramp(age, 0, 0.12) * (1 - ramp(age, cf - 0.18, cf));
  } else if (outcome === 'collapse') {
    if (age > cf) return null;
    s = ramp(age, 0, 0.12) * (1 - ramp(age, cf - 0.07, cf));    // shrinks fast, then gone in one instant
  } else {
    if (age > 1) return null;
    s = ramp(age, 0, 0.12) * (age < 0.94 ? 1 : 1 - ramp(age, 0.94, 1)) * (1 + 0.35 * ramp(age, 0.94, 1));
  }
  return {
    x: Math.cos(a) * r + wob, z: Math.sin(a) * r + wob,
    y: o.waterH * 0.04 + (o.waterH * 0.96) * age,
    s: s * size, outcome, tEvent, age,
  };
};

// every collapse/pop of bubble i inside [from, to]; same maths as the picture, so sound follows the animation
export const bubbleEvents = (i: number, from: number, to: number, o: BubbleOpts) => {
  const { life, t0 } = cyc(i, o);
  const out: { t: number; outcome: 'collapse' | 'pop' }[] = [];
  for (let k = Math.max(0, Math.floor((from - t0) / life)); t0 + k * life <= to; k++) {
    const tb = t0 + k * life;
    const { cf, outcome } = cycleOutcome(i, k, tb, o);
    const te = tb + cf * life;
    if (outcome !== 'fade' && te >= from && te <= to) out.push({ t: te, outcome: outcome as 'collapse' | 'pop' });
  }
  return out;
};

// event times whose interval slides from 1/rate0 to 1/rate1 across [a, b] (rattling that builds, or fades)
export const chirp = (a: number, b: number, rate0: number, rate1: number) => {
  const out: number[] = [];
  let t = a;
  while (t < b) {
    out.push(t);
    const rate = lerp(rate0, rate1, clamp01((t - a) / (b - a)));
    t += 1 / Math.max(0.1, rate);
  }
  return out;
};
