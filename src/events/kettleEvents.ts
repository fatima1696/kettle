// PURE (no React/Remotion/Three): the scenes draw from these same numbers and make-cues.ts reads them,
// so sound is derived from the animation instead of typed in by hand.
import { bubbleEvents, chirp, type BubbleOpts } from '../lib/kettle';
import { ramp } from '../lib/motion';
import { mark } from '../lib/timing';
import type { Ev, SceneParams } from '../lib/types';
import type { CamKey3D } from '../lib/camera';

export const WATER_H = 2.0;
export const KETTLE_R = 1.1;
export const HERO_BUBBLES = 10;      // the bubbles whose collapses are also heard
export const BUBBLE_COUNT = 150;     // cap from guide section 17 (150 for the glow look)

// the video's first camera key; the closing scene returns to it
export const CAM0: CamKey3D = { t: 0, pos: [-5.5, 3.2, 7.5], look: [0, 1.1, 0], fov: 34 };

export const bubbleOpts = {
  heat: (p: SceneParams): BubbleOpts => ({ seed: 'heat', start: mark(p.marks, 2, 2.9), life: 3.4, waterH: WATER_H, radius: KETTLE_R * 0.8, hot: () => 0, fade: 0.8, size: 1.2 }),
  collapse: (): BubbleOpts => ({ seed: 'col', start: -3, life: 3.0, waterH: WATER_H, radius: KETTLE_R * 0.8, hot: () => 0, size: 1.3 }),
  boil: (p: SceneParams): BubbleOpts => {
    const m1 = mark(p.marks, 1, 0);
    return { seed: 'boil', start: -3, life: 3.0, waterH: WATER_H, radius: KETTLE_R * 0.8, hot: (tb) => ramp(tb, m1 + 0.2, m1 + 2.4), size: 1.3 };
  },
};

const heroEvents = (o: BubbleOpts, len: number, gain: number, n = HERO_BUBBLES): Ev[] => {
  const out: Ev[] = [];
  for (let i = 0; i < n; i++)
    for (const b of bubbleEvents(i, 0, len, o))
      out.push({ t: b.t, kind: b.outcome === 'collapse' ? 'click' : 'pop', gain: b.outcome === 'collapse' ? gain : gain * 0.5, i });
  return out;
};

export const HERO_COLLAPSE = 2.4;    // seconds after sentence 7 starts: the single close-up bubble collapses

export const hookEvents = (p: SceneParams): Ev[] => {
  const m2 = mark(p.marks, 2, 2.9);
  return [
    { t: 0.1, kind: 'arrive' },
    ...chirp(0.25, m2, 2.2, 6.5).map((t, i): Ev => ({ t, kind: 'click', gain: 0.5, i })),     // rattle builds to the peak
    { t: m2 - 0.05, kind: 'land' },                                                           // the loudest moment
    ...chirp(m2 + 0.3, p.length, 3.5, 1.6).map((t, i): Ev => ({ t, kind: 'click', gain: 0.35, i })), // then it quietens
    { t: p.length - 0.3, kind: 'whip' },
  ];
};

export const heatEvents = (p: SceneParams): Ev[] => {
  const m2 = mark(p.marks, 2, 2.9), m3 = mark(p.marks, 3, 4.9);
  return [
    { t: 0.12, kind: 'arrive' },
    { t: 0.4, kind: 'swap' },                                                                  // heat comes on at the bottom
    ...chirp(0.6, m2, 1.6, 3.2).map((t, i): Ev => ({ t, kind: 'pop', gain: 0.8, i })),
    { t: m2 + 0.1, kind: 'burst' },                                                            // first steam bubble
    ...chirp(m2 + 0.3, m3, 3, 5).map((t, i): Ev => ({ t, kind: 'bloop', i })),
    { t: m3 - 0.05, kind: 'whip' },
    ...chirp(m3 + 0.2, p.length - 0.5, 3, 2).map((t, i): Ev => ({ t, kind: 'bloop', gain: 0.8, i })),
    { t: p.length - 0.3, kind: 'whip' },
  ];
};

export const collapseEvents = (p: SceneParams): Ev[] => {
  const m1 = mark(p.marks, 1, 0), m2 = mark(p.marks, 2, 3.3), m3 = mark(p.marks, 3, 7.5);
  const hero = m2 + HERO_COLLAPSE;
  return [
    { t: 0.12, kind: 'arrive' },
    { t: m1 + 0.6, kind: 'swap' },                                                             // steam -> liquid
    ...heroEvents(bubbleOpts.collapse(), p.length, 0.7).filter((e) => e.t < m3 + 0.3),         // small clicks all around
    { t: m2 - 0.1, kind: 'whip' },                                                             // push in to the close-up bubble
    ...chirp(m2 + 0.35, hero - 0.15, 2.2, 6).map((t, i): Ev => ({ t, kind: 'bloop', gain: 0.6, i })), // the close-up bubble shrinks
    { t: hero - 0.05, kind: 'burst' },
    { t: hero, kind: 'click', gain: 1.8 },                                                     // THE click
    { t: m3 - 0.1, kind: 'whip' },                                                             // pull back out
    { t: m3 + 0.2, kind: 'reveal' },
    ...chirp(m3 + 0.3, p.length - 0.2, 5, 8).map((t, i): Ev => ({ t, kind: 'click', gain: 0.8, i })), // millions of clicks
    { t: p.length - 0.3, kind: 'land' },
  ];
};

export const boilEvents = (p: SceneParams): Ev[] => {
  const m1 = mark(p.marks, 1, 0), m2 = mark(p.marks, 2, 3.6), m3 = mark(p.marks, 3, 6.2);
  return [
    { t: 0.12, kind: 'arrive' },
    { t: m1 + 0.2, kind: 'swap' },                                                             // all the water is hot
    ...heroEvents(bubbleOpts.boil(p), p.length, 0.6, 24),
    { t: m2 - 0.1, kind: 'whip' },
    { t: m3, kind: 'swap' },
    { t: p.length - 0.5, kind: 'loop' },
  ];
};

export const sceneEvents: Record<string, (p: SceneParams) => Ev[]> = {
  hook: hookEvents, heat: heatEvents, collapse: collapseEvents, boil: boilEvents,
};
