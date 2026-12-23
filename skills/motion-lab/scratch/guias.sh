#!/usr/bin/env bash
# Copia a la plantilla las guías de la skill del CLI (`idea-to-reel`) y la de curvas, tal cual: una sola fuente, sin versiones aparte.
# Correrlo antes de publicar la plantilla.  Uso: ./guias.sh <ghosty-studio/public/skills/idea-to-reel>
set -euo pipefail
cd "$(dirname "$0")"; K=$1
for f in guion estilo interfaz voz; do cp "$K/ref/$f.md" "film/guias/$f.md"; done
cp "$K/templates/estilos/ESTILOS.md" film/guias/estilos.md
cp ../spring-curves/SKILL.md film/guias/curvas.md
