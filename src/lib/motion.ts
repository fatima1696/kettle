export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (x: number) => { const k = clamp01(x); return k * k * (3 - 2 * k); };
export const ramp = (t: number, a: number, b: number) => smooth((t - a) / (b - a));

// 0 -> 1 with a real overshoot (ease-out-back): peaks ~1.10 at amp 0.08, settles to exactly 1.
// (the guide's sine-damped formula is monotone and never exceeds 1, so it cannot overshoot)
export const overshoot = (t: number, start: number, dur = 0.8, amp = 0.08) => {
  const k = clamp01((t - start) / dur);
  if (k <= 0) return 0;
  if (k >= 1) return 1;
  const s = amp * 21;
  return 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2);
};
export const stagger = (t: number, start: number, i: number, gap = 0.09, dur = 0.7) =>
  overshoot(t, start + i * gap, dur);
export const idleBob = (t: number, amp = 0.05, hz = 0.7, phase = 0) =>
  amp * Math.sin((t + phase) * Math.PI * 2 * hz);
export const pulse = (t: number, at: number, dur = 0.35) => {
  const k = (t - at) / dur;
  return k < 0 || k > 1 ? 0 : Math.sin(k * Math.PI);
};
export const shake = (frame: number, startF: number, durF: number, amp: number, rnd: (s: string) => number) => {
  const k = (frame - startF) / durF;
  if (k < 0 || k > 1) return [0, 0] as const;
  const fall = (1 - k) * (1 - k);
  return [(rnd(`sx-${frame}`) - 0.5) * 2 * amp * fall, (rnd(`sy-${frame}`) - 0.5) * 2 * amp * fall] as const;
};
