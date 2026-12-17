#!/usr/bin/env bash
# Verificación sobre el ARCHIVO ENTREGADO (nunca sobre snapshots ni intermedios).
#   bash tools/verify.sh renders/final.mp4 [script.json]
# Revisa: arranca en 0 (start_time), fotograma 0 completo (lo guarda como verif-frame0.png: es la miniatura),
# ningún tramo negro, cuadros sueltos (aviso; la prueba fina es tools/parpadeo.py --en), volumen final, y —con script.json— transcribe el video y lo compara con el guion.
set -uo pipefail
F=${1:?uso: verify.sh <video> [script.json]}; S=${2:-script.json}; MAL=0
st=$(ffprobe -v error -show_entries stream=start_time -of csv=p=0 "$F" | sort -u | tr '\n' ' ')
[ "$(echo $st | tr ' ' '\n' | grep -vc '^0.000000$')" = 0 ] && echo "✓ start_time 0" || { echo "✗ start_time: $st"; MAL=1; }
ffmpeg -v error -y -i "$F" -frames:v 1 verif-frame0.png && echo "✓ fotograma 0 → verif-frame0.png (míralo: es la miniatura)"
neg=$(ffmpeg -hide_banner -i "$F" -vf blackdetect=d=0.05:pix_th=0.08 -an -f null - 2>&1 | grep -o "black_start:[0-9.]* black_end:[0-9.]*")
[ -z "$neg" ] && echo "✓ sin cuadros negros" || { echo "✗ negros: $neg"; MAL=1; }
python3 -c "import numpy" 2>/dev/null && python3 "$(dirname "$0")/parpadeo.py" "$F" | sed "s#$F: ##" || echo "  (sin numpy: no se buscaron cuadros sueltos; tools/parpadeo.py)"
echo "  LUFS $(ffmpeg -hide_banner -i "$F" -af ebur128 -f null - 2>&1 | awk '/^ +I:/{print $2}' | tail -1) (meta ≈ −14.5)"
echo "  $(ffprobe -v error -show_entries stream=codec_type,width,height,duration -of compact "$F" | tr '\n' ' ')"
if [ -f "$S" ]; then
  T=$(mktemp -d); ffmpeg -v error -y -i "$F" -ac 1 -ar 16000 "$T/a.wav"
  npx hyperframes transcribe "$T/a.wav" --engine parakeet --json >/dev/null 2>&1
  python3 - "$T/transcript.json" "$S" <<'PY'
import json, sys, difflib, re
w = json.load(open(sys.argv[1])); w = w if isinstance(w, list) else w["words"]
sc = json.load(open(sys.argv[2], encoding="utf8"))
n = lambda t: re.sub(r"[^\wáéíóúñü ]", "", t.lower()).split()
heard = n(" ".join(x["text"] for x in w))
want = n(" ".join(l["text"] for s in sc["scenes"] for l in s["lines"]))
# se compara letra por letra sin espacios: «zig zag» = «zigzag», «gostireel» ≈ «ghosty reel»
r = difflib.SequenceMatcher(None, "".join(want), "".join(heard), autojunk=False).ratio()
print(f"{'✓' if r > 0.85 else '✗'} la voz dice el guion: {r:.0%} de coincidencia (las cifras se oyen como número: revisa abajo a ojo)")
for op, a, b, c, d in difflib.SequenceMatcher(None, want, heard).get_opcodes():
    if op != "equal": print(f"   guion «{' '.join(want[a:b])}» → se oyó «{' '.join(heard[c:d])}»")
sys.exit(0 if r > 0.85 else 1)
PY
  [ $? = 0 ] || MAL=1
  rm -rf "$T"
fi
exit $MAL
