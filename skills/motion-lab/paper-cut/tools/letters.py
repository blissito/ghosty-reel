# Letras «cortadas con tijera»: Outfit Bold (OFL) → estira sólo los tramos rectos, engorda parejo y angula las curvas.
# Uso: python3 tools/letters.py   (pip install shapely fonttools brotli) → assets/letters.js
import json, os
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from shapely.geometry import Polygon
from shapely import affinity
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
V = TTFont("assets/Outfit.woff2"); F = instantiateVariableFont(V, {"wght": 700}); gs = F.getGlyphSet(); cmap = F.getBestCmap(); UPM = F["head"].unitsPerEm; CAP = 700 * UPM / 1000
def flat(ch):
    p = DecomposingRecordingPen(gs); gs[cmap[ord(ch)]].draw(p); cs = []; c = []; N = 8
    for op, a in p.value:
        if op == "moveTo": c = [a[0]]
        elif op == "lineTo": c.append(a[0])
        elif op == "qCurveTo":
            pts = list(a)
            if pts[-1] is None: pts = pts[:-1]; st = tuple((pts[-1][j] + pts[0][j]) / 2 for j in (0, 1)); c = [st]; pts.append(st)
            p0 = c[-1]
            for i in range(len(pts) - 1):
                q = pts[i]; e = pts[i + 1] if i == len(pts) - 2 else ((pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2)
                for k in range(1, N + 1): u = k / N; c.append(tuple((1 - u) ** 2 * p0[j] + 2 * u * (1 - u) * q[j] + u * u * e[j] for j in (0, 1)))
                p0 = e
        elif op == "curveTo":
            p0 = c[-1]
            for k in range(1, N + 1): u = k / N; c.append(tuple((1 - u) ** 3 * p0[j] + 3 * u * (1 - u) ** 2 * a[0][j] + 3 * u * u * (1 - u) * a[1][j] + u ** 3 * a[2][j] for j in (0, 1)))
        elif op in ("closePath", "endPath"): cs.append(c)
    return cs
BAND = dict(E=(.2, .38), F=(.05, .36), R=(.05, .36), P=(.05, .36), H=(.1, .36), G=(.55, .72), K=(.0, .2), Y=(.05, .34), T=(.1, .7))
for k in "OUICDTLJ10QÓÚ": BAND.setdefault(k, (.36, .62))
BAND.update({"É": (.2, .38), "Í": (.2, .6), "Ü": (.36, .6), "T": (.1, .7)})
THIN = "¿?¡!%&+#@"
def build(ch, lvl):
    b = BAND.get(ch)
    def m(y):
        y /= CAP
        if lvl == 1 or ch in ",.:%&+-/#'\"@": return y
        return y * lvl if not b else y + (lvl - 1) * min(1, max(0, (y - b[0]) / (b[1] - b[0])))
    solid, holes = Polygon(), Polygon(); cs = [c for c in flat(ch) if len(c) > 2]
    area = lambda c: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(c, c[1:] + c[:1])) / 2
    way = area(max(cs, key=lambda c: abs(area(c)))) > 0; low = min(y for c in cs for _, y in c) if ch in "¿¡" else 0
    for c in cs:
        d = []
        for a, e in zip(c, c[1:] + c[:1]):
            n = max(1, int(abs(e[1] - a[1]) / (CAP / 35))); d += [(a[0] + (e[0] - a[0]) * k / n, a[1] + (e[1] - a[1]) * k / n) for k in range(n)]
        q = Polygon([(x / CAP, -m(y - low)) for x, y in d]).buffer(0)
        if (area(c) > 0) == way: solid = solid.union(q)
        else: holes = holes.union(q)
    g = solid.difference(holes)
    g = g.buffer(.012 if ch in THIN else .034, join_style=2, mitre_limit=2).simplify(.012)
    x0, _, x1, _ = g.bounds; g = affinity.translate(g, -x0, 0)
    return {"w": round(x1 - x0, 3), "p": [[[round(x, 3), round(y, 3)] for x, y in r.coords[:-1]] for q in (g.geoms if hasattr(g, "geoms") else [g]) for r in [q.exterior, *q.interiors]]}
CH = "ABCDEFGHIJKLMNOPQRSTUVWXYZÑÁÉÍÓÚÜ$¿?¡!,.:%&+-/#'\"0123456789"
out = {str(l): {c: build(c, l) for c in CH} for l in (1, 1.45, 1.9)}
adv = {chr(c): round(gs[n].width / UPM, 3) for c, n in cmap.items() if c < 0x2100 and c >= 32}
open("assets/letters.js", "w").write("globalThis.PAPER_LETTERS=" + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";globalThis.PAPER_ADVANCE=" + json.dumps(adv, ensure_ascii=False, separators=(",", ":")) + ";\n")
