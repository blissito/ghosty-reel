# papel · audio. No se edita. Lo llama build.mjs:
#   audio.py analyze   lee voice/<id>.wav y dice cuánto dura y en qué segundo cae cada palabra
#   audio.py mix       junta la música y los efectos (tools/music.mjs, propios: sin derechos de nadie) con la voz y escribe audio.m4a
import difflib, json, os, re, subprocess, sys, unicodedata
import numpy as np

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

# ---------- mezcla: la música baja bajo la voz y cada frase entra al mismo volumen
def mix():
    F = json.load(open(sys.argv[2])); DUR = F["seconds"]; N = int(SR * DUR); Sn = F["scenes"]
    def read(p):
        r = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True)
        if r.returncode or not r.stdout: sys.exit("no pude leer la música: " + r.stderr.decode()[:160])
        x = np.frombuffer(r.stdout, "<f4").astype(float).reshape(-1, 2)[:N]; return np.pad(x, ((0, N - len(x)), (0, 0)))
    def band(x, lo, hi): f = np.fft.rfft(x); w = np.fft.rfftfreq(len(x), 1 / SR); f[(w < lo) | (w > hi)] = 0; return np.fft.irfft(f, len(x))
    M, X, V, Hit = read(F["bed"]), read(F["fx"]), np.zeros(N), np.ones(N)
    S = song(N); M = S if S is not None else M                                                # la canción cambia la música, nunca los efectos
    # el golpe más fuerte queda en -14 dB, medido en lo que un teléfono alcanza a sonar (250 Hz a 8 kHz); los demás, a su proporción
    n = int(.05 * SR); q = np.convolve(band(X.mean(1), 250, 8000) ** 2, np.ones(n) / n, "same").max() ** .5; X = X * 10 ** (-14 / 20) / q if q > 1e-5 else X
    rms = lambda x: np.sqrt((x ** 2).mean() + 1e-12)
    for s in Sn:
        if not s["voice"]: continue
        v = decode(f"voice/{s['voice']}.wav")[int(s["from"] * SR):int((s["from"] + s["speech"]) * SR)].copy(); k = int(.01 * SR); v[:k] *= np.linspace(0, 1, k); v[-k:] *= np.linspace(1, 0, k)
        e = envelope(v, .05); v *= .12 / rms(v[e > .08 * e.max()]); i = int(s["voiceAt"] * SR); v = v[:max(0, N - i)]; V[i:i + len(v)] += v
    a, b = (int(v * SR) for v in (Sn[1]["start"], Sn[-1]["next"] - 1.5)) if len(Sn) > 1 else (0, N)
    GAIN = 1.4
    VOICE, ALONE, UNDER = -16.8, (-25.5 if V.any() else -18), -29.5                                                 # dB RMS: voz, música sola, música bajo la voz. Los efectos van aparte (LEVEL) y no bajan con ella
    on = np.zeros(N); w = int(SR * .05); e = np.sqrt(np.convolve(V ** 2, np.ones(w) / w, "same")); on = (e > .015).astype(float); h = int(SR * .18); c = np.cumsum(np.pad(on, (h + 1, h))); on = np.clip((c[2 * h:2 * h + N] - c[:N]) / (2 * h) * 2, 0, 1)
    tracks = {"musica": M * (10 ** ((ALONE + (UNDER - ALONE) * on) / 20) / rms(M[a:b]) * Hit)[:, None], "efectos": X,
              "voz": np.repeat((V * 10 ** (VOICE / 20) / rms(V[e > .015]) if V.any() else V)[:, None], 2, 1)}
    y = sum(tracks.values()) * 10 ** (GAIN / 20)
    # tope: sólo baja los picos que se pasan, unos milisegundos, y deja quieto lo demás
    k = int(.002 * SR); m = -(-N // k); pk = np.abs(np.pad(y, ((0, m * k - N), (0, 0)))).max(1).reshape(m, k).max(1); g = np.minimum(1, .84 / np.maximum(pk, 1e-6)); g = np.pad(g, 4, "edge"); g = np.min([g[j:j + m] for j in range(9)], 0); g = np.convolve(np.pad(g, 2, "edge"), np.ones(5) / 5, "valid")
    y *= np.interp(np.arange(N), (np.arange(m) + .5) * k, g)[:, None]; y = np.clip(y, -.89, .89)
    if os.environ.get("TRACKS"): np.savez(os.environ["TRACKS"], mix=y.astype("<f4"), **{n: x.astype("<f4") for n, x in tracks.items()})   # para medir cada pista
    r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "audio.m4a"], input=y.astype("<f4").tobytes(), capture_output=True)
    if r.returncode: sys.exit("ffmpeg no pudo escribir audio.m4a: " + r.stderr.decode()[:160])

{"analyze": analyze, "mix": mix}[sys.argv[1]]()
