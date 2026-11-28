#!/usr/bin/env python3
"""Pista de efectos: coloca cada efecto de score.gen.json (role → sfx/<role>.mp3, bajado con sfx.mjs)
en su segundo, con su ganancia. Escribe sfx.wav (48 kHz estéreo) para mix.sh.
Uso: python3 tools/sfx.py   (dentro de la carpeta del reel)"""
import json, os, subprocess, sys, wave
import numpy as np

SR = 48000
score = json.load(open("score.gen.json"))
n = int(score["duration"] * SR)
out = np.zeros((n, 2))
cache = {}


def load(role):
    if role not in cache:
        f = next((f"sfx/{role}{x}" for x in (".mp3", ".wav") if os.path.exists(f"sfx/{role}{x}")), None)
        if not f:
            sys.exit(f"falta sfx/{role}.mp3 — bájalo: node tools/sfx.mjs sfx {role}")
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-f", "s16le", "-ac", "2", "-ar", str(SR), "-"],
                             capture_output=True, check=True).stdout
        s = np.frombuffer(raw, np.int16).reshape(-1, 2).astype(float) / 32768
        # muchos efectos traen aire al principio: se recorta para que el golpe caiga en su segundo
        idx = np.where(np.abs(s).max(axis=1) > 0.02)[0]
        cache[role] = s[idx[0]:] if len(idx) else s
    return cache[role]


for e in score["sfx"]:
    s = load(e["role"]); a = int(round(e["t"] * SR)); b = min(n, a + len(s))
    if a < n: out[a:b] += s[: b - a] * e["gain"]
pk = np.abs(out).max() or 1e-9
print(f"{len(score['sfx'])} efectos · pico {20*np.log10(pk):.1f} dBFS → sfx.wav")
with wave.open("sfx.wav", "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes())
