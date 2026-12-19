# pixel · audio. No se edita. Lo llama build.mjs:
#   audio.py analyze   lee voice/<id>.wav y dice cuánto dura y en qué segundo cae cada palabra
#   audio.py mix       música de videojuego + efectos en cada golpe, mezcla con la voz y escribe audio.m4a
# Todo sintetizado con numpy (como el mezcla.py de la receta pixel-springs): sin muestras ni derechos de nadie.
import difflib, json, os, re, subprocess, sys, unicodedata
import numpy as np

SR = 48000

def decode(path):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True)
    if r.returncode or not r.stdout: sys.exit(f"no pude leer {path}: {r.stderr.decode()[:160]}")
    return np.frombuffer(r.stdout, "<f4").astype(float)

def song(n):
    # Canción elegida por la persona: si hay assets/musica.(mp3|m4a|wav|ogg), suena ésa en lugar de la música
    # de la plantilla (en bucle si es corta, con entrada y salida suaves). Los efectos y la voz siguen igual.
    p = next((f"assets/musica.{e}" for e in ("mp3", "m4a", "wav", "ogg") if os.path.exists(f"assets/musica.{e}")), None)
    if not p: return None
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True)
    if r.returncode or not r.stdout: sys.exit(f"no pude leer {p}: {r.stderr.decode()[:160]}")
    x = np.frombuffer(r.stdout, "<f4").astype(float).reshape(-1, 2)
    if len(x) < n: x = np.tile(x, (-(-n // len(x)), 1))
    x = x[:n].copy(); a, b = min(n, int(.4 * SR)), min(n, int(1.5 * SR))
    x[:a] *= np.linspace(0, 1, a)[:, None]; x[n - b:] *= np.linspace(1, 0, b)[:, None]
    return x

def envelope(x, ms=.03): n = int(SR * ms); return np.convolve(np.abs(x), np.ones(n) / n, "same")

# ---------- palabras
norm = lambda s: re.sub(r"[^a-z0-9]", "", "".join(c for c in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(c) != "Mn"))
def syllables(w):
    n = norm(w)
    if not n: return .0
    d = re.findall(r"\d", n)
    if d: return 2.0 * len(d) + (2 if re.search(r"\d[.,]\d", w) else 0)
    if len(n) > 1 and not re.search(r"[aeiouy]", n): return 1.3 * len(n)                     # siglas
    n = re.sub(r"([gq])u([ei])", r"\1\2", n)
    return max(1, len(re.findall(r"[iuy]?[aeo][iuy]?|[iuy]+", n))) + .06 * len(n)               # diptongos juntos

def spoken_times(say, x, a, b):
    """tiempo de cada palabra dicha: reparte por sílabas y clava la puntuación en las pausas reales"""
    toks = say.split(); wt = np.array([max(.4, syllables(t)) for t in toks]); e = envelope(x); th = max(.004, .02 * e.max())
    quiet = e < th; gaps = []; i = a
    while i < b:                                                                              # pausas de más de 0.11 s
        if quiet[i]:
            j = i
            while j < b and quiet[j]: j += 1
            if j - i > .11 * SR: gaps.append((i, j))
            i = j
        else: i += 200
    voiced = (b - a) - sum(q - p for p, q in gaps); cum = np.cumsum(wt) / wt.sum()
    pos = []; acc = 0; last = a                                                               # cada pausa, en fracción de voz ya dicha
    for p, q in gaps: acc += p - last; last = q; pos.append(acc / voiced)
    breaks = [k for k in range(len(toks) - 1) if re.search(r"[.,:;?!…]$", toks[k])]
    INF = 1e9; n, m = len(breaks), len(gaps); best = [[INF] * (m + 1) for _ in range(n + 1)]; back = {}
    for j in range(m + 1): best[0][j] = 0
    for i in range(1, n + 1):
        for j in range(m + 1):
            c = [(best[i - 1][j] + .14, "skip")]
            if j: c += [(best[i][j - 1], "gap"), (best[i - 1][j - 1] + abs(cum[breaks[i - 1]] - pos[j - 1]), "use")]
            best[i][j], back[i, j] = min(c)
    anchors = []; i, j = n, m
    while i > 0:
        k = back[i, j]
        if k == "use": anchors.append((breaks[i - 1], gaps[j - 1])); i -= 1; j -= 1
        elif k == "skip": i -= 1
        else: j -= 1
    anchors.reverse(); out = []; k0, t0 = 0, a
    for k1, (p, q) in [*anchors, (len(toks) - 1, (b, b))]:                                    # dentro del tramo, sílabas sobre voz real
        inner = [(g, h) for g, h in gaps if g >= t0 and h <= p]; w = wt[k0:k1 + 1]; tot = max(1, (p - t0) - sum(h - g for g, h in inner)); edges = [0, *(np.cumsum(w) / w.sum() * tot)]
        def real(v, after):
            t = t0 + v
            for g, h in inner:
                if t > g or (after and t >= g): t += h - g
            return t
        for n_, (u, v) in enumerate(zip(edges, edges[1:])): out.append(((real(u, True) - a) / SR, (real(v, False) - a) / SR))
        k0, t0 = k1 + 1, q
    return toks, out

def align(text, say, times):
    """pasa los tiempos de lo dicho («treinta y nueve») a lo escrito («39»)"""
    tw = text.split(); A, S = [norm(w) for w in tw], [norm(w) for w in say]; out = [None] * len(tw)
    for tag, i0, i1, j0, j1 in difflib.SequenceMatcher(None, A, S, autojunk=False).get_opcodes():
        if tag == "equal":
            for i, j in zip(range(i0, i1), range(j0, j1)): out[i] = times[j]
        elif i1 > i0:
            if j1 > j0: s, e = times[j0][0], times[j1 - 1][1]
            else: s = e = times[j0 - 1][1] if j0 else 0
            w = np.array([max(.4, syllables(t)) for t in tw[i0:i1]]); c = s + np.array([0, *np.cumsum(w) / w.sum()]) * (e - s)
            for k, i in enumerate(range(i0, i1)): out[i] = (c[k], c[k + 1])
    return [[w, round(float(s), 3), round(float(max(e, s + .04)), 3)] for w, (s, e) in zip(tw, out)]

def analyze():
    given = json.load(open("voice/words.json")) if os.path.exists("voice/words.json") else {}; res = {}
    for l in json.load(open("lines.json")):
        f = f"voice/{l['id']}.wav"
        if not os.path.exists(f):                                                             # --check sin voz todavía: duración estimada
            if "--guess" in sys.argv:
                toks = (l.get("say") or l["text"]).split(); c = np.cumsum([0, *[max(.4, syllables(t)) * .165 + (.22 if re.search(r"[.,:;?!…]$", t) else 0) for t in toks]])
                res[l["id"]] = {"from": 0, "seconds": round(float(c[-1]), 3), "guess": True, "words": align(l["text"], toks, list(zip(c, c[1:])))}
            continue
        x = decode(f); e = envelope(x); loud = np.nonzero(e > max(.003, .015 * np.abs(x).max()))[0]
        if len(loud) < SR * .15: sys.exit(f"{f} está en silencio; vuelve a generar esa voz")
        a, b = max(0, loud[0] - int(.02 * SR)), min(len(x), loud[-1] + int(.08 * SR)); g = given.get(l["id"]); text = l["text"]
        if g and len(g) == len(text.split()): words = [[w, round(max(0, p[1] - a / SR), 3), round(max(.04, p[2] - a / SR), 3)] for w, p in zip(text.split(), g)]
        else: toks, times = spoken_times(l.get("say") or text, x, a, b); words = align(text, toks, times)
        res[l["id"]] = {"from": round(a / SR, 3), "seconds": round((b - a) / SR, 3), "words": words}
    print(json.dumps(res, ensure_ascii=False))

# ---------- música, efectos y mezcla
def mix():
    F = json.load(open(sys.argv[2])); T = F["seconds"]; n = int(SR * T); rng = np.random.default_rng(7); M = F["music"]
    fx = np.zeros((n, 2)); bed = np.zeros((n, 2))
    def tt(d): return np.arange(int(SR * d)) / SR
    def bp(x, f0, f1, q=1.2):  # pasa-banda con barrido (filtro de estado variable)
        f = np.geomspace(f0, f1, len(x)); lo = b = 0; o = np.empty(len(x)); k = 2 * np.sin(np.pi * np.minimum(f, 7500) / SR); r = 1 / q
        for i, v in enumerate(x):
            lo += k[i] * b; h = v - lo - r * b; b += k[i] * h; o[i] = b
        return o
    def put(buf, s, t, g=1, pan=0):
        i = int(t * SR)
        if i < 0 or i >= n: return
        s = s[:n - i]; buf[i:i + len(s), 0] += s * g * np.sqrt((1 - pan) / 2); buf[i:i + len(s), 1] += s * g * np.sqrt((1 + pan) / 2)
    def noise(d): return rng.standard_normal(int(SR * d))
    def whoosh(d=.2, a=600, b=3800): x = tt(d); return bp(noise(d), a, b, 2.2) * np.sin(np.pi * x / d) ** 1.6 * .55
    def hit(p=1):
        x = tt(.34); body = np.sin(2 * np.pi * (62 * x + (210 / 28) * (1 - np.exp(-28 * x)))) * np.exp(-13 * x)
        crack = bp(noise(.34), 3600, 700, 1) * np.exp(-30 * x); wood = (np.sin(2 * np.pi * 430 * x) + .6 * np.sin(2 * np.pi * 713 * x)) * np.exp(-38 * x)
        return np.tanh((body * 1.1 + crack * .8 + wood * .4) * 1.7 * p) * .75
    def ring(f=1500): x = tt(.5); return sum(np.sin(2 * np.pi * f * m * x) * np.exp(-d * x) * g for m, d, g in [(1, 9, .5), (1.51, 13, .3), (2.76, 20, .2)]) * .14
    def thump(g=1): x = tt(.12); return (np.sin(2 * np.pi * (80 * x + 3 * (1 - np.exp(-40 * x)))) * np.exp(-32 * x) * .5 + bp(noise(.12), 900, 400) * np.exp(-45 * x) * .3) * g
    def blip(f, d=.1, g=.2): x = tt(d); return np.sign(np.sin(2 * np.pi * f * x)) * np.exp(-x * 9 / d * .5) * g
    def glitch(): x = tt(.22); return np.sign(np.sin(2 * np.pi * (190 - 260 * x) * x)) * np.exp(-12 * x) * .22 + noise(.22) * np.exp(-30 * x) * .08
    def fixed(r=1):
        o = np.zeros(int(SR * .5))
        for k, f in enumerate((659, 880, 1319)):
            b = blip(f * r, .22, .15); i = int(k * .065 * SR); o[i:i + len(b)] += b
        return o
    def growl(): x = tt(.5); return np.sign(np.sin(2 * np.pi * (70 + 25 * np.sin(2 * np.pi * 23 * x)) * x)) * np.sin(np.pi * x / .5) * .22
    def rumble(): x = tt(1); return bp(noise(1), 1800, 200, .8) * np.exp(-5 * x) * .6
    SFX = {"glitch": lambda c: (glitch(), 0), "enter": lambda c: (whoosh(.4, 500, 1800), 0), "thump": lambda c: (thump(), 0), "hop": lambda c: (whoosh(.16, 400, 1500), 0),
           "slice": lambda c: (whoosh(.17), 0), "swing": lambda c: (whoosh(.3, 500, 3000), 0), "hit": lambda c: (hit(c.get("pow", 1)), 0), "ring": lambda c: (ring(), 0),
           "debris": lambda c: (hit(.6), 0), "growl": lambda c: (growl(), 0), "spin": lambda c: (whoosh(.11, 700, 1600), 0), "drop": lambda c: (whoosh(.22, 3500, 500), 0),
           "rumble": lambda c: (rumble(), 0), "fixed": lambda c: (fixed(c.get("r", 1)), 0)}
    for c in F["cues"]:
        s, _ = SFX[c["s"]](c); put(fx, s, c["t"], c["g"], c["p"])
    # cama de juego: menor mientras hay bichos, calla antes del golpe grande y pasa a mayor cuando todo sirve
    def sq(f, d, g): x = tt(d); return np.tanh(3 * np.sin(2 * np.pi * f * x)) * np.exp(-x * 5) * g
    B = .25; h0, h1 = M["hush"]
    for i in range(int(T / B)):
        t = i * B
        if h0 <= t < h1 or t > T - .3: continue
        maj = t >= M["minorUntil"]; root = ([110, 110, 87.3, 98] if not maj else [130.8, 98, 110, 87.3])[(i // 8) % 4]; third = 1.26 if root in (87.3, 98, 130.8) else 1.189
        if i % 2 == 0: put(bed, sq(root / 2 * (1 if i % 4 else 2), .24, .1), t)
        put(bed, sq(root * 4 * [1, third, 1.5, 2, 1.5, third, 2, 1.5][i % 8], .2, .032), t, 1, .25 if i % 2 else -.25)
        if i % 2: put(bed, bp(noise(.05), 6000, 6000, 1) * np.exp(-60 * tt(.05)) * .12, t)
        if i % 4 == 0: put(bed, thump(.5), t, .6)
    # voz (opcional): cada frase al mismo volumen y la música se hace a un lado mientras habla
    V = np.zeros(n)
    rms = lambda x: np.sqrt((x ** 2).mean() + 1e-12)
    for s in F["scenes"]:
        if not s.get("voice"): continue
        v = decode(f"voice/{s['voice']}.wav")
        v = v[int(s["from"] * SR):int((s["from"] + s["speech"]) * SR)].copy(); r = int(.01 * SR); v[:r] *= np.linspace(0, 1, r); v[-r:] *= np.linspace(1, 0, r)
        e = envelope(v, .05); v *= .12 / rms(v[e > .08 * e.max()]); i = int(s["voiceAt"] * SR); v = v[:n - i]; V[i:i + len(v)] += v
    S = song(n); bed = bed if S is None else S * (rms(bed) / rms(S) if rms(bed) > 1e-6 else .1)
    game = bed + fx * .7
    if V.any():
        w = int(SR * .05); e = np.sqrt(np.convolve(V ** 2, np.ones(w) / w, "same")); on = (e > .015).astype(float); h = int(SR * .18); c = np.cumsum(np.pad(on, (h + 1, h))); on = np.clip((c[2 * h:2 * h + n] - c[:n]) / (2 * h) * 2, 0, 1)
        game = game * (1 - .72 * on)[:, None] + (V * .9)[:, None]
    y = np.tanh(game * 1.1); y[-int(.5 * SR):] *= np.linspace(1, 0, int(.5 * SR))[:, None]
    # volumen: medido con ebur128 de ffmpeg y llevado a −15 LUFS con ganancia fija; el tope suave cuida los picos
    def lufs(x):
        r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", "ebur128", "-f", "null", "-"], input=x.astype("<f4").tobytes(), capture_output=True)
        m = re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr.decode()); return float(m[-1]) if m else -20.0
    for _ in range(3):
        y *= 10 ** ((-15 - lufs(y)) / 20); pk = np.abs(y).max()
        if pk > .89: y = np.tanh(y / .89 * 1.4) / np.tanh(1.4) * .89
    r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "audio.m4a"], input=y.astype("<f4").tobytes(), capture_output=True)
    if r.returncode: sys.exit("ffmpeg no pudo escribir audio.m4a: " + r.stderr.decode()[:160])

{"analyze": analyze, "mix": mix}[sys.argv[1]]()
