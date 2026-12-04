"""python3 scripts/make_sfx.py public/sfx : synthesises every cue the code asks for (3 variants each) + hiss ambience."""
import sys, wave
import numpy as np

SR = 22050
out = sys.argv[1] if len(sys.argv) > 1 else 'public/sfx'

def write(name, x):
    x = np.asarray(x, dtype=np.float64)
    x = x / (np.max(np.abs(x)) + 1e-9) * 0.9
    with wave.open(f'{out}/{name}.wav', 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype('<i2').tobytes())

def tt(d): return np.arange(int(SR * d)) / SR
def env(t, a, d): return np.minimum(t / a, 1) * np.exp(-t / d)
def lp(x, n): return np.convolve(x, np.ones(n) / n, mode='same')
def noise(rng, d): return rng.standard_normal(int(SR * d))
def sweep(t, f0, f1): return np.sin(2 * np.pi * (f0 * t + (f1 - f0) * t * t / (2 * t[-1])))

import os
os.makedirs(out, exist_ok=True)
for v in range(3):
    rng = np.random.default_rng(100 + v)
    k = 1 + 0.12 * v
    t = tt(0.35); write(f'thud_{v}', np.sin(2 * np.pi * 70 * k * t) * env(t, 0.003, 0.09) + lp(noise(rng, 0.35), 40) * env(t, 0.002, 0.05))
    t = tt(0.6); write(f'whoosh_{v}', lp(noise(rng, 0.6), 12 + 4 * v) * np.sin(np.pi * t / 0.6) ** 2)
    t = tt(0.12); write(f'pop_{v}', sweep(t, 700 * k, 260) * env(t, 0.002, 0.03))
    t = tt(0.05); write(f'tick_{v}', np.sin(2 * np.pi * 1500 * k * t) * env(t, 0.001, 0.01))
    t = tt(0.8); write(f'chime_{v}', (np.sin(2 * np.pi * 880 * k * t) + 0.5 * np.sin(2 * np.pi * 1320 * k * t)) * env(t, 0.005, 0.25))
    t = tt(0.95); write(f'riser_{v}', (lp(noise(rng, 0.95), 6) * (t / 0.95) ** 2) * (t < 0.8) + np.sin(2 * np.pi * 60 * t) * np.exp(-(t - 0.8).clip(0) / 0.08) * (t >= 0.8) * 2)
    t = tt(0.3); write(f'sparkle_{v}', sum(np.sin(2 * np.pi * f * k * t) for f in (2200, 3100, 4300)) * env(t, 0.001, 0.07))
    t = tt(0.3); write(f'swish_{v}', lp(noise(rng, 0.3), 5) * np.sin(np.pi * t / 0.3))
    t = tt(0.6); write(f'rwhoosh_{v}', (lp(noise(rng, 0.6), 12) * (t / 0.6) ** 2)[::1])
    # the star of the video: a tiny hard click (collapsing bubble) = noise burst + short ring
    t = tt(0.08); write(f'click_{v}', (noise(rng, 0.08) * np.exp(-t / 0.002) + 0.7 * np.sin(2 * np.pi * 2200 * k * t) * np.exp(-t / 0.012)))
    t = tt(0.16); write(f'bloop_{v}', sweep(t, 260 * k, 620 * k) * env(t, 0.004, 0.06))
t = tt(1.2); write('stinger_0', (np.sin(2 * np.pi * 110 * t) + 0.6 * np.sin(2 * np.pi * 165 * t)) * env(t, 0.01, 0.4))
t = tt(0.5); write('button_0', np.sin(2 * np.pi * 523 * t) * env(t, 0.003, 0.15))
# hiss: band-limited noise, 4 s, with matching ends so it loops
rng = np.random.default_rng(7)
h = noise(rng, 4.0); h = h - lp(h, 40)
fade = np.minimum(1, np.minimum(np.arange(len(h)), len(h) - np.arange(len(h))) / (SR * 0.05))
write('hiss', h * fade)
print('sfx written to', out)
