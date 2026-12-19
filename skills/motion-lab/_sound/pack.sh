#!/usr/bin/env bash
# Junta un estilo con el motor de sonido para publicarlo: en el repo hay UNA copia, en el paquete va adentro.
#   pack.sh <estilo> <carpeta de salida>      luego: gs/scripts/video-bench-template.sh <carpeta de salida> <estilo>
set -euo pipefail
L=$(cd "$(dirname "$0")/.." && pwd); SRC="$L/$1/film"; OUT=$2
[ -f "$SRC/film.html" ] || { echo "no existe el estilo $1" >&2; exit 1; }
[ ! -e "$OUT" ] || { echo "$OUT ya existe" >&2; exit 1; }
mkdir -p "$OUT"; rsync -a --exclude node_modules --exclude voice --exclude __pycache__ --exclude .DS_Store "$SRC/" "$OUT/"
mkdir -p "$OUT/tools/_sound"; rsync -a "$L/_sound/sound.py" "$L/_sound/sounds.json" "$L/_sound/files" "$OUT/tools/_sound/"
echo "$OUT · $(du -sh "$OUT" | cut -f1)"
