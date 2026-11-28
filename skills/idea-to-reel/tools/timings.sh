#!/usr/bin/env bash
# Tiempos palabra por palabra de cada pista de voz: voice/<id>.wav → voice/tr-<id>/transcript.json
# Parakeet detecta el español solo (no le pases -l ni -m: lo regresan a whisper). Si una pista sale con
# inglés inventado (pasa en tramos técnicos), se repite esa pista con whisper large-v3 -l es.
#   bash tools/timings.sh            # todas las pistas de voice/
#   bash tools/timings.sh l3 l7      # sólo esas
set -euo pipefail
ids=("$@"); [ ${#ids[@]} -eq 0 ] && ids=($(ls voice/*.wav | xargs -n1 basename | sed 's/\.wav$//'))
for id in "${ids[@]}"; do
  d="voice/tr-$id"; mkdir -p "$d"; cp "voice/$id.wav" "$d/clip.wav"
  npx hyperframes transcribe "$d/clip.wav" --engine parakeet --json >"$d/run.json" 2>/dev/null || true
  # ¿se fue al inglés? más de 8 % de palabras funcionales inglesas = repetir con whisper en español
  en=$(python3 - "$d/transcript.json" <<'PY'
import json, sys
try: w = json.load(open(sys.argv[1]))
except Exception: print(1); sys.exit()
w = w if isinstance(w, list) else w.get("words", [])
EN = {"the", "and", "you", "is", "of", "that", "it", "to", "in", "this", "with", "for", "are"}
n = sum(x["text"].strip(".,¿?¡!").lower() in EN for x in w)
print(1 if not w or n / len(w) > 0.08 else 0)
PY
)
  if [ "$en" = 1 ]; then
    npx hyperframes transcribe "$d/clip.wav" --engine whisper -m large-v3 -l es --json >"$d/run.json" 2>/dev/null
    eng=whisper
  else eng=parakeet; fi
  printf "%-6s %-8s %s\n" "$id" "$eng" "$(python3 -c "import json;w=json.load(open('$d/transcript.json'));w=w if isinstance(w,list) else w['words'];print(' '.join(x['text'].strip() for x in w))")"
  rm -f "$d/clip.wav"
done
