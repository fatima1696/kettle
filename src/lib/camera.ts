export type CamKey3D = { t: number; pos: [number, number, number]; look: [number, number, number]; fov: number };
const s3 = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mix3 = (a: number[], b: number[], k: number) => a.map((v, i) => mix(v, b[i], k)) as [number, number, number];

export const samplePath3D = (keys: CamKey3D[], t: number, drift = 0, driftSeed = 0) => {
  let a = keys[0], b = keys[0], k = 0;
  if (t >= keys[keys.length - 1].t) { a = b = keys[keys.length - 1]; }
  else if (t > keys[0].t) {
    for (let i = 1; i < keys.length; i++) if (t <= keys[i].t) {
      a = keys[i - 1]; b = keys[i]; k = s3((t - a.t) / (b.t - a.t || 1)); break;
    }
  }
  const pos = mix3(a.pos, b.pos, k);
  const look = mix3(a.look, b.look, k);
  const fov = mix(a.fov, b.fov, k);
  // slow sway so the camera never holds still
  const dx = drift * Math.sin(t * 0.9 + driftSeed), dy = drift * 0.5 * Math.sin(t * 0.7 + 1 + driftSeed);
  return { pos: [pos[0] + dx, pos[1] + dy, pos[2]] as [number, number, number], look, fov };
};
