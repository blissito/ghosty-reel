#!/usr/bin/env python3
"""Partitura del reel: script.json + tiempos medidos de la voz → score.gen.json y score.gen.js.

La voz manda: cada línea entra tras su hueco (gap) y dura lo que de verdad dura su wav. De ahí salen
  · voice  — dónde entra cada pista (lo usa mix.sh)
  · scenes — inicio y fin de cada escena (la composición cambia de escena ahí)
  · T      — disparadores con nombre, anclados a la palabra que los motiva (script.json → "cues")
  · caps   — karaoke: una línea a la vez, partida en puntuación o pausa > 0.6 s, con cada palabra en su tiempo
  · sfx    — un efecto por animación (script.json → "sfx"), al 0.7, nunca el mismo dos veces seguidas
Subtítulos literales: el texto en pantalla es el del guion; si el transcriptor pega o parte palabras,
el tramo medido se reparte en proporción a las letras.
Uso: python3 tools/score.py [script.json]   (correr dentro de la carpeta del reel)
"""
import json, math, subprocess, sys

sc = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "script.json", encoding="utf8"))
MAXC = sc.get("captions", {}).get("maxChars", 20)  # 20 caracteres a 72 px caben en 840 px
WIPE = sc.get("wipe", 0.6)


def dur(f):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f],
                                capture_output=True, text=True, check=True).stdout)


def words(lid, text):
    ws = json.load(open(f"voice/tr-{lid}/transcript.json"))
    ws = ws if isinstance(ws, list) else ws["words"]
    shown = text.split()
    if len(ws) == len(shown):
        return [(x, w["start"], w["end"]) for x, w in zip(shown, ws)]
    a, b = ws[0]["start"], ws[-1]["end"]; tot = sum(map(len, shown)); out = []; c = a
    for x in shown:
        d = (b - a) * len(x) / tot; out.append((x, round(c, 3), round(c + d, 3))); c += d
    return out


t, voice, scenes, W = 0.0, [], [], {}
for i, s in enumerate(sc["scenes"]):
    t0 = t; cur = t0 + (0.0 if i == 0 else WIPE * 0.5)
    for ln in s["lines"]:
        at = round(cur + ln.get("gap", 0.25 if i == 0 else 0.15), 3); d = dur(f"voice/{ln['id']}.wav")
        ws = [(x, round(at + a, 3), round(at + b, 3)) for x, a, b in words(ln["id"], ln["text"])]
        voice.append({"id": ln["id"], "file": f"voice/{ln['id']}.wav", "t": at, "dur": round(d, 3), "words": ws})
        W[ln["id"]] = ws; cur = at + d
    last = i == len(sc["scenes"]) - 1
    end = cur + s.get("tail", 2.4 if last else 0.7)
    scenes.append({"id": s["id"], "t0": round(t0, 3), "t1": round(end, 3)}); t = end
DUR = round(t, 3)


def norm(x):
    return "".join(c for c in x.lower() if c.isalnum())


def at(spec):
    """«l3:palabra» o {"line":"l3","word":"palabra","edge":"end"} → segundo; un número se queda igual;
    «scene:id» = inicio de esa escena"""
    if isinstance(spec, (int, float)): return float(spec)
    if isinstance(spec, str):
        a, b = spec.split(":", 1)
        if a == "scene": return next(x["t0"] for x in scenes if x["id"] == b)
        spec = {"line": a, "word": b}
    for x, s, e in W[spec["line"]]:
        if norm(x).startswith(norm(spec["word"])): return (e if spec.get("edge") == "end" else s) + spec.get("offset", 0)
    raise KeyError(f"«{spec['word']}» no está en {spec['line']}: {[w[0] for w in W[spec['line']]]}")


T = {k: round(at(v), 3) for k, v in sc.get("cues", {}).items()}

# karaoke: grupos por puntuación/pausa, se pegan los cortos y se parten los largos en partes parejas
cap = []
for v in voice:
    grp, cur = [], []
    for w in v["words"]:
        if cur and w[1] - cur[-1][2] > 0.6: grp.append(cur); cur = []
        cur.append(w)
        if w[0][-1] in ",.?:;!": grp.append(cur); cur = []
    if cur: grp.append(cur)
    merged = []
    for g in grp:
        if merged and len(" ".join(x[0] for x in merged[-1] + g)) <= MAXC: merged[-1] += g
        else: merged.append(g)
    # una palabra más larga que la línea (una URL) va sola; el resto se parte parejo alrededor de ella
    segs = []
    for g in merged:
        cur = []
        for w in g:
            if len(w[0]) > MAXC:
                if cur: segs.append(cur)
                segs.append([w]); cur = []
            else: cur.append(w)
        if cur: segs.append(cur)
    for g in segs:
        n = math.ceil(len(" ".join(x[0] for x in g)) / MAXC)
        while True:
            target = len(" ".join(x[0] for x in g)) / n; parts, cur = [], []
            for w in g:
                if cur and len(" ".join(x[0] for x in cur + [w])) > target + 3 and len(parts) < n - 1: parts.append(cur); cur = []
                cur.append(w)
            parts.append(cur)
            if all(len(" ".join(x[0] for x in p)) <= MAXC + 1 for p in parts) or n > len(g): break
            n += 1
        cap += parts
caps = []
for i, l in enumerate(cap):
    # la línea se queda hasta que entra la siguiente (nunca pastilla vacía); la última hasta el final
    end = cap[i + 1][0][1] - 0.05 if i + 1 < len(cap) else DUR
    caps.append({"t0": 0.0 if i == 0 else round(l[0][1] - 0.05, 3), "t1": round(end, 3),
                 "w": [{"w": x, "s": s, "e": e} for x, s, e in l]})

# efectos: {"at": cue|"l2:palabra"|segundo, "role": "pop", "lead": 0} ; lead adelanta el sonido (p. ej. el
# impacto de un back.out(s) cae en 1/(s+1) del tween, no al final)
sfx = []
for e in sc.get("sfx", []):
    tt = T[e["at"]] if isinstance(e["at"], str) and e["at"] in T else at(e["at"])
    sfx.append({"role": e["role"], "t": round(tt + e.get("offset", 0), 3), "gain": e.get("gain", 0.7)})
sfx.sort(key=lambda x: x["t"])
for a, b in zip(sfx, sfx[1:]):
    if a["role"] == b["role"]:
        print(f"⚠️  mismo efecto dos veces seguidas: «{a['role']}» en {a['t']} y {b['t']} (usa {a['role']}-2)")

score = {"title": sc.get("title", ""), "endCard": sc.get("endCard"), "duration": DUR, "scenes": scenes, "T": T, "voice": voice, "caps": caps, "sfx": sfx}
json.dump(score, open("score.gen.json", "w"), ensure_ascii=False, indent=1)
open("score.gen.js", "w").write("window.SCORE=" + json.dumps(score, ensure_ascii=False) + ";")
print("duración", DUR, "·", [(s["id"], s["t0"], s["t1"]) for s in scenes])
print("karaoke:", " | ".join(" ".join(w["w"] for w in c["w"]) for c in caps))

# la composición toma su duración de la partitura (data-duration del #root)
import os, re
if os.path.exists("index.html"):
    h = open("index.html", encoding="utf8").read()
    h2 = re.sub(r'(id="root"[^>]*data-duration=")[\d.]+(")', rf"\g<1>{DUR}\g<2>", h, count=1)
    if h2 != h: open("index.html", "w", encoding="utf8").write(h2); print("index.html → data-duration", DUR)
