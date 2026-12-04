import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { overshoot, stagger, shake, ramp } from '../src/lib/motion';
import { rand } from '../src/lib/rng';
import { resolveTimes, loudAt } from '../src/lib/timing';
import { samplePath3D, type CamKey3D } from '../src/lib/camera';
import { bubbleAt, bubbleEvents, chirp, sliceTemp } from '../src/lib/kettle';
import { eventsToCues, density } from '../src/lib/events';
import { chunkSentence } from '../src/lib/captions';
import { bubbleOpts, sceneEvents, CAM0, BUBBLE_COUNT } from '../src/events/kettleEvents';
import type { VideoData } from '../src/lib/types';

const data: VideoData = JSON.parse(readFileSync(new URL('../src/data/kettle.json', import.meta.url), 'utf8'));
const ok = (n: string) => console.log('ok  ', n);

// --- motion helpers
{ let peak = 0; for (let k = 0; k <= 100; k++) peak = Math.max(peak, overshoot(k / 100, 0, 1)); assert(peak > 1.01 && peak < 1.13); assert.equal(overshoot(5, 0, 1), 1); assert.equal(overshoot(-1, 0, 1), 0); ok('overshoot peaks above 1 then settles to exactly 1'); }
{ const t = [0, 1, 2, 3].map((i) => stagger(0.3, 0, i)); for (let i = 1; i < t.length; i++) assert(t[i] <= t[i - 1] + 1e-9); ok('stagger offsets are monotonic'); }
{ assert.deepEqual(shake(10, 5, 8, 1, rand), shake(10, 5, 8, 1, rand)); assert.deepEqual(shake(99, 5, 8, 1, rand), [0, 0]); ok('shake deterministic and zero outside window'); }
assert.equal(rand('a'), rand('a')); assert.notEqual(rand('a'), rand('b')); ok('rand is stateless');

// --- sentence anchoring
const R = resolveTimes(data);
{ assert.equal(R.scenes.length, 4); for (let i = 1; i < R.scenes.length; i++) assert.equal(R.scenes[i].from, R.scenes[i - 1].to); assert.equal(R.scenes[3].to, data.sentenceTimes[11]); assert.equal(data.sentences.length, 11); ok('scenes tile the whole video'); }
{ const hook = R.scenes[0]; assert.equal(hook.params.marks[0], 0); assert(hook.params.marks[1] > 0); ok('marks are scene-local'); }

// --- the story: loudest just before it boils, then quieter, collapsing clicks make the hiss, then it fades
{ const g = R.loudGlobal; const peak = loudAt(g, data.sentenceTimes[1]); assert(peak > loudAt(g, data.sentenceTimes[0]) && peak > loudAt(g, data.sentenceTimes[2])); ok('line 1-2: loud peak, then quieter');
  assert(loudAt(g, data.sentenceTimes[7]) > loudAt(g, data.sentenceTimes[6]) && loudAt(g, data.sentenceTimes[7]) > loudAt(g, data.sentenceTimes[9])); ok('line 8: hiss is the second peak');
  assert(loudAt(g, data.sentenceTimes[11]) < 0.01 && loudAt(g, data.sentenceTimes[10]) > loudAt(g, data.sentenceTimes[11])); ok('line 11: noise fades to quiet'); }
{ assert(sliceTemp(0.1, 0.3, 0) > sliceTemp(0.9, 0.3, 0)); assert.equal(sliceTemp(0.1, 0, 1), 1); ok('heat starts at the bottom; hot water is hot everywhere'); }

