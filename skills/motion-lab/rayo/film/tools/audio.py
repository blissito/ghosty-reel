# rayo · audio. No se edita. Lo llama build.mjs:
#   audio.py analyze   lee voice/<id>.wav y dice cuánto dura y en qué segundo cae cada palabra
#   audio.py mix       pocos sonidos (el saludo de Yivi, su rayo una vez, una nota por cosa), la música desde que se pinta y la voz, si hay
# La música son grabaciones CC0 (dominio público): assets/bed-<ánimo>.mp3. Los sonidos son la voz original de Yivi.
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

# ---------- mezcla
def swell(x, lead):
    # La canción llega de lejos: dos compases antes de pintarse suena bajita y apagada, y se abre poco a poco
    # hasta quedar completa. Se mezclan tres versiones, de la más apagada a la original, para que no haya un salto.
    if not lead: return x
    m = min(len(x), lead + SR); h = x[:m]; X = np.fft.rfft(h, axis=0); f = np.fft.rfftfreq(m, 1 / SR)
    dull = [np.fft.irfft(X / np.sqrt(1 + (f / c) ** 4)[:, None], m, axis=0) for c in (350, 1400)]
    u = np.clip(np.arange(m) / lead, 0, 1); lvl = 10 ** ((-26 + 24 * u ** .8) / 20) * np.minimum(1, u * 6)
    tail = np.clip((np.arange(m) - lead) / (.5 * SR), 0, 1); lvl = lvl * (1 - tail) + tail          # los últimos 2 dB, ya pintado
    a = np.clip(u / .6, 0, 1); b = np.clip((u - .5) / .5, 0, 1) ** 1.5
    y = (dull[0] * (1 - a)[:, None] + dull[1] * a[:, None]) * (1 - b)[:, None] + h * b[:, None]
    out = x.copy(); out[:m] = y * lvl[:, None]; return out

def mix():
    F = json.load(open(sys.argv[2])); N = int(SR * F["seconds"]); X = np.zeros((N, 2)); rms = lambda x: np.sqrt((x ** 2).mean() + 1e-12); db = lambda v: 10 ** (v / 20)
    def put(t, x):
        i = int(t * SR); x = x[:max(0, N - i)]; X[i:i + len(x)] += x if x.ndim == 2 else x[:, None]
    def cue(t, name, level, rate=1.0):                                                        # level = volumen de su tramo más fuerte
        x = decode(f"assets/{name}.mp3")
        if rate != 1: x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)
        w = 4410; x = np.pad(x, (0, max(0, w - len(x)))); put(t, x * db(level) / max(1e-5, np.sqrt((x[:len(x) // w * w].reshape(-1, w) ** 2).mean(1)).max()))
    cue(F["hello"], "hello", -17); [cue(t, "beam", -26) for t in F["beams"]]; [cue(t, "whoosh", -24) for t in F["trips"]]
    # Una nota por cosa, siempre subiendo en do mayor (la tonalidad de la música). Cada una sale de la grabada más cercana
    FROM = {523: "note-1", 659: "note-2", 784: "note-3", 1047: "note-4"}
    LADDER = {1: [784], 2: [523, 1047], 3: [523, 784, 1047], 4: [523, 659, 784, 1047], 5: [523, 587, 659, 784, 1047], 6: [523, 587, 659, 784, 880, 1047], 7: [440, 523, 587, 659, 784, 880, 1047]}
    for t, f in [x for g in F["notes"] for x in zip(g, LADDER[len(g)])]: b = min(FROM, key=lambda k: abs(np.log(k / f))); cue(t, FROM[b], -15, f / b)
    # Un cuarto chico para que las notas no suenen secas
    g = np.random.default_rng(3); n = int(.9 * SR); ir = g.standard_normal((n, 2)) * np.exp(-np.arange(n) / SR * 7)[:, None]; ir = np.apply_along_axis(lambda c: np.convolve(c, np.ones(9) / 9, "same"), 0, ir); ir /= np.sqrt((ir ** 2).sum(0)); L = N + n
    X += .28 * np.fft.irfft(np.fft.rfft(X, L, axis=0) * np.fft.rfft(ir, L, axis=0), L, axis=0)[:N]
    # Voz: cada frase entra al mismo volumen
    V = np.zeros(N)
    for s in F["scenes"]:
        if not s["voice"]: continue
        v = decode(f"voice/{s['voice']}.wav")[int(s["from"] * SR):int((s["from"] + s["speech"]) * SR)].copy(); k = int(.01 * SR); v[:k] *= np.linspace(0, 1, k); v[-k:] *= np.linspace(1, 0, k)
        e = envelope(v, .05); v *= db(-16.8) / rms(v[e > .08 * e.max()]); i = int(s["voiceAt"] * SR); v = v[:max(0, N - i)]; V[i:i + len(v)] += v
    w = int(SR * .05); on = (np.sqrt(np.convolve(V ** 2, np.ones(w) / w, "same")) > .015).astype(float); h = int(SR * .18); c = np.cumsum(np.pad(on, (h + 1, h))); on = np.clip((c[2 * h:2 * h + N] - c[:N]) / (2 * h) * 2, 0, 1)
    # Música desde que el video se pinta; con voz encima, baja
    at = int(F["bedAt"] * SR); lead = min(at, 4 * SR); n = N - at; bed = song(n + lead)
    if bed is None:
        r = subprocess.run(["ffmpeg", "-v", "error", "-i", F["bed"], "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True)
        if r.returncode or not r.stdout: sys.exit("no pude leer la música: " + r.stderr.decode()[:160])
        bed = np.frombuffer(r.stdout, "<f4").astype(float).reshape(-1, 2)[:n].copy()
        bed = np.concatenate([bed[8 * SR - lead:8 * SR], bed])                                    # sus compases 3 y 4 llevan de vuelta al primero
        k = min(len(bed), int(1.2 * SR)); bed[-k:] *= np.linspace(1, 0, k)[:, None]                # la canción se despide, no se corta
    bed = swell(bed * db(-17) / rms(bed[lead:]), lead)
    Y = np.zeros((N, 2)); i = at - lead; Y[i:i + len(bed)] = bed; y = X * (1 - .4 * on)[:, None] + Y * db(-8.5 * on)[:, None] + V[:, None]
    k = int(.35 * SR); y[-k:] *= np.linspace(1, 0, k)[:, None]
    enc = lambda gain, out: subprocess.run(["ffmpeg", "-hide_banner", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", f"volume={gain}dB,alimiter=limit=0.84:level=0" + (",ebur128" if out == "-" else ""), *(["-f", "null", "-"] if out == "-" else ["-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out])], input=y.astype("<f4").tobytes(), capture_output=True)
    r = enc(0, "-"); m = re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr.decode()); gain = max(-12, min(12, -15 - float(m[-1]))) if m else 0
    r = enc(round(gain, 2), "audio.m4a")
    if r.returncode: sys.exit("ffmpeg no pudo escribir audio.m4a: " + r.stderr.decode()[-160:])

{"analyze": analyze, "mix": mix}[sys.argv[1]]()
