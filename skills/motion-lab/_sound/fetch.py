#!/usr/bin/env python3
# Baja grabaciones CC0 (Openverse, fuente Freesound) para cada significado, recorta la mejor toma y deja 3 variantes.
#   python3 fetch.py            las que falten        python3 fetch.py page wave   esas otra vez
# Lo que bliss rechace va en rejected.json (ids) y no vuelve a salir.
import json, os, subprocess, sys, time, urllib.error, urllib.parse, urllib.request
import numpy as np
os.chdir(os.path.dirname(os.path.abspath(__file__)))
SR, WANT = 44100, 3
cat = json.load(open("sounds.json"))["sounds"]
load = lambda p, d: json.load(open(p)) if os.path.exists(p) else d
credits, rejected = load("credits.json", {}), set(load("rejected.json", []))
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "ghosty-reel/1.0"}), timeout=25).read()

def search(q, tries=3):
    """Openverse sin cuenta deja unas 20 búsquedas por minuto: se espera entre una y otra, y más si avisa"""
    url = "https://api.openverse.org/v1/audio/?" + urllib.parse.urlencode(dict(q=q, license="cc0", source="freesound", page_size=12))
    for n in range(tries):
        time.sleep(6)
        try: return json.loads(get(url))["results"]
        except urllib.error.HTTPError as err:
            if err.code != 429: print("  sin respuesta:", q, err); return []
            w = int(err.headers.get("Retry-After") or 60) + 5; print(f"  espero {w} s", flush=True); 
            if w > 1200: sys.exit(f"Openverse pide esperar {w / 3600:.0f} h: es su tope diario. Sigue mañana; lo bajado ya quedó.")
            time.sleep(w)
        except Exception as err: print("  sin respuesta:", q, err); return []
    print("  límite alcanzado:", q); return []

def decode(raw):
    r = subprocess.run(["ffmpeg", "-v", "error", "-threads", "2", "-t", "40", "-i", "-", "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], input=raw, capture_output=True)
    return np.frombuffer(r.stdout, "<f4").astype(float)

def take(x, s):
    """la toma más limpia: ataque claro tras silencio, cola que se apaga sola y sin otro golpe encima"""
    n = int(.005 * SR); e = np.sqrt(np.convolve(x ** 2, np.ones(n) / n, "same"))[::n]
    if len(e) < 20 or e.max() < .01: return None
    e = e / e.max(); floor = np.percentile(e, 15); th = max(.06, floor * 3); on = e > th; best = None; W = int(s["max"] / .005)
    for i in np.nonzero(on & ~np.roll(on, 1))[0]:
        a = max(0, i - 2); w = e[a:a + W]
        if len(w) < 8 or w.max() < .35: continue
        quiet = np.nonzero(w < th)[0]; after = [k for k in quiet if k > np.argmax(w)]; end = len(w)
        for k in after:
            if (w[k:k + 16] < th).all(): end = k + 4; break
        w = w[:end]; pk = int(np.argmax(w)); tail = w[-1]; again = (w[pk + 30:] > .6).sum()
        before = e[max(0, a - 10):a].max() if a > 2 else 0
        score = w.max() - 1.2 * tail - .02 * again - before - 2 * floor
        if s["at"] == "contact": score -= .012 * pk
        if best is None or score > best[0]: best = (score, a * n, (a + end) * n)
    if not best: return None
    sc, a, b = best; y = x[a:b].copy(); r = min(len(y) // 3, int(.06 * SR)); y[:44] *= np.linspace(0, 1, min(44, len(y))); y[-r:] *= np.linspace(1, 0, r) ** 2
    return sc, y

def loud(y):
    """volumen parejo entre variantes: el tramo de 60 ms más fuerte, sin pasar de -1 dB"""
    n = int(.06 * SR); p = np.sqrt(np.convolve(y ** 2, np.ones(n) / n, "same").max() + 1e-12); y = y * (.22 / p); m = np.abs(y).max()
    return y * min(1, .89 / m)

def main():
    for name in (sys.argv[1:] or cat):
        s = cat[name]; have = [f for f in credits if f.startswith(name + "-")]
        if len(have) >= WANT and name not in sys.argv[1:]: continue
        found, seen = [], set()
        for q in s["q"]:
            res = search(q)
            for r in res:
                d = r.get("duration") or 0
                if r["license"] != "cc0" or r["id"] in seen | rejected or not 80 < d < 35000 or not r.get("url"): continue
                seen.add(r["id"])
                if sum(1 for f in found if f[3] == q) >= 5: continue
                try: t = take(decode(get(r["url"])), s)
                except Exception: continue
                if t: found.append((*t, r, q))
        found.sort(key=lambda f: -f[0]); picked, authors = [], set()
        for f in found:                                                                # variantes de manos distintas
            if f[2].get("creator") in authors: continue
            authors.add(f[2].get("creator")); picked.append(f)
            if len(picked) == WANT: break
        for f in have: credits.pop(f)
        for i, (sc, y, r, q) in enumerate(picked, 1):
            f = f"{name}-{i}"; y = loud(y)
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-q:a", "3", f"files/{f}.mp3"], input=y.astype("<f4").tobytes(), check=True)
            credits[f] = dict(title=r["title"], by=r.get("creator"), license="CC0", page=r.get("foreign_landing_url"), id=r["id"], seconds=round(len(y) / SR, 2), score=round(sc, 2))
        json.dump(credits, open("credits.json", "w"), ensure_ascii=False, indent=1)
        print(f"{name}: " + " · ".join(f"{c[2]['title'][:30]} ({len(c[1])/SR:.2f}s, {c[0]:.2f})" for c in picked), flush=True)

if __name__ == "__main__": main()
