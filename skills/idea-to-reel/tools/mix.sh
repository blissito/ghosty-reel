#!/usr/bin/env bash
# Montaje final: render mudo de HyperFrames + voz (cada pista en su segundo de score.gen.json) + cama + efectos.
#   bash tools/mix.sh                         # renders/mudo.mp4 + music/bed.mp3 + sfx.wav → renders/final.mp4
#   BED_AT=55.7 CUE=cierre bash tools/mix.sh  # corre la cama para que su levantada (segundo 55.7 de la pista)
#                                             # caiga justo en la escena «cierre» (o en el cue T.cierre)
# Estándar de la casa: voz −15 LUFS, cama −26 LUFS agachada con sidechain (llave = la voz sola), efectos 0.7
# (ya aplicado en sfx.py). apad=whole_dur en cada entrada, nunca -shortest; ganancia fija medida + alimiter,
# nada de loudnorm al final (bombea y en 192 kHz hace cosas raras).
set -euo pipefail
VIDEO=${VIDEO:-renders/mudo.mp4}; BED=${BED:-music/bed.mp3}; OUT=${OUT:-renders/final.mp4}
DUR=$(python3 -c "import json;print(json.load(open('score.gen.json'))['duration'])")
OFF=0
if [ -n "${BED_AT:-}" ]; then
  AT=$(python3 -c "import json;s=json.load(open('score.gen.json'));c='${CUE:-}';print(s['T'].get(c) or next(x['t0'] for x in s['scenes'] if x['id']==c))")
  OFF=$(python3 -c "print(max(0, round(${BED_AT} - ${AT}, 3)))")
fi
TMP=$(mktemp -d); trap 'rm -rf $TMP' EXIT
python3 - "$TMP" <<'PY'
import json, subprocess, sys
tmp = sys.argv[1]; s = json.load(open("score.gen.json")); v = s["voice"]
ins = sum([["-i", x["file"]] for x in v], [])
fc = "".join(f"[{i}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={int(round(x['t']*1000))}:all=1,apad=whole_dur={s['duration']}[v{i}];" for i, x in enumerate(v))
fc += "".join(f"[v{i}]" for i in range(len(v))) + f"amix=inputs={len(v)}:normalize=0:duration=longest[a]"
subprocess.run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", fc, "-map", "[a]", "-t", str(s["duration"]), f"{tmp}/voice.wav"], check=True)
PY
FADE=$(python3 -c "print(round(${DUR}-1.6,3))")
ffmpeg -v error -y -ss "$OFF" -t "$DUR" -i "$BED" -af "aresample=48000,aformat=channel_layouts=stereo,afade=t=in:d=0.25,afade=t=out:st=${FADE}:d=1.6" "$TMP/bed.wav"
[ -f sfx.wav ] || ffmpeg -v error -y -f lavfi -i anullsrc=r=48000:cl=stereo -t "$DUR" sfx.wav
lufs() { ffmpeg -hide_banner -i "$1" -af ebur128 -f null - 2>&1 | awk '/^ +I:/{print $2}' | tail -1; }
gain() { python3 -c "print(round($1 - ($2), 2))"; }
GV=$(gain -15 "$(lufs "$TMP/voice.wav")"); GB=$(gain -26 "$(lufs "$TMP/bed.wav")")
echo "ganancias: voz ${GV} dB · cama ${GB} dB (desde el s ${OFF} de la pista) · efectos 0.7"
ffmpeg -v error -y -i "$TMP/voice.wav" -i "$TMP/bed.wav" -i sfx.wav -filter_complex "\
[0:a]volume=${GV}dB,apad=whole_dur=${DUR},asplit=2[v][key];\
[1:a]volume=${GB}dB,apad=whole_dur=${DUR}[b];\
[b][key]sidechaincompress=threshold=0.02:ratio=6:attack=20:release=400[bd];\
[2:a]aresample=48000,aformat=channel_layouts=stereo,apad=whole_dur=${DUR}[x];\
[v][bd][x]amix=inputs=3:normalize=0:duration=longest[a]" -map "[a]" -t "$DUR" "$TMP/pre.wav"
G=$(gain -14.5 "$(lufs "$TMP/pre.wav")")
mkdir -p "$(dirname "$OUT")"
ffmpeg -v error -y -i "$VIDEO" -i "$TMP/pre.wav" -filter_complex "[1:a]volume=${G}dB,alimiter=limit=0.84:level=false,aresample=48000[a]" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 256k -movflags +faststart "$OUT"
echo "→ $OUT · LUFS $(lufs "$OUT")  (ahora: bash tools/verify.sh $OUT)"
