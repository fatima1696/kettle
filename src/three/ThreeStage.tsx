import React, { useLayoutEffect } from 'react';
import { useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import type * as THREE from 'three';
import { samplePath3D, type CamKey3D } from '../lib/camera';

// Camera is set in a layout effect + invalidate(), never in the render body and never with useFrame.
const CameraRig: React.FC<{ pos: number[]; look: number[]; fov: number }> = ({ pos, look, fov }) => {
  const { camera, invalidate } = useThree();
  useLayoutEffect(() => {
    const c = camera as THREE.PerspectiveCamera;
    c.position.set(pos[0], pos[1], pos[2]);
    c.fov = fov;
    c.lookAt(look[0], look[1], look[2]);
    c.updateProjectionMatrix();
    invalidate();
  });
  return null;
};

// 3 real lights (key, rim, heater glow) + ambient: inside the guide's cap.
export const ThreeStage: React.FC<{ keys: CamKey3D[]; t: number; drift?: number; glow?: number; children: React.ReactNode }> = ({ keys, t, drift = 0.3, glow = 0, children }) => {
  const { width, height } = useVideoConfig();
  const cam = samplePath3D(keys, t, drift);
  return (
    <ThreeCanvas width={width} height={height} camera={{ fov: cam.fov, position: cam.pos, near: 0.1, far: 60 }}>
      <CameraRig pos={cam.pos} look={cam.look} fov={cam.fov} />
      <ambientLight intensity={0.75} />
      <directionalLight position={[4, 6, 5]} intensity={1.25} />
      <directionalLight position={[-5, 3, -4]} intensity={0.5} color="#8fb8ff" />
      <pointLight position={[0, 0.25, 0]} intensity={glow * 6} color="#ff7a30" distance={6} />
      {children}
    </ThreeCanvas>
  );
};
