#!/usr/bin/env bash
# Genera .well-known/skills/ a partir de skills/*/ para que `npx skills add <url>` lo encuentre.
set -euo pipefail
OUT="${1:-_site}"
rm -rf "$OUT" && mkdir -p "$OUT/.well-known/skills"
entries=""
# Cambia la línea de la marca por el texto. Va por archivo: Linux no deja pasar más de 128 KB en un argumento.
insert() { local tmp; tmp=$(mktemp); printf '%s\n' "$2" > "$tmp"; awk -v mark="$1" -v src="$tmp" '{ if (index($0,mark)) { while ((getline line < src) > 0) print line } else print }' "$3"; rm -f "$tmp"; }
for dir in skills/*/; do
  name=$(basename "$dir")
  cp -R "$dir" "$OUT/.well-known/skills/$name"
  desc=$(awk '/^---/{c++; next} c==1 && /^description:/{sub(/^description:[ ]*/,""); print; exit}' "$dir/SKILL.md")
  files=$(cd "$dir" && find . -type f | sed 's#^\./##' | sort | jq -R . | jq -sc .)
  entries="$entries$(jq -nc --arg n "$name" --arg d "$desc" --argjson f "$files" '{name:$n,description:$d,files:$f}'),"
done
echo "{\"skills\":[${entries%,}]}" | jq . > "$OUT/.well-known/skills/index.json"
touch "$OUT/.nojekyll"
cp assets/og.png "$OUT/og.png"; # videos de producciones: se sirven desde Pages para verlos sin salir del sitio
mkdir -p "$OUT/v"; for f in fabrica-reel/docs/fabrica-reel.mp4 partitura-reel/docs/partitura-reel.mp4 harness-reel/docs/harness-reel.mp4; do [ -f "$f" ] && cp "$f" "$OUT/v/"; done
mkdir -p "$OUT/shorts"; cp assets/shorts/*.mp4 assets/shorts/*.jpg "$OUT/shorts/"   # shorts del taller y de eve
mkdir -p "$OUT/guia"; cp assets/guia/*.jpg "$OUT/guia/"   # preview de la guía PDF
cp assets/harness-frame.jpg assets/hero.mp4 assets/hero-poster.jpg assets/partitura.mp4 assets/partitura-poster.jpg "$OUT/"   # meta imagen y poster del reel

# Galería de motion-lab: una página con el preview en video de cada receta y link a su SKILL.md
if [ -d skills/motion-lab ]; then
  mkdir -p "$OUT/motion-lab"
  tiles=""; seen=""
  fresh="beat-surge ink-world paper-cut spring-curves desk-in-a-click show-dont-tell pixel-springs"   # lo nuevo va primero y con etiqueta
  count=$(ls -d skills/motion-lab/*/SKILL.md | wc -l | tr -d ' ')
  for n in $fresh $(for r in skills/motion-lab/*/; do basename "$r"; done); do
    r="skills/motion-lab/$n"; [ -f "$r/SKILL.md" ] || continue
    case " $seen " in *" $n "*) continue;; esac; seen="$seen $n"
    tag=""; case " $fresh " in *" $n "*) tag="<span class=\"new\">Nuevo</span>";; esac
    # la descripción del frontmatter puede ser multilínea (description: |); se juntan las líneas indentadas
    d=$(awk '/^---/{c++; next} c==1 && /^description:/{ if ($0 ~ /\|[ ]*$/) {m=1; next} sub(/^description:[ ]*/,""); print; exit } m && /^[ ]+/{sub(/^[ ]+/,""); printf "%s ", $0; next} m{exit}' "$r/SKILL.md" | sed 's/ *$//')
    v=""; [ -f "$r/preview.mp4" ] && v="<video src=\"../.well-known/skills/motion-lab/$n/preview.mp4\" poster=\"../.well-known/skills/motion-lab/$n/preview.png\" muted loop playsinline preload=\"metadata\"></video>"
    tiles="$tiles<a class=\"tile\" href=\"../.well-known/skills/motion-lab/$n/SKILL.md\"><div class=\"media\">$v</div><div class=\"body\"><h3>$n$tag</h3><p>$d</p></div></a>"
  done
  insert "<!--TILES-->" "$tiles" scripts/gallery-template.html | sed "s/{{COUNT}}/$count/g" > "$OUT/motion-lab/index.html"
fi

# La página: plantilla + una tarjeta por skill, con links a sus archivos
cards=$(jq -r '.skills[] as $s | ($s.files|length) as $n
  | "<div class=\"skill\"><h3>\($s.name)</h3><p>\($s.description)</p>"
  + (if $n > 12 then "<details class=\"files-wrap\"><summary>\($n) archivos</summary>" else "" end)
  + "<div class=\"files\">" + ([$s.files[] | "<a href=\".well-known/skills/\($s.name)/\(.)\">\(.)</a>"] | join(" ")) + "</div>"
  + (if $n > 12 then "</details>" else "" end) + "</div>"' "$OUT/.well-known/skills/index.json" | tr -d "\n")
insert "<!--SKILLS-->" "$cards" scripts/pages-template.html > "$OUT/index.html"
cat "$OUT/.well-known/skills/index.json"
