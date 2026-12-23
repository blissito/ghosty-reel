# desde cero · audio. No se edita. Lo llama build.mjs:
#   audio.py analyze   lee voice/<id>.wav y dice cuánto dura y en qué segundo cae cada palabra del subtítulo
#   audio.py mix       arma música + efectos según las escenas, mezcla con la voz y escribe audio.m4a
# Música propia hecha con numpy, sin derechos de nadie: el tono y los pulsos los elige music({ mood, bpm }).
import difflib, json, os, re, subprocess, sys, unicodedata
import numpy as np

SR = 44100

def decode(path):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True)
    if r.returncode or not r.stdout: sys.exit(f"no pude leer {path}: {r.stderr.decode()[:160]}")
    return np.frombuffer(r.stdout, "<f4").astype(float)

def song(n, start=None):
    # Canción elegida por la persona: si hay assets/musica.(mp3|m4a|wav|ogg), suena ésa en lugar de la música
    # de la plantilla (en bucle si es corta, con entrada y salida suaves). Los efectos y la voz siguen igual.
    p = next((f"assets/musica.{e}" for e in ("mp3", "m4a", "wav", "ogg") if os.path.exists(f"assets/musica.{e}")), None)
    if not p: return None
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True)
    if r.returncode or not r.stdout: sys.exit(f"no pude leer {p}: {r.stderr.decode()[:160]}")
    x = np.frombuffer(r.stdout, "<f4").astype(float).reshape(-1, 2)
    # arranca donde la canción ya suena llena (muchas abren con 10 o 20 s casi vacíos), justo en un golpe; music({ from }) manda
    k = int(SR * .02); e = np.sqrt((x[:len(x) // k * k].mean(1).reshape(-1, k) ** 2).mean(1)); at = start
    if at is None:
        slow = np.convolve(e, np.ones(100) / 100, "valid"); full = np.nonzero(slow > .75 * np.percentile(slow, 80))[0]; i = int(full[0]) if len(full) else 0
        rise = np.diff(e, prepend=e[:1])[i:i + 150]; at = (i + int(rise.argmax())) * .02 if i else 0
    at = max(0, int(at * SR)); x = x[at:] if len(x) - at >= min(n, SR * 8) else x
    if len(x) < n: x = np.tile(x, (-(-n // len(x)), 1))
    x = x[:n].copy(); a, b = min(n, int(.03 * SR)), min(n, int(1.5 * SR))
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
        if not os.path.exists(f):                                                             # --check sin voz todavía: medido contra 21 frases de la voz de casa (±8 %)
            if "--guess" in sys.argv:
                toks = (l.get("say") or l["text"]).split(); c = np.cumsum([0, *[max(.4, syllables(t)) * .134 + (.178 if re.search(r"[.,:;?!…]$", t) else 0) for t in toks]])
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
    F = json.load(open(sys.argv[2])); DUR = F["seconds"]; MU = F["music"]; B = 60 / MU["bpm"]; MOOD = MU["mood"]; N = int(SR * DUR); rng = np.random.default_rng(7); Sn = F["scenes"]
    X = np.zeros((N, 2)); V = np.zeros(N); T = np.zeros((N, 2)); P = np.zeros((N, 2)); Dk = np.ones(N)
    tt = lambda d: np.arange(int(SR * d)) / SR; mf = lambda m: 440 * 2 ** ((m - 69) / 12)
    def add(buf, t0, x, g=1, p=.5):
        i = int(t0 * SR)
        if i < 0 or i >= N: return
        x = x[:N - i]; buf[i:i + len(x), 0] += x * g * (1 - p) * 1.4; buf[i:i + len(x), 1] += x * g * p * 1.4
    def band(x, lo, hi): f = np.fft.rfft(x); w = np.fft.rfftfreq(len(x), 1 / SR); f[(w < lo) | (w > hi)] = 0; return np.fft.irfft(f, len(x))
    fin = lambda x, a=.003, r=.02: x * np.minimum(1, np.arange(len(x)) / SR / a) * np.minimum(1, (len(x) - np.arange(len(x))) / SR / r)
    def kick(): t = tt(.34); return np.tanh(1.6 * np.sin(2 * np.pi * (47 * t + 7 * (1 - np.exp(-t * 32)))) * np.exp(-t * 9))
    def clap(): t = tt(.2); return band(rng.standard_normal(len(t)), 1100, 7500) * sum(np.exp(-np.maximum(0, t - d) * 45) * (t >= d) for d in (0, .011, .023)) * .4
    def hat(a=90): t = tt(.12); return band(rng.standard_normal(len(t)), 7500, 15000) * np.exp(-t * a)
    def bass(m, d): t = tt(d); f = mf(m); return fin(np.tanh(2 * (np.sin(2 * np.pi * f * t) + .35 * np.sin(4 * np.pi * f * t) + .12 * np.sin(6 * np.pi * f * t))) * np.exp(-t * 2.2))
    def pluck(m, d=.45): t = tt(d); f = mf(m); return fin(sum(np.sin(2 * np.pi * f * k * t + 1.3 * np.exp(-t * 9) * np.sin(2 * np.pi * f * 2 * t)) / k ** 1.3 * np.exp(-t * (5 + 2.5 * k)) for k in (1, 2, 3)))
    def stab(ns, d=.3): t = tt(d); return fin(sum(band(2 * ((mf(n) * (1 + dt) * t) % 1) - 1, 150, 3800) for n in ns for dt in (-.004, .004)) / len(ns) * np.exp(-t * 8))
    def pad(ns, d): t = tt(d); return fin(sum(np.sin(2 * np.pi * mf(n - 12) * (1 + dt) * t) + .3 * np.sin(4 * np.pi * mf(n - 12) * (1 + dt) * t) for n in ns for dt in (-.002, .0025)) / len(ns), d * .3, d * .35)
    def shaker(): t = tt(.07); return band(rng.standard_normal(len(t)), 5000, 12000) * np.sin(np.pi * t / .07) ** 2
    # cada tono trae sus acordes, su melodía y qué instrumentos lleva
    MOODS = {
        "pulse": dict(ch=[(45, (69, 72, 76)), (41, (69, 72, 77)), (48, (67, 72, 76)), (43, (67, 71, 74))], lead=[0, 2, 1, 2, 0, 2, 1, 1], drums=1, bass=1, pluck=1, stab=1, pad=0, shake=0),
        "warm": dict(ch=[(48, (64, 67, 71)), (45, (64, 67, 72)), (41, (65, 69, 72)), (43, (62, 67, 71))], lead=[0, 1, 2, 1, 0, 2, 1, 2], drums=.35, bass=.7, pluck=.9, stab=0, pad=.7, shake=1),
        "calm": dict(ch=[(41, (65, 69, 76)), (48, (64, 67, 74)), (43, (62, 67, 69)), (45, (64, 69, 71))], lead=[0, None, 2, None, 1, None, 2, None], drums=0, bass=.35, pluck=.7, stab=0, pad=1, shake=0),
        "tense": dict(ch=[(38, (62, 65, 69)), (38, (62, 65, 70)), (34, (62, 65, 70)), (33, (61, 64, 69))], lead=[0, None, None, 2, None, None, 1, None], drums=.25, bass=1, pluck=.5, stab=0, pad=.9, shake=0),
        "playful": dict(ch=[(43, (67, 71, 74)), (48, (67, 72, 76)), (50, (66, 69, 74)), (43, (67, 71, 74))], lead=[0, 2, None, 1, 2, None, 0, 1], drums=.6, bass=.8, pluck=1.2, stab=0, pad=0, shake=1),
        "none": dict(ch=[(45, (69, 72, 76))], lead=[None], drums=0, bass=0, pluck=0, stab=0, pad=0, shake=0)}
    Q = MOODS[MOOD]; CH = Q["ch"]; LEAD = Q["lead"]
    def duck(t0): i = int(t0 * SR); k = np.arange(int(.22 * SR)) / SR; n = min(len(k), N - i); Dk[i:i + n] = np.minimum(Dk[i:i + n], .45 + .55 * (k[:n] / .22))
    # la música sigue derecho de una escena a otra; sólo cambia de acorde con el compás y cierra con un acorde largo
    coda = DUR - 1.5; b = 0
    while b * B < coda and MOOD != "none":
        t = b * B; root, ns = CH[(b // 4) % len(CH)]; k = LEAD[b % len(LEAD)]; k2 = LEAD[(b + 3) % len(LEAD)]; on = b >= 2
        if Q["drums"] and on:
            if b % 2 == 0 or Q["drums"] == 1: add(P, t, kick(), .95 * Q["drums"]); duck(t)
            if b % 2: add(P, t, clap(), .5 * Q["drums"])
            if Q["drums"] >= .6: add(P, t + B / 2, hat(), .26 * Q["drums"], .6)
        if Q["shake"]:
            for q in (0, .5): add(P, t + B * q, shaker(), .16 + .1 * (q == .5), .62)
        if Q["bass"] and on and (MOOD in ("pulse", "playful") or b % 2 == 0): add(T, t, bass(root - 12 if root > 44 else root, B * (.5 if MOOD == "pulse" else 1.6)), .42 * Q["bass"])
        if Q["pluck"] and k is not None: add(T, t, pluck(ns[k], .5 if MOOD != "calm" else 1.1), .2 * Q["pluck"], .35)
        if Q["pluck"] and k2 is not None and MOOD != "calm": add(T, t + B / 2, pluck(ns[k2]), .12 * Q["pluck"], .65)
        if Q["stab"] and on and b % 4 in (0, 3): add(T, t + (B / 2 if b % 4 else 0), stab(ns), .15, .5)
        if Q["pad"] and b % 4 == 0: add(T, t, pad(ns, B * 4.6), .16 * Q["pad"], .5)
        b += 1
    if MOOD != "none":
        root, ns = CH[0]
        for i, n in enumerate((root + 12, *ns)): add(T, coda + i * .03, pluck(n, 1.4), .22, .2 + i * .15)
        add(T, coda, bass(root if root < 45 else root - 12, 1.3), .4 * Q["bass"])
    M = T * Dk[:, None] + P
    def pop(f): t = tt(.12); return np.sin(2 * np.pi * (f * t + f * 4.8 * t * t)) * np.exp(-t * 32)
    def whoosh(d=.5): t = tt(d); n = np.cumsum(rng.standard_normal(len(t))); n = band(n - n.mean(), 200, 2200); return n / np.abs(n).max() * np.sin(np.pi * t / d) ** 2
    def ding(m, d=.8): t = tt(d); f = mf(m); return fin((np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 11)) * np.exp(-t * 6))
    def thud(f=70): t = tt(.3); return np.sin(2 * np.pi * (f * t + 4 * (1 - np.exp(-t * 30)))) * np.exp(-t * 14)
    def coin(m): t = tt(.35); return fin((np.sin(2 * np.pi * mf(m) * t) + .6 * np.sin(2 * np.pi * mf(m) * 1.504 * t)) * np.exp(-t * 15))
    def zip_(): t = tt(.2); return np.sin(2 * np.pi * (500 * t + 2600 * t * t)) * np.sin(np.pi * t / .2) ** 2
    def tick(i): t = tt(.04); return (np.sin(2 * np.pi * (1500 if i % 2 else 1900) * t) + band(rng.standard_normal(len(t)), 2500, 9000) * .5) * np.exp(-t * 150)
    def rise(): t = tt(.32); return np.sin(2 * np.pi * (220 * t + 620 * t * t)) * np.sin(np.pi * t / .32) ** 1.2
    SCALE = [81, 84, 88, 91, 93]                                                              # el tono gira: nunca el mismo efecto dos veces seguidas
    for i, c in enumerate(sorted(F["cues"], key=lambda c: c["t"])):
        t, s, p, k = c["t"], c["s"], c["p"], i % 5
        if s == "slam": d = tt(.6); add(X, t, thud(52), .9, p); add(X, t, band(rng.standard_normal(len(d)), 120, 2600) * np.exp(-d * 16), .5, p); continue
        x, g = {"pop": lambda: (pop(330 + 60 * k), .32), "whoosh": lambda: (whoosh(.45 + .04 * k), .34), "swish": lambda: (whoosh(.26 + .02 * k), .16), "ding": lambda: (ding(SCALE[k]), .14), "thud": lambda: (thud(62 + 7 * k), .5), "coin": lambda: (coin(SCALE[k] + 5), .15),
                "zip": lambda: (zip_(), .13), "bloop": lambda: (pop(250 + 45 * k), .24), "tick": lambda: (tick(i), .3), "rise": lambda: (rise(), .16)}[s](); add(X, t, x, g, p)
    a, b = (int(v * SR) for v in (Sn[1]["start"], Sn[-1]["next"] - 1.5)) if len(Sn) > 1 else (0, N)
    S = song(N, MU.get("from")); M = S if S is not None else M
    rms = lambda x: np.sqrt((x ** 2).mean() + 1e-12); bare = MOOD == "none" and S is None
    if not bare: M *= .16 / rms(M[a:b])
    Y = np.tanh((M + X * .55) * 1.2); Y *= np.minimum(1, (N - np.arange(N)) / (SR * .3))[:, None]; Y *= .84 / max(1e-6, np.abs(Y).max())
    for s in Sn:                                                                              # cada frase entra al mismo volumen
        if not s["voice"]: continue
        v = decode(f"voice/{s['voice']}.wav")[int(s["from"] * SR):int((s["from"] + s["speech"]) * SR)].copy(); r = int(.01 * SR); v[:r] *= np.linspace(0, 1, r); v[-r:] *= np.linspace(1, 0, r)
        e = envelope(v, .05); v *= .12 / rms(v[e > .08 * e.max()]); i = int(s["voiceAt"] * SR); v = v[:N - i]; V[i:i + len(v)] += v
    VOICE, ALONE, UNDER = -16.8, -18.3, -25.8                                                 # dB RMS: voz, música sola, música bajo la voz
    on = np.zeros(N); w = int(SR * .05); e = np.sqrt(np.convolve(V ** 2, np.ones(w) / w, "same")); on = (e > .015).astype(float); h = int(SR * .18); c = np.cumsum(np.pad(on, (h + 1, h))); on = np.clip((c[2 * h:2 * h + N] - c[:N]) / (2 * h) * 2, 0, 1)
    y = Y * .12 if bare else Y * (10 ** ((ALONE + (UNDER - ALONE) * on) / 20) / rms(Y[a:b]))[:, None]   # sin música quedan sólo los efectos
    if V.any(): y = y + (V * 10 ** (VOICE / 20) / rms(V[e > .015]))[:, None]
    y = np.tanh(y * 1.05) / np.tanh(1.05); y *= min(1, .89 / np.abs(y).max()) * .87
    r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "audio.m4a"], input=y.astype("<f4").tobytes(), capture_output=True)
    if r.returncode: sys.exit("ffmpeg no pudo escribir audio.m4a: " + r.stderr.decode()[:160])

{"analyze": analyze, "mix": mix}[sys.argv[1]]()
