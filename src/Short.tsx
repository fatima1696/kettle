import React, { useMemo } from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from 'remotion';
import raw from './data/kettle.json';
import { resolveTimes } from './lib/timing';
import { ramp } from './lib/motion';
import type { VideoData } from './lib/types';
import { registry } from './scenes/registry';
import { Captions, Counter, Flash, Grain, LoudnessMeter, Pill, SoundTrack } from './components/Layers';

export const data = raw as unknown as VideoData;
export const DURATION_FRAMES = Math.ceil(data.durationSec * data.meta.fps);

// Crossfade styles vary scene to scene: whip, wipe, flash (never the same twice in a row).
const Transition: React.FC<{ style: string; xf: number; children: React.ReactNode }> = ({ style, xf, children }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = xf > 0 ? ramp(f / fps, 0, xf) : 1;
  let css: React.CSSProperties = {};
  if (style === 'whip') css = { opacity: Math.min(1, p * 2), transform: `translateX(${(1 - p) * 40}%)`, filter: `blur(${(1 - p) * 14}px)` };
  else if (style === 'wipe') css = { clipPath: `circle(${p * 150}% at 50% 55%)` };
  else css = { opacity: p };
  return (
    <AbsoluteFill style={css}>
      {children}
      {style === 'flash' && <Flash at={xf * 0.5} t={f / fps} strength={0.7} />}
    </AbsoluteFill>
  );
};

export const Short: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const R = useMemo(() => resolveTimes(data), []);
  return (
    <AbsoluteFill style={{ background: '#05070c' }}>
      {R.scenes.map((s) => {
        const Scene = registry[s.component];
        const from = Math.round((s.from - s.xf) * fps);
        return (
          <Sequence key={s.id} from={from} durationInFrames={Math.round(s.to * fps) - from}>
            <Transition style={s.xfStyle} xf={s.xf}><Scene params={s.params} /></Transition>
          </Sequence>
        );
      })}
      <Grain />
      <LoudnessMeter keys={R.loudGlobal} t={t} />
      {R.overlays.map((o, i) => {
        const local = t - o.from;
        if (local < 0 || local > o.dur) return null;
        return o.type === 'counter'
          ? <Counter key={i} to={o.to ?? 0} label={o.text} local={local} dur={o.dur} x={o.x} y={o.y} />
          : <Pill key={i} text={o.text} local={local} dur={o.dur} x={o.x} y={o.y} />;
      })}
      <Captions data={data} t={t} />
      <SoundTrack data={data} loudGlobal={R.loudGlobal} />
    </AbsoluteFill>
  );
};
