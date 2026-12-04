import React from 'react';
import { ramp, stagger, idleBob, pulse } from '../lib/motion';

// Expanding sound-wave rings around the kettle; strength follows the loudness curve.
export const SoundRings: React.FC<{ t: number; loud: number; y?: number }> = ({ t, loud, y = 1.2 }) => (
  <group position={[0, y, 0]}>
    {[0, 1, 2, 3].map((i) => {
      const ph = (t * 0.7 + i / 4) % 1;
      const r = 1.5 + ph * 2.6;
      return (
        <mesh key={i} scale={[r, r, r]} rotation={[0, 0, 0]}>
          <torusGeometry args={[1, 0.012 + 0.012 * loud, 6, 64]} />
          <meshBasicMaterial color="#ffd9a8" transparent opacity={Math.max(0, (1 - ph) * loud * 0.55)} />
        </mesh>
      );
    })}
  </group>
);

// Ground cue: a ring that pulses outward on a beat.
export const GroundRing: React.FC<{ t: number; beats: number[] }> = ({ t, beats }) => {
  let p = 0;
  for (const b of beats) p = Math.max(p, pulse(t, b, 0.7));
  const r = 1.6 + p * 1.4 + idleBob(t, 0.03, 0.5);
  return (
    <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[r, r, r]}>
      <ringGeometry args={[0.97, 1, 64]} />
      <meshBasicMaterial color="#6fa8ff" transparent opacity={0.25 + 0.45 * p} />
    </mesh>
  );
};

// Three arrows that rise under the kettle: "heat comes from below" (secondary props, staggered).
export const HeatArrows: React.FC<{ t: number; start: number }> = ({ t, start }) => (
  <group>
    {[-0.55, 0, 0.55].map((x, i) => {
      const s = stagger(t, start, i, 0.12, 0.6);
      return (
        <mesh key={i} position={[x, -0.45 + idleBob(t, 0.06, 1.1, i), 0.1]} scale={[s, s, s]}>
          <coneGeometry args={[0.16, 0.4, 12]} />
          <meshStandardMaterial color="#ff7a30" emissive="#ff5a1f" emissiveIntensity={0.9} />
        </mesh>
      );
    })}
  </group>
);

// Close-up hero bubble: grows, shrinks fast, vanishes at `collapseAt`, leaving a ring.
export const HeroBubble: React.FC<{ t: number; born: number; collapseAt: number; at: [number, number, number] }> = ({ t, born, collapseAt, at }) => {
  const grow = 0.34 * ramp(t, born, born + 0.7);
  const s = t >= collapseAt ? 0 : grow * (1 - ramp(t, collapseAt - 0.9, collapseAt) * 0.995);
  const ringP = ramp(t, collapseAt, collapseAt + 0.4);
  const rr = 0.15 + ringP * 0.9;
  return (
    <group position={at}>
      {s > 0.002 && (
        <mesh scale={[s, s, s]}>
          <sphereGeometry args={[1, 24, 24]} />
          <meshStandardMaterial color="#f4fbff" transparent opacity={0.85} emissive="#9fd6ff" emissiveIntensity={0.6} />
        </mesh>
      )}
      {t >= collapseAt && ringP < 1 && (
        <mesh scale={[rr, rr, rr]}>
          <torusGeometry args={[1, 0.02, 8, 48]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={(1 - ringP) * 0.9} />
        </mesh>
      )}
    </group>
  );
};
