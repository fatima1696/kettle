export type Key = { t: number; v: number };
export type SceneParams = { marks: number[]; length: number; loud: Key[]; lead: number }; // lead = crossfade seconds before the scene's own t = 0
export type SceneProps = { params: SceneParams };
export type EvKind =
  | 'arrive' | 'whip' | 'pop' | 'count' | 'land' | 'reveal' | 'burst' | 'swap' | 'loop'
  | 'click' | 'bloop';
export type Ev = { t: number; kind: EvKind; gain?: number; i?: number };
export type Cue = { at: number; file: string; vol: number; rate?: number };
export type Plan = {
  meta: { id: string; fps: number; width: number; height: number; voiceFile?: string; bedFile?: string };
  scenes: { id: string; component: string; sentences: [number, number]; xf?: number; xfStyle?: 'fade' | 'whip' | 'wipe' | 'flash' }[];
  overlays: { type: 'pill' | 'counter'; sentence: number; offset: number; dur: number; x: number; y: number; text: string; to?: number }[];
  loudness: { sentence: number; v: number }[]; // sentence = index of its start; sentences.length = end of video
};
export type VideoData = Plan & { sentences: string[]; sentenceTimes: number[]; durationSec: number; sfx?: Cue[] };
