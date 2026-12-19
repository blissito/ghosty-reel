#!/usr/bin/env python3
"""El único motor de efectos de Yivi: se pide por SIGNIFICADO («page», «land», «reveal»…). Catálogo: sounds.json.

En un estilo:   import sound; hit = sound.take("page"); x, gain = hit       (None si no hay grabación: el estilo usa la suya)
En la terminal: python3 sound.py ls
                python3 sound.py track cues.json salida.wav --seconds 30     cues.json = [{"t": 1.2, "s": "page", "p": 0.5, "g": 1}]
"""
import json, os, subprocess, sys
import numpy as np

SR, HERE = 44100, os.path.dirname(os.path.abspath(__file__))
CATALOG = json.load(open(os.path.join(HERE, "sounds.json")))["sounds"]
ALIAS = {old: name for name, s in CATALOG.items() for old in s["was"]}      # los nombres de antes siguen sirviendo
NAMES = [*CATALOG, *ALIAS]
_cache, _turn = {}, {}

def files(name):
    d = os.path.join(HERE, "files")
    return sorted(os.path.join(d, f) for f in (os.listdir(d) if os.path.isdir(d) else []) if f.rsplit("-", 1)[0] == name and f.endswith(".mp3"))

def take(asked):
    """(muestras mono, ganancia) de la variante que sigue: nunca la misma dos veces seguidas"""
    name = ALIAS.get(asked, asked)
    if name not in CATALOG: raise SystemExit(f'el sonido "{asked}" no existe. Hay: {", ".join(CATALOG)}')
    have = files(name)
    if not have: return None
    i = _turn.get(name, 0); _turn[name] = i + 1; f = have[i % len(have)]
    if f not in _cache:
        r = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True)
        if r.returncode or not r.stdout: raise SystemExit(f"no pude leer {f}")
        x = np.frombuffer(r.stdout, "<f4").astype(float); on = np.nonzero(np.abs(x) > .01 * np.abs(x).max())[0]
        _cache[f] = x[on[0]:]                                                # el MP3 agrega aire al principio: se quita para que el golpe caiga en su cuadro
    return _cache[f], CATALOG[name]["gain"]

def synth(asked):
    """nombre del sonido sintetizado del estilo que lo suple cuando no está la grabación"""
    s = CATALOG[ALIAS.get(asked, asked)]; print(f'aviso: sin grabación de "{asked}", va la sintetizada', file=sys.stderr)
    return s["was"][0] if s["was"] else s["synth"]

def track(cues, seconds):
    n = int(SR * seconds); out = np.zeros((n, 2))
    for c in sorted(cues, key=lambda c: c["t"]):
        hit = take(c["s"]); i = int(round(c["t"] * SR))
        if hit is None: raise SystemExit(f'falta la grabación de "{c["s"]}": python3 fetch.py {ALIAS.get(c["s"], c["s"])}')
        if not 0 <= i < n: continue
        x, g = hit; x = x[:n - i] * g * c.get("g", 1); p = c.get("p", .5)
        out[i:i + len(x), 0] += x * (1 - p) * 2 ** .5; out[i:i + len(x), 1] += x * p * 2 ** .5
    return out

if __name__ == "__main__":
    if sys.argv[1:2] == ["ls"]:
        for k, s in CATALOG.items(): print(f"{k:11} {s['means']:32} {s['use']}  (no: {s['avoid']}) · {len(files(k))} variantes")
    elif sys.argv[1:2] == ["track"] and "--seconds" in sys.argv:
        import wave
        y = np.clip(track(json.load(open(sys.argv[2])), float(sys.argv[sys.argv.index("--seconds") + 1])), -1, 1)
        with wave.open(sys.argv[3], "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype("<i2").tobytes())
        print(f"{sys.argv[3]} · pico {20 * np.log10(max(1e-6, np.abs(y).max())):.1f} dB")
    else: sys.exit(__doc__)
