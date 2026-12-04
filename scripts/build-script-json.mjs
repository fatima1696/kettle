// node scripts/build-script-json.mjs script.txt src/data/kettle.plan.json src/data/kettle.json
// First-guess sentence times (words / 3.05 per second + 0.3 s pause). retime.mjs replaces them with Whisper times.
import { readFileSync, writeFileSync } from 'node:fs';
const [, , scriptPath, planPath, outPath] = process.argv;
const sentences = readFileSync(scriptPath, 'utf8').split('\n').map((s) => s.trim()).filter(Boolean);
const plan = JSON.parse(readFileSync(planPath, 'utf8'));
let t = 0;
const sentenceTimes = sentences.map((s) => { const start = t; t += s.split(/\s+/).length / 3.05 + 0.3; return +start.toFixed(2); });
sentenceTimes.push(+t.toFixed(2));
writeFileSync(outPath, JSON.stringify({ ...plan, sentences, sentenceTimes, durationSec: +t.toFixed(2) }, null, 2));
console.log(`${sentences.length} sentences, ${t.toFixed(1)} s`);
