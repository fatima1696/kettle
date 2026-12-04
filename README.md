# Kettle video (Remotion + Three.js), 720x1280, ~31 s

Script: `script.txt` (11 lines). Four scenes:

| Scene | Lines | Picture |
|---|---|---|
| KettleHook | 1-2 | rattling cut-away kettle, sound rings, loud peak then quieter |
| KettleHeat | 3-5 | heater glows at the bottom, steam bubbles form and rise |
| KettleCollapse | 6-8 | close-up bubble shrinks and collapses (click), then millions of clicks = hiss |
| KettleBoil | 9-11 | water hot all through, bubbles reach the surface and pop quietly, noise fades |

A noise meter (right edge) follows `loudness` in `src/data/kettle.plan.json` for the whole video, and the same curve drives the hiss ambience.

## Run
    npm install
    npm run sfx        # synthesises public/sfx/*.wav and public/music/bed.mp3
    npm run script     # script.txt + plan -> src/data/kettle.json (first-guess timings)
    # add public/voice.mp3, then re-time sentenceTimes (Whisper) and re-run:
    npm run cues       # sound cues derived from the animation events
    npm test           # pure-logic tests + density audit (no browser)
    npm run dev        # Remotion Studio
    npm run test-render   # frames 0-150 first, then npm run render

`voice.mp3` is not included. Until it exists, remove `voiceFile` from the plan meta.
