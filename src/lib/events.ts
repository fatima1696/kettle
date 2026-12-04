import type { Ev, EvKind, Cue } from './types';

const DB = (db: number) => Math.pow(10, db / 20);
// kind -> [file base, level dB vs voice, lead seconds]
const TABLE: Record<EvKind, [string, number, number]> = {
  arrive: ['thud', -14, 0], whip: ['whoosh', -12, 0.12], pop: ['pop', -18, 0], count: ['tick', -22, 0],
  land: ['chime', -12, 0], reveal: ['riser', -10, 0.8], burst: ['sparkle', -14, 0], swap: ['swish', -16, 0],
  loop: ['rwhoosh', -12, 0.5], click: ['click', -17, 0], bloop: ['bloop', -18, 0],
};

export function eventsToCues(evs: Ev[], variants = 3): Cue[] {
  const sorted = [...evs].sort((a, b) => a.t - b.t);
  const kept: Ev[] = [];
  const lastOfKind: Partial<Record<EvKind, number>> = {};
  for (const e of sorted) {                                   // merge same-kind cues closer than 0.12 s
    const prev = lastOfKind[e.kind];
    if (prev !== undefined && e.t - prev < 0.12) continue;
    lastOfKind[e.kind] = e.t;
    kept.push(e);
  }
  const cues: Cue[] = kept.map((e, n) => {
    const [base, db, lead] = TABLE[e.kind];
    const idx = e.i ?? n;
    return {
      at: Math.max(0, e.t - lead), file: `sfx/${base}_${idx % variants}.wav`,
      vol: DB(db) * (e.gain ?? 1), rate: e.kind === 'pop' || e.kind === 'count' ? Math.pow(2, (idx % 7) / 12) : undefined,
    };
  });
  const base = (c: Cue) => c.file.replace(/_\d\.wav$/, '');
  cues.sort((a, b) => a.at - b.at);                           // different kinds closer than 0.12 s: delay the quieter one 0.05 s
  for (let i = 1; i < cues.length; i++) {
    if (cues[i].at - cues[i - 1].at < 0.12 && base(cues[i]) !== base(cues[i - 1])) {
      const q = cues[i].vol < cues[i - 1].vol ? cues[i] : cues[i - 1];
      q.at += 0.05;
    }
  }
  cues.sort((a, b) => a.at - b.at);
  const last: Record<string, number> = {};                    // final pass: the nudge may have re-created a same-kind clash
  return cues.filter((c) => {
    const k = base(c);
    if (last[k] !== undefined && c.at - last[k] < 0.12) return false;
    last[k] = c.at;
    return true;
  });
}

export function density(evs: Ev[], len: number) {
  const ts = [0, ...evs.map((e) => e.t).filter((t) => t >= 0 && t <= len).sort((a, b) => a - b), len];
  let longestGap = 0;
  for (let i = 1; i < ts.length; i++) longestGap = Math.max(longestGap, ts[i] - ts[i - 1]);
  return { longestGap, perSecond: evs.length / len };
}
