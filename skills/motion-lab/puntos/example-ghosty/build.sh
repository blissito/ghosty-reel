#!/bin/bash
# Arma la muestra con el motor de ../film. Uso: build.sh <carpeta de salida> (con voice/<id>.wav ya puestas ahí)
set -e; cd "$(dirname "$0")"; mkdir -p "$1"; cp -R ../film/. "$1/"; rm -f "$1"/assets/{taza.jpg,taza.png,concha.png,bolsa.png}; cp film.html lines.json "$1/"; cp assets/* "$1/assets/"; node "$1/tools/build.mjs"
