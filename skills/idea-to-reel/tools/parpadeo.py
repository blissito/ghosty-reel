#!/usr/bin/env python3
"""Parpadeos de un solo cuadro (pide numpy y ffmpeg).
  python3 tools/parpadeo.py final.mp4                    barrido de todo el video: avisa, revisa tú esos cuadros
  python3 tools/parpadeo.py final.mp4 --en 1.5,11.7      prueba fina a ±3 cuadros de cada empalme o cambio de texto: falla con 1
Busca el cuadro que se aparta del anterior y del siguiente mientras esos dos se parecen entre sí: el texto que no se
pintó un cuadro en un empalme, una capa que se apaga y vuelve. El barrido completo sólo ve parpadeos mayores que el
movimiento de la escena (una entrada de golpe puede dar aviso falso); la prueba fina mide además por tercios del cuadro
y por eso se limita a los segundos que le das."""
import subprocess, sys
import numpy as np
W, H, T, MIN = 270, 480, 24, .002   # tamaño de análisis, cambio por píxel que cuenta y fracción mínima del cuadro
def load(path):
    info = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate', '-of', 'default=nw=1:nk=1', path], capture_output=True, text=True).stdout.split()
    a, b = ((info[0] if info else '30/1').split('/') + ['1'])[:2]
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-vf', f'scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.int16), float(a)/float(b or 1)
def blinks(f, fps, at=None):
    n = len(f); out = {}; fine = at is not None
    near = lambda i: not fine or any(abs(i-round(t*fps)) <= 3 for t in at)
    bands = [slice(0, H)] + ([slice(0, H//3), slice(H//3, 2*H//3), slice(2*H//3, H)] if fine else [])
    for b in bands:  # por tercios: un renglón puede parpadear mientras otra zona se mueve
        g = f[:, b]; ch = lambda x, y: float((np.abs(x-y) > T).mean())
        d = [0.] + [ch(g[i-1], g[i]) for i in range(1, n)]            # cuánto cambia cada cuadro respecto al anterior
        for i in range(1, n-1):
            if not near(i): continue
            side = (d[i-1], d[i+2] if i+2 < n else 0.); base = min(side) if fine else max(side)  # lo que ya se movía la escena
            spike = min(d[i], d[i+1]) - base                           # el cuadro i se aparta de sus dos vecinos...
            if spike >= max(MIN, base) and ch(g[i-1], g[i+1]) < 2.5*base + .25*spike: out.setdefault(i, i/fps)  # ...que se parecen
    return sorted(out.items())
if __name__ == '__main__':
    a = sys.argv[1:]; at = None
    if '--en' in a: k = a.index('--en'); at = [float(x) for x in a[k+1].split(',')]; del a[k:k+2]
    if not a: sys.exit(__doc__)
    bad = 0
    for p in a:
        r = blinks(*load(p), at)
        if r: bad = 1; print(f"{'✗' if at else '⚠'} {p}: cuadro suelto en " + ', '.join(f"{t:.2f} s (cuadro {i+1})" for i, t in r) + ('' if at else ' · míralos; si es un empalme, confirma con --en'))
        else: print(f"✓ {p}: sin parpadeos de un cuadro" + (' en los empalmes' if at else ''))
    sys.exit(bad if at else 0)
