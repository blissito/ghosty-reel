#!/usr/bin/env python3
# Suma al catálogo sonidos que ya tenemos: CC0 con su crédito, o hechos en casa (sfx_engine de kokoro-svc).
#   python3 adopt.py <lista.json>     [{"as":"land","file":"…/thud.mp3","title":"…","by":"…","license":"CC0"|"own","page":"…"}]
import json, os, subprocess, sys
import fetch as F
for a in json.load(open(sys.argv[1])):
    assert a["license"] in ("CC0", "own") and a["as"] in F.cat, a
    if any(c["title"] == a["title"] for k, c in F.credits.items() if k.startswith(a["as"] + "-")): continue
    y = F.decode(open(os.path.expanduser(a["file"]), "rb").read()); on = F.np.nonzero(abs(y) > .01 * abs(y).max())[0]; y = F.loud(y[on[0]:on[-1] + 1])
    n = 1 + max([int(k.rsplit("-", 1)[1]) for k in F.credits if k.startswith(a["as"] + "-")] or [0]); f = f"{a['as']}-{n}"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(F.SR), "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-q:a", "3", f"files/{f}.mp3"], input=y.astype("<f4").tobytes(), check=True)
    F.credits[f] = dict(title=a["title"], by=a.get("by"), license=a["license"], page=a.get("page"), id=a.get("id"), seconds=round(len(y) / F.SR, 2))
json.dump(F.credits, open("credits.json", "w"), ensure_ascii=False, indent=1); print(len(F.credits), "sonidos")
