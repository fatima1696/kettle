import React from 'react';
import { Composition } from 'remotion';
import { Short, data, DURATION_FRAMES } from './Short';

export const Root: React.FC = () => (
  <Composition id="Kettle" component={Short} durationInFrames={DURATION_FRAMES} fps={data.meta.fps} width={data.meta.width} height={data.meta.height} />
);