// --- closed-form bubbles
{ const o = bubbleOpts.collapse();
  const a = bubbleAt(3, 5.123, o), b = bubbleAt(3, 5.123, o); assert.deepEqual(a, b); ok('bubble position identical when called twice with the same t');
  let collapses = 0, pops = 0; for (let i = 0; i < BUBBLE_COUNT; i++) for (const e of bubbleEvents(i, 0, 10, o)) e.outcome === 'collapse' ? collapses++ : pops++;
  assert(collapses > 100 && pops === 0); ok('cool water: every bubble collapses, none reach the surface'); }
{ const p = R.scenes[3].params; const o = bubbleOpts.boil(p); const m1 = p.marks[0];
  let earlyCol = 0, latePops = 0, lateCol = 0;
  for (let i = 0; i < BUBBLE_COUNT; i++) { for (const e of bubbleEvents(i, 0, 2.5, o)) if (e.outcome === 'collapse') earlyCol++; for (const e of bubbleEvents(i, m1 + 6, p.length, o)) e.outcome === 'pop' ? latePops++ : lateCol++; }
  assert(earlyCol > 20); assert.equal(lateCol, 0); assert(latePops > 20);
  ok(`line 9: water still cool at the start (${earlyCol} collapses), then hot: 0 collapses late`); ok(`line 10: once hot, ${latePops} bubbles reach the surface and pop`); }
{ const o = bubbleOpts.heat(R.scenes[1].params); let any = 0; for (let i = 0; i < 40; i++) any += bubbleEvents(i, 0, 8, o).length; assert.equal(any, 0); ok('scene 2 bubbles rise and fade silently'); }
{ const o = bubbleOpts.collapse(); // shrinks, then gone in one instant
  let checked = 0; for (let i = 0; i < 20; i++) for (const e of bubbleEvents(i, 4, 8, o)) { const before = bubbleAt(i, e.t - 0.25, o)!, at = bubbleAt(i, e.t - 0.02, o)!, after = bubbleAt(i, e.t + 0.05, o); assert(before.s > at.s); assert.equal(after && after.age > 0 && after.outcome === 'collapse' ? after.s : 0, 0); checked++; }
  assert(checked > 5); ok('a collapsing bubble shrinks, then is gone'); }
{ const c = chirp(0, 3, 2, 6); for (let i = 1; i < c.length; i++) assert(c[i] > c[i - 1]); assert(c[1] - c[0] > c[c.length - 1] - c[c.length - 2]); ok('chirp accelerates'); }

// --- camera
{ const keys: CamKey3D[] = [CAM0, { ...CAM0, t: 2, pos: [0, 2, 4] }]; const s0 = samplePath3D(keys, 0), s2 = samplePath3D(keys, 2); assert.deepEqual(s0.pos.map((v) => +v.toFixed(3)), [CAM0.pos[0], CAM0.pos[1], CAM0.pos[2]]); assert.equal(s2.pos[2], 4); ok('camera path hits every key'); }

// --- captions
{ const ch = chunkSentence(data.sentences[6], 0, 4.2); assert(ch.every((c) => c.text.split(' ').length <= 4)); assert.equal(ch[0].from, 0); assert(Math.abs(ch[ch.length - 1].to - 4.2) < 1e-9); ok('captions chunk to <= 4 words and cover the sentence'); }

// --- sound: no two same-kind cues closer than 0.12 s; density audit per scene
for (const s of R.scenes) {
  const evs = sceneEvents[s.id](s.params);
  const cues = eventsToCues(evs);
  const byFile: Record<string, number[]> = {};
  for (const c of cues) { const k = c.file.replace(/_\d\.wav$/, ''); (byFile[k] ??= []).push(c.at); }
  for (const k in byFile) for (let i = 1; i < byFile[k].length; i++) assert(byFile[k][i] - byFile[k][i - 1] >= 0.12 - 1e-9, `${s.id}/${k} cues too close`);
  const d = density(evs, s.params.length);
  console.log(`      ${s.id.padEnd(8)} len ${s.params.length.toFixed(2)}s  events ${evs.length}  cues ${cues.length}  longestGap ${d.longestGap.toFixed(2)}  perSecond ${d.perSecond.toFixed(2)}`);
  assert(d.longestGap <= 0.8, `${s.id} longestGap ${d.longestGap}`);
  assert(d.perSecond >= 0.7, `${s.id} perSecond ${d.perSecond}`);
  assert(evs.some((e) => e.t <= 1), `${s.id} needs a cue in its first second`);
  ok(`${s.id}: density audit passes`);
}
console.log('\nALL SELFTESTS PASSED');
