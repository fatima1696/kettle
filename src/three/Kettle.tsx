import React from 'react';
import { KETTLE_R, WATER_H } from '../events/kettleEvents';
import { sliceTemp, tempColor } from '../lib/kettle';

const SLICES = 8;
const H = 2.45;
const rgb = (c: number[]) => `rgb(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)})`;

// Cut-away kettle: clear shell, 8 temperature-coloured water slices, glowing element at the bottom.
export const Kettle: React.FC<{ t: number; heatFront: number; hot: number; rattle?: number; arrive?: number; element?: number }> = ({
  t, heatFront, hot, rattle = 0, arrive = 1, element = 0,
}) => {
  const sh = WATER_H / SLICES;
  return (
    <group scale={[arrive, arrive, arrive]} rotation={[0, 0, rattle * 0.02 * Math.sin(t * 47)]} position={[0, rattle * 0.01 * Math.sin(t * 61), 0]}>
      <mesh position={[0, 0.04, 0]}><cylinderGeometry args={[KETTLE_R + 0.05, KETTLE_R + 0.1, 0.08, 40]} /><meshStandardMaterial color="#20242c" /></mesh>
      <mesh position={[0, 0.11, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[KETTLE_R * 0.55, 0.05, 10, 40]} />
        <meshStandardMaterial color="#ff5a1f" emissive="#ff4a10" emissiveIntensity={0.2 + element * 2.2} />
      </mesh>
      {Array.from({ length: SLICES }, (_, i) => {
        const yN = (i + 0.5) / SLICES;
        const k = sliceTemp(yN, heatFront, hot);
        return (
          <mesh key={i} position={[0, 0.08 + sh * (i + 0.5), 0]}>
            <cylinderGeometry args={[KETTLE_R * 0.96, KETTLE_R * 0.96, sh * 0.995, 36]} />
            <meshStandardMaterial color={rgb(tempColor(k))} transparent opacity={0.5} emissive={rgb(tempColor(k))} emissiveIntensity={0.15 + 0.25 * k} />
          </mesh>
        );
      })}
      <mesh position={[0, H / 2, 0]}><cylinderGeometry args={[KETTLE_R, KETTLE_R, H, 40, 1, true]} /><meshStandardMaterial color="#dfe8f5" transparent opacity={0.16} side={2} /></mesh>
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[KETTLE_R, 0.04, 8, 40]} /><meshStandardMaterial color="#c9d3e0" /></mesh>
      <mesh position={[KETTLE_R + 0.18, H * 0.5, 0]} rotation={[0, 0, -Math.PI / 2]}><torusGeometry args={[0.6, 0.07, 10, 24, Math.PI]} /><meshStandardMaterial color="#20242c" /></mesh>
      <mesh position={[-KETTLE_R - 0.25, H * 0.78, 0]} rotation={[0, 0, 0.75]}><cylinderGeometry args={[0.1, 0.2, 0.7, 14]} /><meshStandardMaterial color="#c9d3e0" transparent opacity={0.5} /></mesh>
    </group>
  );
};
