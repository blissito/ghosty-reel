# chat · audio. No se edita. Lo llama build.mjs:
#   audio.py analyze   lee voice/<id>.wav y dice cuánto dura y en qué segundo cae cada palabra del subtítulo
#   audio.py mix       arma música + efectos según las escenas, mezcla con la voz y escribe audio.m4a
# Música propia a 120 pulsos hecha con numpy (marimba, bajo, bombo y shaker): sin derechos de nadie.
import difflib, json, os, re, subprocess, sys, unicodedata
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
for _d in (os.path.join(HERE, "_sound"), os.path.join(HERE, "../../../_sound")):                 # empaquetado · dentro del repo
    if os.path.exists(os.path.join(_d, "sound.py")): sys.path.insert(0, _d); sys.dont_write_bytecode = True; import sound; break
else: sound = None

SR = 44100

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
    F = json.load(open(sys.argv[2])); DUR = F["seconds"]; B = F["beat"]; N = int(SR * DUR); rng = np.random.default_rng(4); Sn = F["scenes"]
    X = np.zeros((N, 2)); V = np.zeros(N); M = np.zeros((N, 2))
    tt = lambda d: np.arange(int(SR * d)) / SR; mf = lambda m: 440 * 2 ** ((m - 69) / 12)
    def add(buf, t0, x, g=1, p=.5):
        i = int(t0 * SR)
        if i < 0 or i >= N: return
        x = x[:N - i]; buf[i:i + len(x), 0] += x * g * (1 - p) * 1.4; buf[i:i + len(x), 1] += x * g * p * 1.4
    def band(x, lo, hi): f = np.fft.rfft(x); w = np.fft.rfftfreq(len(x), 1 / SR); f[(w < lo) | (w > hi)] = 0; return np.fft.irfft(f, len(x))
    fin = lambda x, a=.003, r=.02: x * np.minimum(1, np.arange(len(x)) / SR / a) * np.minimum(1, (len(x) - np.arange(len(x))) / SR / r)
    # ---- instrumentos: marimba, pad, bajo, bombo, palmada y shaker
    def kick(): t = tt(.28); return np.sin(2 * np.pi * (48 * t + 5 * (1 - np.exp(-t * 36)))) * np.exp(-t * 12)
    def clap(): t = tt(.18); e = sum(np.exp(-np.maximum(0, t - d) * 60) * (t >= d) for d in (0, .012, .024)); return band(rng.standard_normal(len(t)), 1000, 8000) * e * .5
    def shk(): t = tt(.06); return band(rng.standard_normal(len(t)), 6000, 14000) * np.exp(-t * 70) * np.minimum(1, t * 200)
    def mar(m, d=.7): t = tt(d); f = mf(m); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 6.5) + .34 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 22) + .12 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t * 50)) * np.minimum(1, t * 900) * np.minimum(1, (d - t) * 30)
    def pad(ns, d): t = tt(d); return sum(np.sin(2 * np.pi * mf(n) * k * (1 + dt) * t) / k ** 1.8 for n in ns for k in (1, 2, 3) for dt in (-.002, .002)) / len(ns) / 3 * np.minimum(1, t * 5) * np.minimum(1, (d - t) * 5)
    def bass(m, d): t = tt(d); f = mf(m); return np.tanh(1.5 * (np.sin(2 * np.pi * f * t) + .3 * np.sin(4 * np.pi * f * t))) * np.exp(-t * 3.2) * np.minimum(1, t * 300) * np.minimum(1, (d - t) * 60)
    def riser(d): t = tt(d); return band(rng.standard_normal(len(t)), 900, 9000) * (t / d) ** 2.5
    CH = [(36, [60, 64, 67, 72]), (45, [60, 64, 69, 72]), (41, [60, 65, 69, 72]), (43, [59, 62, 67, 74])]  # do · la m · fa · sol
    PAT = [0, 2, 1, 3, 2, 1, 3, 2]
    coda = next((s["coda"] for s in Sn if s.get("coda") is not None), DUR - 2.5)
    for q, s in enumerate(Sn):
        nxt = Sn[q + 1] if q + 1 < len(Sn) else None; mood = s.get("mood", "full"); n = int(round((s["next"] - s["start"]) / B))
        for b in range(n):
            t0 = s["start"] + b * B; gb = int(round(t0 / B)); root, ch = CH[(gb // 4) % 4]; after = t0 >= coda - 1e-3
            if nxt and nxt["hit"] and t0 >= s["next"] - B - 1e-3: add(M, t0, riser(B), .22); continue   # calla un pulso antes del golpe
            soft = .55 if after else 1
            for h in range(2): add(M, t0 + h * B / 2, mar(ch[PAT[(gb * 2 + h) % 8]] + 12), (.20 if h == 0 else .14) * (.7 if mood == "intro" else 1) * soft, .35 + .3 * (h ^ (gb & 1)))
            if mood == "big" and not after: add(M, t0 + B / 4, mar(ch[3] + 12), .1, .75); add(M, t0 + .75 * B, mar(ch[2] + 12), .1, .25)
            if gb % 4 == 0: add(M, t0, pad(ch, 2.2), .17 * soft)
            if after: continue
            if mood in ("full", "big"):
                add(M, t0, kick(), .5); add(M, t0 + B / 2, shk(), .16, .62); add(M, t0, shk(), .07, .4)
                if gb % 2: add(M, t0, clap(), .24)
                add(M, t0, bass(root, B * .5), .26); add(M, t0 + B * .75, bass(root + (12 if gb % 4 == 3 else 0), B * .24), .17)
            elif mood == "calm": add(M, t0 + B / 2, shk(), .12, .6); add(M, t0, bass(root, B * .9), .16)
            elif mood == "intro" and b % 2 == 1: add(M, t0 + B / 2, shk(), .08, .6)
    for i, m in enumerate((60, 64, 67, 72, 76, 79)): add(M, coda + i * .05, mar(m + 12, 1.9), .22)          # remate en el logo
    add(M, coda, pad([60, 64, 67, 72], 2.4), .3); add(M, coda, bass(36, 1.6), .35); add(M, coda, kick(), .5)
    # ---- efectos: el tono gira, nunca el mismo dos veces seguidas
    def pop(f): t = tt(.12); return np.sin(2 * np.pi * (f * t + f * 4.8 * t * t)) * np.exp(-t * 32) * np.minimum(1, t * 600)
    def whoosh(d=.42): t = tt(d); n = rng.standard_normal(len(t)); u = t / d; return (band(n, 400, 2500) * (1 - u) + band(n, 900, 6000) * u) * np.sin(np.pi * u) ** 2
    def ding(m, d=.9): t = tt(d); f = mf(m); return fin((np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 11)) * np.exp(-t * 5.5))
    def thud(f=70): t = tt(.35); return np.sin(2 * np.pi * (f * t + 4 * (1 - np.exp(-t * 30)))) * np.exp(-t * 13)
    def coin(m): t = tt(.35); return fin((np.sin(2 * np.pi * mf(m) * t) + .6 * np.sin(2 * np.pi * mf(m) * 1.504 * t)) * np.exp(-t * 15))
    def tick(i): t = tt(.03); return band(rng.standard_normal(len(t)), 1800, 9000) * np.exp(-t * 180) + .6 * np.sin(2 * np.pi * (1500 if i % 2 else 1800) * t) * np.exp(-t * 160)
    def rise(): t = tt(.32); return np.sin(2 * np.pi * (220 * t + 620 * t * t)) * np.sin(np.pi * t / .32) ** 1.2
    SCALE = [84, 86, 88, 91, 93]
    for i, c in enumerate(sorted(F["cues"], key=lambda c: c["t"])):
        t, s, p, k = c["t"], c["s"], c["p"], i % 5
        hit = sound and sound.take(s)                                                             # grabación real por significado; si no hay, la sintetizada
        if hit: add(X, t, hit[0], hit[1] * 1.6, p); continue
        if sound: s = sound.synth(s)
        if s == "slam": add(X, t, thud(56), .95, p); add(X, t, clap(), .4, p); continue
        x, g = {"pop": lambda: (pop(360 + 60 * k), .32), "bloop": lambda: (pop(560 + 50 * k), .3), "whoosh": lambda: (whoosh(.42 + .03 * k), .22), "swish": lambda: (whoosh(.28 + .02 * k), .26),
                "ding": lambda: (ding(SCALE[k]), .13), "thud": lambda: (thud(62 + 7 * k), .5), "coin": lambda: (coin(SCALE[k] + 5), .14), "tick": lambda: (tick(i), .26), "rise": lambda: (rise(), .16)}[s](); add(X, t, x, g, p)
    rms = lambda x: np.sqrt((x ** 2).mean() + 1e-12)
    a, b = (int(v * SR) for v in (Sn[1]["start"], Sn[-1]["next"] - 1.5)) if len(Sn) > 1 else (0, N)
    S = song(N); M = S if S is not None else M
    M *= .16 / rms(M[a:b]); Y = np.tanh((M + X * .9) * 1.2); Y *= np.minimum(1, (N - np.arange(N)) / (SR * .5))[:, None]; Y *= .84 / np.abs(Y).max()
    for s in Sn:                                                                              # cada frase entra al mismo volumen
        if not s["voice"]: continue
        v = decode(f"voice/{s['voice']}.wav")[int(s["from"] * SR):int((s["from"] + s["speech"]) * SR)].copy(); r = int(.01 * SR); v[:r] *= np.linspace(0, 1, r); v[-r:] *= np.linspace(1, 0, r)
        e = envelope(v, .05); v *= .12 / rms(v[e > .08 * e.max()]); i = int(s["voiceAt"] * SR); v = v[:N - i]; V[i:i + len(v)] += v
    VOICE, ALONE, UNDER = -16.8, (-18.3 if V.any() else -17.4), -25.8                                                 # dB RMS: voz, música sola, música bajo la voz
    w = int(SR * .05); e = np.sqrt(np.convolve(V ** 2, np.ones(w) / w, "same")); on = (e > .015).astype(float); h = int(SR * .18); c = np.cumsum(np.pad(on, (h + 1, h))); on = np.clip((c[2 * h:2 * h + N] - c[:N]) / (2 * h) * 2, 0, 1)
    y = Y * (10 ** ((ALONE + (UNDER - ALONE) * on) / 20) / rms(Y[a:b]))[:, None]
    if V.any(): y = y + (V * 10 ** (VOICE / 20) / rms(V[e > .015]))[:, None]
    y = np.tanh(y * 1.05) / np.tanh(1.05); y *= min(1, .89 / np.abs(y).max()) * .87
    r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "audio.m4a"], input=y.astype("<f4").tobytes(), capture_output=True)
    if r.returncode: sys.exit("ffmpeg no pudo escribir audio.m4a: " + r.stderr.decode()[:160])

{"analyze": analyze, "mix": mix}[sys.argv[1]]()
