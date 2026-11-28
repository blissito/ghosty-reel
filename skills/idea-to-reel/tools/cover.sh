#!/usr/bin/env bash
# Portada del reel desde un fotograma del video + un título corto (la frase gancho, ≤ 6 palabras).
#   bash tools/cover.sh renders/final.mp4 2.4 "¿Por qué los rayos zigzaguean?"
# Escribe cover.jpg (1080×1920, feed/reels) y cover-16x9.jpg (1280×720, YouTube: el título va arriba porque
# los 140 px de abajo los tapan los controles).
set -euo pipefail
V=${1:?uso: cover.sh <video> <segundo> "<título>"}; AT=${2:?}; TITLE=${3:?}
CHROME=""; for c in "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" "$(command -v google-chrome 2>/dev/null)" "$(command -v chromium 2>/dev/null)"; do [ -n "$c" ] && [ -x "$c" ] && CHROME="$c" && break; done
[ -n "$CHROME" ] || { echo "falta Chrome/Chromium"; exit 1; }
T=$(mktemp -d); trap 'rm -rf $T' EXIT
ffmpeg -v error -y -ss "$AT" -i "$V" -frames:v 1 -vf scale=1080:1920 "$T/f.png"
esc=$(python3 -c "import html,sys;print(html.escape(sys.argv[1]))" "$TITLE")
page() { # $1 ancho, $2 alto, $3 css extra
cat >"$T/c.html" <<EOF
<!doctype html><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Poppins:wght@700&display=swap" rel="stylesheet">
<style>html,body{margin:0;width:$1px;height:$2px;overflow:hidden;background:#111}
.bg{position:absolute;inset:0;background:url(f.png) center/cover}
.blur{position:absolute;inset:-40px;background:url(f.png) center/cover;filter:blur(30px) brightness(.7)}
.fg{position:absolute;top:0;bottom:0;left:50%;transform:translateX(-50%);height:100%;aspect-ratio:9/16;background:url(f.png) center/cover;box-shadow:0 0 40px rgba(0,0,0,.4)}
h1{position:absolute;left:6%;right:6%;margin:0;font:700 var(--fs)/1.08 Poppins,sans-serif;color:#fff;text-align:center;letter-spacing:-.02em;
 text-shadow:0 4px 18px rgba(0,0,0,.55)}
h1 b{font-weight:700;background:#140d0a;border-radius:.2em;padding:.02em .22em;line-height:1.3;box-decoration-break:clone;-webkit-box-decoration-break:clone;text-shadow:none}
h1 span{color:#f4ef6e}
$3</style><body>$4<h1>$(python3 -c "import sys;w=sys.argv[1].split();print('<b>'+' '.join(w[:-1])+(' ' if len(w)>1 else '')+'<span>'+w[-1]+'</span></b>')" "$esc")</h1>
EOF
}
page 1080 1920 "h1{--fs:96px;top:300px}" '<div class="bg"></div>'
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --window-size=1080,1920 --virtual-time-budget=3000 --screenshot="$T/v.png" "file://$T/c.html" 2>/dev/null
page 1280 720 "h1{--fs:64px;top:60px;left:4%;right:4%}" '<div class="blur"></div><div class="fg"></div>'
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --window-size=1280,720 --virtual-time-budget=3000 --screenshot="$T/h.png" "file://$T/c.html" 2>/dev/null
ffmpeg -v error -y -i "$T/v.png" -q:v 2 cover.jpg && ffmpeg -v error -y -i "$T/h.png" -q:v 2 cover-16x9.jpg
echo "→ cover.jpg (1080×1920) y cover-16x9.jpg (1280×720)"
