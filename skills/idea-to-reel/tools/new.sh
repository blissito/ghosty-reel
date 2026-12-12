#!/usr/bin/env bash
# Arranca un reel nuevo: carpeta con la composición base, script.json de ejemplo y los documentos del flujo.
#   bash tools/new.sh ~/reels/rayos-zigzag
set -euo pipefail
SK="$(cd "$(dirname "$0")/.." && pwd)"; D=${1:?uso: new.sh <carpeta>}
[ -e "$D/script.json" ] && { echo "$D ya tiene un reel"; exit 1; }
mkdir -p "$D"/{voice,music,sfx,renders,assets}
cp "$SK/templates/composition/index.html" "$D/"
# GSAP y fuentes locales (gsap 3.14.2, Poppins 600/700, Inter variable; licencias en templates/composition/licencias/)
cp "$SK/templates/composition/assets/"* "$D/assets/"
cp "$SK/templates/ghosty/rig.js" "$D/assets/rig.js" 2>/dev/null || true
cp "$SK/templates/"{script.json,STORY.md,FUENTES.md,POST.md} "$D/"
cat >"$D/hyperframes.json" <<'EOF'
{ "$schema": "https://hyperframes.heygen.com/schema/hyperframes.json", "paths": { "assets": "assets" }, "authoringSkill": "hyperframes" }
EOF
# avatar de la tarjeta de cierre: cámbialo por el logo de quien publica (sin repintarlo)
[ -f "$D/assets/avatar.png" ] || cp "$SK/templates/composition/avatar.png" "$D/assets/avatar.png" 2>/dev/null || true
printf "music/\nsfx/\nvoice/\nrenders/\n*.wav\n" >"$D/.gitignore"
echo "Listo: $D. Sigue el flujo de SKILL.md desde «1. La frase»."
