#!/bin/bash
# Arma la muestra con el motor de ../film. Uso: build.sh <carpeta de salida> (las voces: <salida>/voice/<id>.wav)
set -e; cd "$(dirname "$0")"; mkdir -p "$1"; cp -R ../film/. "$1/"; cp film.html lines.json "$1/"; cp assets/* "$1/assets/"; node "$1/tools/build.mjs"
