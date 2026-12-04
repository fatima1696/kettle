// npx tsx scripts/make-cues.ts src/data/kettle.json
// Sound is DERIVED from the animation: scene events + overlay events -> cues -> data.sfx. Re-run after every retime.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolveTimes } from '../src/lib/timing';
import { eventsToCues } from '../src/lib/events';
import { sceneEvents } from '../src/events/kettleEvents';
import type { Ev, VideoData } from '../src/lib/types';

const path = process.argv[2] ?? 'src/data/kettle.json';
const data: VideoData = JSON.parse(readFileSync(path, 'utf8'));
const R = resolveTimes(data);
const evs: Ev[] = [];
for (const s of R.scenes) for (const e of sceneEvents[s.id](s.params)) evs.push({ ...e, t: e.t + s.from });
let n = 0;
for (const o of R.overlays) {
  if (o.type === 'pill') evs.push({ t: o.from, kind: 'pop', i: n++ });
  else {                                              // counter: one tick per 4 frames while counting, then a chime when it lands
    const end = o.from + o.dur * 0.85;
    for (let t = o.from; t < end; t += 4 / data.meta.fps) evs.push({ t, kind: 'count', i: n++ });
    evs.push({ t: end, kind: 'land' });
  }
}
const cues = eventsToCues(evs);
cues.push({ at: 0, file: 'sfx/stinger_0.wav', vol: 0.3 });                                   // hook accent
cues.push({ at: Math.max(0, data.durationSec - 0.15), file: 'sfx/button_0.wav', vol: 0.3 });  // button on the final frame
cues.sort((a, b) => a.at - b.at);
data.sfx = cues.map((c) => ({ ...c, at: +c.at.toFixed(3), vol: +c.vol.toFixed(3) }));
writeFileSync(path, JSON.stringify(data, null, 2));
const perSec = cues.length / data.durationSec;
console.log(`${cues.length} cues over ${data.durationSec}s = ${perSec.toFixed(2)} per second (target >= 0.5)`);
if (perSec < 0.5) { console.error('too few cues'); process.exit(1); }
