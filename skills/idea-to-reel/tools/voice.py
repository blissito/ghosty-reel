#!/usr/bin/env python3
"""Voz del reel con Kokoro local (em_santa, es-419) y el léxico de la casa aplicado antes de sintetizar.

Dos modos:
  voice.py script.json [id ...]   una pista por línea en voice/<id>.wav (vacío = todas). Lo normal.
  voice.py --dub lines.tsv out.wav [--total S]
                                  doblar un video que ya existe: lines.tsv = «segundo<TAB>texto» por renglón.
                                  Cada frase entra en su segundo original; si no cabe en su hueco se acelera
                                  sólo esa frase, lo justo y con tope 1.18×, para no perder la sincronía.

Palabra que se lea mal (siglas, marcas): se agrega al léxico (lexicon.json del proyecto gana sobre el de la
skill), nunca se parcha el guion: el guion es lo que sale literal en los subtítulos.
Correr con el python del venv de Kokoro: ~/.venvs/kokoro/bin/python tools/voice.py …  (lo crea setup.sh)
"""
import json, os, re, sys
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.expanduser(os.environ.get("KOKORO_CACHE", "~/.cache/hyperframes/tts"))
SR = 24000
MAX_SPEED = 1.18


# Misma lectura de URLs que kokoro-svc (speak_urls de su server.py): dentro de una URL, «.app» → «punto ap»,
# «.com» → «punto com», «/» → nada (claves que empiezan con «.» o «/» en el léxico).
URL_RE = re.compile(
    r"(?<![\w@./-])(?:[\w-]+\.)+(?:app|com|mx|studio|page|me|io|dev|org|net|ai|cloud|co|store|shop|link)(?![\w-])"
    r"(?:/[\w\-./?=&#%]*[\w/])?",
    re.I,
)


def load_lexicon():
    lex = {}
    for p in (os.path.join(HERE, "lexicon.es.json"), "lexicon.json"):
        if os.path.exists(p):
            lex.update({k.lower(): v for k, v in json.load(open(p, encoding="utf8")).items() if not k.startswith("_") and v})
    affix = {k: v for k, v in lex.items() if k[0] in "./"}
    lex = {k: v for k, v in lex.items() if k[0] not in "./"}
    rx = re.compile(r"(?<!\w)(?:" + "|".join(re.escape(k) for k in sorted(lex, key=len, reverse=True)) + r")(?!\w)", re.I)
    word = lambda t: rx.sub(lambda m: lex[m.group(0).lower()], t)

    def url(m):
        tok = word(m.group(0))
        for k in sorted((k for k in affix if k != "/"), key=len, reverse=True):
            tok = re.sub(re.escape(k) + r"(?![\w])", affix[k], tok, flags=re.I)
        tok = re.sub(r"(?<=\w)\.(?=\w)", " punto ", tok)
        tok = re.sub(r"/+", affix.get("/", " "), tok).replace("-", " ")
        return re.sub(r"\s+", " ", tok).strip()

    return lambda t: word(URL_RE.sub(url, t))


def trim(s):
    # recorta el silencio de cabeza y cola (Kokoro deja aire variable) y deja 0.1 s de cola
    idx = np.where(np.abs(s) > 0.01)[0]
    return s[max(0, idx[0] - 240): idx[-1] + 2400] if len(idx) else s


class Voice:
    def __init__(self, voice="em_santa", lang="es-419"):
        self.k = Kokoro(f"{CACHE}/models/kokoro-v1.0.onnx", f"{CACHE}/voices/voices-v1.0.bin")
        self.voice, self.lang, self.say = voice, lang, load_lexicon()

    def __call__(self, text, speed=1.0):
        s, _ = self.k.create(self.say(text), voice=self.voice, speed=speed, lang=self.lang)
        return trim(s)


def from_script(path, only):
    sc = json.load(open(path, encoding="utf8"))
    v = sc.get("voice", {})
    tts = Voice(v.get("voice", "em_santa"), v.get("lang", "es-419"))
    os.makedirs("voice", exist_ok=True)
    for scene in sc["scenes"]:
        for line in scene["lines"]:
            if only and line["id"] not in only:
                continue
            s = tts(line["text"], v.get("speed", 1.0))
            sf.write(f"voice/{line['id']}.wav", s, SR, subtype="PCM_16")
            print(f"{line['id']:6} {len(s)/SR:5.2f}s  {tts.say(line['text'])}")


def dub(tsv, out, total=None):
    rows = [l.rstrip("\n").split("\t", 1) for l in open(tsv, encoding="utf8") if l.strip()]
    rows = [(float(t), x) for t, x in rows]
    total = total or rows[-1][0] + 8
    tts = Voice()
    buf = np.zeros(int((total + 10) * SR), np.float32)
    cursor, worst = 0.0, 0.0
    for i, (t, text) in enumerate(rows):
        start = max(t, cursor + 0.08)
        nxt = rows[i + 1][0] if i + 1 < len(rows) else total - 0.3
        s, sp = tts(text), 1.0
        if len(s) / SR > nxt - start:  # no cabe: acelera sólo esta frase
            sp = min(MAX_SPEED, round(len(s) / SR / max(nxt - start, 0.1) + 0.01, 2))
            s = tts(text, sp)
        a = int(start * SR); buf[a:a + len(s)] += s
        cursor = start + len(s) / SR; worst = max(worst, start - t)
        print(f"{i:3} x{sp:.2f} orig {t:7.2f} entra {start:7.2f} termina {cursor:7.2f}  {text[:60]}")
    sf.write(out, buf[: int(max(total, cursor) * SR)], SR, subtype="PCM_16")
    print(f"→ {out} · atraso máximo contra el original {worst:.2f} s" + ("  ⚠️ revisa la sincronía" if worst > 0.6 else ""))


if __name__ == "__main__":
    a = sys.argv[1:]
    if not a:
        sys.exit(__doc__)
    if a[0] == "--dub":
        tot = float(a[a.index("--total") + 1]) if "--total" in a else None
        dub(a[1], a[2], tot)
    else:
        from_script(a[0], set(a[1:]))
