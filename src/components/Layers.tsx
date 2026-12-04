import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { lerp, overshoot, ramp, idleBob } from '../lib/motion';
import { loudAt } from '../lib/timing';
import { chunkSentence } from '../lib/captions';
import { rand } from '../lib/rng';
import type { Key, VideoData } from '../lib/types';

export const Backdrop: React.FC<{ t: number; warm: number }> = ({ t, warm }) => {
  const h = lerp(215, 18, warm) + Math.sin(t * 0.3) * 6;                 // slow hue drift
  return <AbsoluteFill style={{ background: `radial-gradient(circle at ${50 + Math.sin(t * 0.4) * 6}% 42%, hsl(${h} 45% 24%), hsl(${h + 20} 50% 7%) 75%)` }} />;
};

export const Vignette: React.FC = () => (
  <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.6) 100%)', pointerEvents: 'none' }} />
);

// Low, seeded film grain: a few hundred dots re-seeded per frame.
export const Grain: React.FC = () => {
  const f = useCurrentFrame();
  const dots = Array.from({ length: 160 }, (_, i) => (
    <div key={i} style={{ position: 'absolute', left: `${rand(`g${f}-${i}-x`) * 100}%`, top: `${rand(`g${f}-${i}-y`) * 100}%`, width: 2, height: 2, background: 'rgba(255,255,255,0.10)' }} />
  ));
  return <AbsoluteFill style={{ pointerEvents: 'none' }}>{dots}</AbsoluteFill>;
};

// 3-frame white pop on an impact beat
export const Flash: React.FC<{ at: number; t: number; strength?: number }> = ({ at, t, strength = 0.85 }) => {
  const k = (t - at) / 0.1;
  return k < 0 || k > 1 ? null : <AbsoluteFill style={{ background: '#fff', opacity: (1 - k) * strength, pointerEvents: 'none' }} />;
};

export const Pill: React.FC<{ text: string; local: number; dur: number; x: number; y: number }> = ({ text, local, dur, x, y }) => {
  const s = overshoot(local, 0, 0.35) * (1 - ramp(local, dur - 0.25, dur));
  return (
    <div style={{ position: 'absolute', left: `${x * 100}%`, top: `${y * 100}%`, transform: `translate(-50%,-50%) scale(${s})`, padding: '14px 30px', borderRadius: 999, background: '#ffd9a8', color: '#1b1208', fontFamily: 'Jost, Inter, sans-serif', fontWeight: 700, fontSize: 40, whiteSpace: 'nowrap' }}>
      {text}
    </div>
  );
};

// counts up with ease-out and lands with a punch; ends on a "2,000,000+" style readout
export const Counter: React.FC<{ to: number; label: string; local: number; dur: number; x: number; y: number }> = ({ to, label, local, dur, x, y }) => {
  const p = 1 - Math.pow(1 - Math.min(1, Math.max(0, local / (dur * 0.85))), 3);
  const n = Math.round(to * p);
  const punch = 1 + 0.12 * Math.max(0, 1 - Math.abs(local - dur * 0.85) / 0.2) * (local > dur * 0.8 ? 1 : 0);
  const s = overshoot(local, 0, 0.3) * punch * (1 - ramp(local, dur - 0.2, dur));
  return (
    <div style={{ position: 'absolute', left: `${x * 100}%`, top: `${y * 100}%`, transform: `translate(-50%,-50%) scale(${s})`, textAlign: 'center', fontFamily: 'Anton, Impact, sans-serif', color: '#fff' }}>
      <div style={{ fontSize: 104, lineHeight: 1 }}>{n.toLocaleString('en-US')}{p >= 1 ? '+' : ''}</div>
      <div style={{ fontSize: 38, letterSpacing: 6, color: '#ffd9a8', textTransform: 'uppercase' }}>{label}</div>
    </div>
  );
};

// The story in one picture: a noise meter that follows the loudness curve for the whole video.
export const LoudnessMeter: React.FC<{ keys: Key[]; t: number }> = ({ keys, t }) => {
  const v = Math.min(1, Math.max(0, loudAt(keys, t) + (loudAt(keys, t) > 0.02 ? idleBob(t, 0.025, 7) : 0)));
  const hot = v > 0.8;
  return (
    <div style={{ position: 'absolute', right: 36, top: '30%', width: 34, height: 380, borderRadius: 17, background: 'rgba(255,255,255,0.12)', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', bottom: 0, width: '100%', height: `${v * 100}%`, background: hot ? '#ff6a2a' : '#ffd9a8', borderRadius: 17 }} />
      <div style={{ position: 'absolute', top: -44, right: -4, fontFamily: 'Jost, Inter, sans-serif', fontWeight: 700, fontSize: 24, letterSpacing: 3, color: '#ffd9a8' }}>NOISE</div>
    </div>
  );
};

export const Captions: React.FC<{ data: VideoData; t: number }> = ({ data, t }) => {
  const chunks = data.sentences.flatMap((s, i) => chunkSentence(s, data.sentenceTimes[i], data.sentenceTimes[i + 1]));
  const c = chunks.find((x) => t >= x.from && t < x.to);
  if (!c) return null;
  const s = 1 + 0.08 * (1 - Math.min(1, (t - c.from) / 0.2)) * overshoot(t, c.from, 0.2);   // small pop as each chunk lands
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: '12%', textAlign: 'center', padding: '0 60px' }}>
      <span style={{ display: 'inline-block', transform: `scale(${s})`, fontFamily: 'Jost, Inter, sans-serif', fontWeight: 800, fontSize: 64, color: '#fff', textShadow: '0 4px 18px rgba(0,0,0,0.8)' }}>{c.text}</span>
    </div>
  );
};

export const SoundTrack: React.FC<{ data: VideoData; loudGlobal: Key[] }> = ({ data, loudGlobal }) => {
  const { fps, durationInFrames } = useVideoConfig();
  return (
    <>
      {data.meta.voiceFile && <Audio src={staticFile(data.meta.voiceFile)} />}
      {data.meta.bedFile && (
        <Audio src={staticFile(data.meta.bedFile)} loop loopVolumeCurveBehavior="extend"
          volume={(f: number) => 0.11 * Math.min(1, (durationInFrames - f) / fps)} />
      )}
      {/* ambience: the kettle's own noise, volume = the loudness curve (about -22 dB at the peak) */}
      <Audio src={staticFile('sfx/hiss.wav')} loop loopVolumeCurveBehavior="extend" volume={(f: number) => 0.08 * loudAt(loudGlobal, f / fps)} />
      {(data.sfx ?? []).map((c, i) => (
        <Sequence key={i} from={Math.round(c.at * fps)} durationInFrames={Math.round(2 * fps)}>
          <Audio src={staticFile(c.file)} volume={c.vol} playbackRate={c.rate ?? 1} />
        </Sequence>
      ))}
    </>
  );
};
