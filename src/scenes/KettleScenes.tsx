import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeStage } from '../three/ThreeStage';
import { Kettle } from '../three/Kettle';
import { Bubbles, Dust } from '../three/Bubbles';
import { SoundRings, GroundRing, HeatArrows, HeroBubble } from '../three/Accents';
import { Backdrop, Vignette, Flash } from '../components/Layers';
import { ramp, overshoot, idleBob } from '../lib/motion';
import { mark, loudAt } from '../lib/timing';
import type { CamKey3D } from '../lib/camera';
import type { SceneParams, SceneProps } from '../lib/types';
import { BUBBLE_COUNT, CAM0, HERO_COLLAPSE, WATER_H, bubbleOpts, hookEvents, heatEvents, collapseEvents, boilEvents } from '../events/kettleEvents';

// scene-local seconds; negative during the crossfade lead-in
const useT = (p: SceneParams) => { const f = useCurrentFrame(); const { fps } = useVideoConfig(); return f / fps - p.lead; };
const beats = (evs: { t: number; kind: string }[], kinds: string[]) => evs.filter((e) => kinds.includes(e.kind)).map((e) => e.t);

// Each scene exports `events` (pure, from src/events) so make-cues.ts can turn the animation into sound.
export const events = { hook: hookEvents, heat: heatEvents, collapse: collapseEvents, boil: boilEvents };

// ---- Scene 1 (lines 1-2): the loudest moment, then quieter ----
export const KettleHook: React.FC<SceneProps> = ({ params }) => {
  const t = useT(params);
  const m2 = mark(params.marks, 2, 2.9);
  const loud = loudAt(params.loud, t);
  const keys: CamKey3D[] = [
    CAM0,                                                                           // first key of the video
    { t: m2, pos: [-2.2, 2.0, 5.2], look: [0, 1.3, 0], fov: 28 },                 // push in on the peak
    { t: params.length, pos: [2.5, 2.6, 6.4], look: [0, 1.3, 0], fov: 32 },         // drift sideways as it quietens
  ];
  return (
    <AbsoluteFill>
      <Backdrop t={t} warm={0.2 + 0.5 * loud} />
      <ThreeStage keys={keys} t={t} drift={0.35} glow={0.3}>
        <GroundRing t={t} beats={[0.1, m2 - 0.05]} />
        <Kettle t={t} heatFront={0.8} hot={0.25} rattle={loud} arrive={overshoot(t, 0.05, 0.8)} element={0.6} />
        <SoundRings t={t} loud={loud} />
        <Dust t={t} />
      </ThreeStage>
      <Vignette />
      <Flash at={m2 - 0.05} t={t} strength={0.35} />
    </AbsoluteFill>
  );
};

// ---- Scene 2 (lines 3-5): heat at the bottom, steam bubbles form and rise ----
export const KettleHeat: React.FC<SceneProps> = ({ params }) => {
  const t = useT(params);
  const m1 = mark(params.marks, 1, 0), m2 = mark(params.marks, 2, 2.9), m3 = mark(params.marks, 3, 4.9);
  const keys: CamKey3D[] = [
    { t: 0, pos: [-3, 2.0, 6], look: [0, 1.0, 0], fov: 30 },
    { t: m2, pos: [0, 0.6, 4.2], look: [0, 0.6, 0], fov: 30 },                      // crane down to the heater
    { t: m3, pos: [2.5, 2.6, 5.2], look: [0, 1.6, 0], fov: 30 },                    // then up with the bubbles
    { t: params.length, pos: [0.5, 2.4, 5.5], look: [0, 1.6, 0], fov: 30 },
  ];
  const element = ramp(t, 0.2, 1.0);
  return (
    <AbsoluteFill>
      <Backdrop t={t} warm={0.35 + 0.3 * element} />
      <ThreeStage keys={keys} t={t} drift={0.3} glow={element}>
        <GroundRing t={t} beats={[0.4, m2 + 0.1]} />
        <Kettle t={t} heatFront={ramp(t, m1 + 0.2, m3)} hot={0} rattle={0.2} element={element} />
        <HeatArrows t={t} start={0.4} />
        <Bubbles t={t} opts={bubbleOpts.heat(params)} count={90} />
        <Dust t={t} seed="dust2" count={60} />
      </ThreeStage>
      <Vignette />
      <Flash at={m2 + 0.1} t={t} strength={0.3} />
    </AbsoluteFill>
  );
};

