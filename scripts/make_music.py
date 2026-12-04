"""python3 scripts/make_music.py public/music/bed.mp3 : a quiet 40 s pad (A minor 7) the video loops and ducks."""
import sys, wave, os, subprocess
import numpy as np
SR = 22050
dst = sys.argv[1] if len(sys.argv) > 1 else 'public/music/bed.mp3'
os.makedirs(os.path.dirname(dst), exist_ok=True)
t = np.arange(int(SR * 40)) / SR
x = np.zeros_like(t)
for i, f in enumerate((110.0, 164.81, 196.0, 261.63)):
    x += np.sin(2 * np.pi * f * t + i) * (0.5 + 0.5 * np.sin(2 * np.pi * (0.05 + 0.013 * i) * t + i))
x *= np.minimum(1, np.minimum(t, t[-1] - t) / 2)
x = x / np.max(np.abs(x)) * 0.5
wav = dst.rsplit('.', 1)[0] + '.wav'
with wave.open(wav, 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes())
try:
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-b:a', '96k', dst], check=True); os.remove(wav)
except Exception as e:
    print('ffmpeg unavailable, kept wav:', wav, e)
print('bed written to', dst)
