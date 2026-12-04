import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { bubbleAt, type BubbleOpts } from '../lib/kettle';
import { rand } from '../lib/rng';

// One InstancedMesh; every matrix is a closed-form function of t and the bubble index. No state between frames.
export const Bubbles: React.FC<{ t: number; opts: BubbleOpts; count: number }> = ({ t, opts, count }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    for (let i = 0; i < count; i++) {
      const b = bubbleAt(i, t, opts);
      if (!b || b.s < 0.002) { dummy.position.set(0, -50, 0); dummy.scale.setScalar(0.0001); }
      else { dummy.position.set(b.x, b.y, b.z); dummy.scale.setScalar(b.s); }
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <sphereGeometry args={[1, 12, 12]} />
      <meshStandardMaterial color="#eaf7ff" transparent opacity={0.8} emissive="#9fd6ff" emissiveIntensity={0.4} />
    </instancedMesh>
  );
};

// Floating dust: atmosphere layer, closed-form drift.
export const Dust: React.FC<{ t: number; count?: number; seed?: string }> = ({ t, count = 80, seed = 'dust' }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    for (let i = 0; i < count; i++) {
      const x = (rand(`${seed}-${i}-x`) - 0.5) * 9, z = (rand(`${seed}-${i}-z`) - 0.5) * 7 - 1;
      const y = ((rand(`${seed}-${i}-y`) * 5 + t * (0.15 + 0.2 * rand(`${seed}-${i}-v`))) % 5) - 0.3;
      dummy.position.set(x + Math.sin(t * 0.6 + i) * 0.15, y, z);
      dummy.scale.setScalar(0.012 + 0.02 * rand(`${seed}-${i}-s`));
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <sphereGeometry args={[1, 6, 6]} />
      <meshBasicMaterial color="#cfe4ff" transparent opacity={0.45} />
    </instancedMesh>
  );
};