// ---- Scene 3 (lines 6-8): cooler water collapses the bubble: click, then millions of clicks = hiss ----
export const KettleCollapse: React.FC<SceneProps> = ({ params }) => {
  const t = useT(params);
  const m2 = mark(params.marks, 2, 3.3), m3 = mark(params.marks, 3, 7.5);
  const hero = m2 + HERO_COLLAPSE;
  const loud = loudAt(params.loud, t);
  const keys: CamKey3D[] = [
    { t: 0, pos: [3.5, 2.2, 5.5], look: [0, 1.3, 0], fov: 32 },
    { t: m2 - 0.1, pos: [0.9, 1.7, 2.7], look: [0.25, 1.55, 0.55], fov: 22 },       // cut-away: zoom into one bubble
    { t: hero + 0.5, pos: [0.7, 1.8, 3.0], look: [0.25, 1.55, 0.55], fov: 22 },
    { t: m3 + 0.4, pos: [-3, 3.2, 7.5], look: [0, 1.2, 0], fov: 36 },               // pull back for the hiss
    { t: params.length, pos: [-1, 2.5, 6.5], look: [0, 1.2, 0], fov: 34 },
  ];
  return (
    <AbsoluteFill>
      <Backdrop t={t} warm={0.45 + 0.3 * loud} />
      <ThreeStage keys={keys} t={t} drift={0.2} glow={0.5}>
        <GroundRing t={t} beats={[hero, m3 + 0.2]} />
        <Kettle t={t} heatFront={1} hot={0} rattle={loud * 0.7} element={0.8} />
        <Bubbles t={t} opts={bubbleOpts.collapse()} count={BUBBLE_COUNT} />
        <HeroBubble t={t} born={m2 - 0.2} collapseAt={hero} at={[0.25, 1.55, 0.55]} />
        {t > m3 && <SoundRings t={t} loud={loud} />}
        <Dust t={t} seed="dust3" count={50} />
      </ThreeStage>
      <Vignette />
      <Flash at={hero} t={t} />
    </AbsoluteFill>
  );
};

// ---- Scene 4 (lines 9-11): water is hot all through, bubbles reach the surface, noise fades ----
export const KettleBoil: React.FC<SceneProps> = ({ params }) => {
  const t = useT(params);
  const m1 = mark(params.marks, 1, 0), m2 = mark(params.marks, 2, 3.6), m3 = mark(params.marks, 3, 6.2);
  const loud = loudAt(params.loud, t);
  const hot = ramp(t, m1 + 0.2, m1 + 2.4);                                          // same ramp the bubbles use
  const keys: CamKey3D[] = [
    { t: 0, pos: [3, 2.4, 6.5], look: [0, 1.3, 0], fov: 32 },
    { t: m2, pos: [0.5, 3.4, 3.6], look: [0, 2.0, 0], fov: 26 },                    // look down on the surface
    { t: m3, pos: [-1.5, 2.6, 5.8], look: [0, 1.4, 0], fov: 30 },
    { ...CAM0, t: params.length },                                                  // loop back to the first frame
  ];
  return (
    <AbsoluteFill>
      <Backdrop t={t} warm={0.8 - 0.3 * ramp(t, m3, params.length)} />
      <ThreeStage keys={keys} t={t} drift={0.25} glow={0.8 * (1 - 0.5 * ramp(t, m3, params.length))}>
        <GroundRing t={t} beats={beats(boilEvents(params), ['swap'])} />
        <Kettle t={t} heatFront={1} hot={hot} rattle={loud * 0.5} element={0.9} />
        <Bubbles t={t} opts={bubbleOpts.boil(params)} count={BUBBLE_COUNT} />
        <SoundRings t={t} loud={loud} />
        <Dust t={t} seed="dust4" count={60} />
        <mesh position={[0, WATER_H + 0.02 + idleBob(t, 0.01, 1.3), 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.05, 40]} />
          <meshBasicMaterial color="#ffb070" transparent opacity={0.18 * hot} />
        </mesh>
      </ThreeStage>
      <Vignette />
      <Flash at={m1 + 0.2} t={t} strength={0.5} />
    </AbsoluteFill>
  );
};
