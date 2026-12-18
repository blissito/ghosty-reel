#!/bin/bash
# Arma la muestra con el motor de ../film. Uso: build.sh <carpeta de salida>
set -e; cd "$(dirname "$0")"; mkdir -p "$1"; cp -R ../film/. "$1/"; cp film.html "$1/"; [ -d assets ] && cp assets/* "$1/assets/" || true; echo '[]' > "$1/lines.json"; node "$1/tools/build.mjs"
