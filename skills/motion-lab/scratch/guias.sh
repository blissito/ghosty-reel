#!/usr/bin/env bash
# Copia a la plantilla las guías de la skill del CLI (`idea-to-reel`) y la de curvas, tal cual: una sola fuente, sin versiones aparte.
# Correrlo antes de publicar la plantilla.  Uso: ./guias.sh <ghosty-studio/public/skills/idea-to-reel>
set -euo pipefail
cd "$(dirname "$0")"; K=$1
for f in guion estilo interfaz voz; do cp "$K/ref/$f.md" "film/guias/$f.md"; done
cp "$K/templates/estilos/ESTILOS.md" film/guias/estilos.md
cp ../spring-curves/SKILL.md film/guias/curvas.md
# El estilo de la casa no viaja: con él, todo lo de FixterGeek (y lo que se le parece) salía negro, con Poppins y pregunta de apertura (bliss, 23-dic-2026)
python3 - film/guias/estilos.md film/guias/estilo.md <<'PY'
import re, sys
a, b = sys.argv[1:]
t = open(a).read(); t = re.sub(r"## casa — .*?(?=\n## )", "", t, flags=re.S).replace("\n\n\n", "\n\n").replace("alambre menta sobre\n`#0E1317`", "alambre claro sobre\nfondo oscuro"); open(a, "w").write(t)
t = open(b).read(); t = re.sub(r"\n- \*\*\(casa\).*?(?=\n- |\n\n)", "", t, flags=re.S); t = re.sub(r" \*\*El estilo `casa` es sólo.*?siempre\.", "", t, flags=re.S); open(b, "w").write(t)
assert "0E1317" not in open(a).read() + t and "(casa)" not in t
PY
