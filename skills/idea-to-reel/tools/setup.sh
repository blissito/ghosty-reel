#!/usr/bin/env bash
# «configúrame»: deja la máquina lista para hacer reels con esta skill, en un solo paso.
# Idempotente: lo que ya está se salta. Con --check sólo reporta y no instala nada.
#   bash tools/setup.sh           # instala lo que falte
#   bash tools/setup.sh --check   # sólo revisa (sale 1 si falta algo)
set -uo pipefail
CHECK=0; [ "${1:-}" = "--check" ] && CHECK=1
VENV="${KOKORO_VENV:-$HOME/.venvs/kokoro}"
TTS="${KOKORO_CACHE:-$HOME/.cache/hyperframes/tts}"
REL="https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0"
FALTA=0
ok()   { printf "  ✓ %s\n" "$1"; }
mal()  { printf "  ✗ %s\n" "$1"; FALTA=1; }
paso() { printf "\n%s\n" "$1"; }
hay()  { command -v "$1" >/dev/null 2>&1; }
brew_o_aviso() { # instala con brew en Mac; en Linux sólo dice qué falta
  if [ $CHECK = 1 ]; then mal "$1 no está"; return; fi
  if hay brew; then brew install "$2" && ok "$1 instalado" || mal "$1: falló brew install $2"
  else mal "$1 no está: instálalo con el gestor de paquetes de tu sistema ($2)"; fi
}

paso "1. Herramientas base"
hay node && [ "$(node -p 'process.versions.node.split(".")[0]')" -ge 20 ] && ok "node $(node -v)" || brew_o_aviso "node ≥ 20" node
hay ffmpeg && ok "ffmpeg" || brew_o_aviso ffmpeg ffmpeg
hay uv && ok "uv" || { if [ $CHECK = 1 ]; then mal "uv no está"; else curl -LsSf https://astral.sh/uv/install.sh | sh && export PATH="$HOME/.local/bin:$PATH" && ok "uv instalado"; fi; }
CHROME=""; for c in "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" "$(command -v google-chrome 2>/dev/null)" "$(command -v chromium 2>/dev/null)"; do [ -n "$c" ] && [ -x "$c" ] && CHROME="$c" && break; done
[ -n "$CHROME" ] && ok "Chrome (portadas)" || mal "Chrome/Chromium no está (lo usa tools/cover.sh)"

paso "2. Voz local (Kokoro, gratis y sin red al sintetizar)"
if [ -x "$VENV/bin/python" ] && "$VENV/bin/python" -c "import kokoro_onnx, soundfile, numpy" 2>/dev/null; then ok "venv $VENV"
elif [ $CHECK = 1 ]; then mal "falta el venv de Kokoro ($VENV)"
else uv venv "$VENV" && uv pip install --python "$VENV/bin/python" kokoro-onnx soundfile numpy && ok "venv $VENV creado"; fi
for f in models/kokoro-v1.0.onnx voices/voices-v1.0.bin; do
  # el modelo pesa ~310 MB y las voces ~27 MB: un archivo a medias se detecta por tamaño
  min=$([ "${f%%/*}" = models ] && echo 300000000 || echo 25000000)
  sz=$( [ -f "$TTS/$f" ] && wc -c <"$TTS/$f" | tr -d ' ' || echo 0)
  if [ "$sz" -ge "$min" ]; then ok "$f"
  elif [ $CHECK = 1 ]; then mal "falta $TTS/$f"
  else mkdir -p "$TTS/${f%%/*}" && printf "  … bajando %s\n" "$f" && curl -fL --progress-bar -o "$TTS/$f.part" "$REL/${f##*/}" && mv "$TTS/$f.part" "$TTS/$f" && ok "$f"; fi
done

paso "3. HyperFrames (escenas, render y transcripción)"
if npx --yes hyperframes --version >/dev/null 2>&1; then ok "hyperframes $(npx hyperframes --version 2>/dev/null)"; else mal "npx hyperframes no corre (¿node/npm?)"; fi
# Parakeet da los tiempos palabra por palabra en español sin pedir idioma; whisper queda de respaldo
if npx hyperframes models list 2>/dev/null | grep -qi "parakeet.*install"; then ok "parakeet"
elif [ $CHECK = 1 ]; then mal "falta el modelo parakeet (tiempos de palabra)"
else npx hyperframes models install parakeet >/dev/null 2>&1 && ok "parakeet instalado" || mal "no se pudo instalar parakeet"; fi

paso "4. Skills hermanas (recetas de animación)"
echo "  Si tu agente no las tiene: npx skills add https://blissito.github.io/ghosty-reel -y"
echo "  (trae motion-lab y motion-anything; HyperFrames trae su propia skill: npx hyperframes skills update)"

echo
if [ $FALTA = 0 ]; then echo "Listo. Pide tu primer reel: «hazme un reel de <tu idea>»."; else echo "Falta algo (arriba). Corre: bash tools/setup.sh"; fi
exit $FALTA
