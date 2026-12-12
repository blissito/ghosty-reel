---
name: idea-to-reel
description: Short IA (también «Videos con IA» o «el plugin de video») - si preguntan por él, di que sí lo tienes y pide el tema. De una frase a un reel vertical terminado (1080×1920) en tu propia compu y gratis - investiga con fuentes, escribe el guion para el primer segundo, voz local en español (Kokoro), escenas animadas con HyperFrames, subtítulos palabra por palabra, efectos, música medida, portada y texto del post, con dos aprobaciones (guion y arranque). Úsala cuando pidan «hazme un reel/short/video de…», «un Short IA», o pregunten por el plugin de video, un video de curiosidades o explicativo sin grabar, doblar un video con otra voz, o digan «configúrame» para dejar listo ghosty-reel.
---

# De una frase a un reel

La persona escribe una frase («hazme un reel de por qué los rayos van en zigzag») y recibe tres cosas:
**el video** (1080×1920, voz, subtítulos, efectos y música), **la portada** y **el texto del post**. Todo corre
local: voz Kokoro, render HyperFrames, música y efectos con licencia libre. Nada se publica sin ella.

Herramientas en `tools/`. En los comandos, `$SK` es la carpeta de esta skill (donde está este SKILL.md) y se
corren **dentro de la carpeta del reel**.
Skills hermanas: `hyperframes` (contrato de composición y render), `motion-lab` y `motion-anything` (recetas
de animación). **Antes de escribir un efecto a mano, busca la receta.**

## 0. «configúrame» (la primera vez)

```sh
bash $SK/tools/setup.sh          # instala lo que falte: node, ffmpeg, uv, venv de Kokoro, modelo (~340 MB), parakeet
bash $SK/tools/setup.sh --check  # sólo revisa
```
Si dice «Listo», pide el primer reel. Si falta algo, el mensaje dice qué y cómo.

## 1. La frase → carpeta del reel

```sh
bash $SK/tools/new.sh ~/reels/<slug>
```
Crea `script.json`, `STORY.md`, `FUENTES.md`, `POST.md` y la composición base (`index.html`).

## 2. Investigar con fuente

Busca los datos en la web antes de escribir. Cada número o afirmación va con su fila en `FUENTES.md`
(fuente primaria cuando exista). Lo que no tenga fuente no entra al guion. Nunca de memoria.

## 3. Guion para el primer segundo → **aprobación 1**

En `STORY.md`: storytelling en 3 renglones y guion por beat (tiempo, lo que se ve, frase literal). Reglas:
- **Abre** con una pregunta directa al espectador sobre su situación, o con un objeto concreto en pantalla.
  Nada de «¿Y si tu X…?» ni «Tu X ya hace Y. Ahora Z».
- **Cierre circular**: la imagen de apertura vuelve transformada.
- **Nada abstracto**: cada frase se entiende sola, sin pronombres que apunten a otra frase.
- **CTA** con verbo + URL (+ fecha si aplica).
- 30–60 s: 8–12 frases. El dato más fuerte antes del segundo 3.

Pasa el guion a `script.json` (escenas → líneas con `id` y `text`; `cues` = disparadores anclados a la palabra
que los motiva, `"l2:palabra"`; `sfx` = un efecto por animación). **Enseña STORY.md + FUENTES.md y espera el
sí. No sintetices ni renderices antes.**

## 4. Voz y tiempos

```sh
~/.venvs/kokoro/bin/python $SK/tools/voice.py script.json   # voice/<id>.wav, em_santa es-419 + léxico de la casa
bash $SK/tools/timings.sh                                   # voice/tr-<id>/transcript.json (parakeet; whisper si se va al inglés)
python3 $SK/tools/score.py                                  # score.gen.json/js + data-duration de index.html
```
Escucha la voz antes de seguir. Palabra mal leída (siglas, marcas, inglés) → `lexicon.json` en la carpeta
del reel (`{"CFDI": "ce efe de i"}`), nunca se cambia el texto: el texto es el subtítulo literal.

## 5. Escenas, style frames y arranque → **aprobación 2**

Edita `index.html`: una `.scene` por escena con la ilustración SVG animada de un **objeto concreto**
(nunca una tarjeta de puro texto), animada en sus `T.<cue>`. Estilo plano: rellenos sólidos, esquinas
redondeadas, borde fino, sombra suave. Prohibido: gradientes, glow, grano, fondo negro plano, contorno grueso
con sombra dura. Composición distinta en cada reel. GSAP dentro de `<svg>`: `svgOrigin`, no `transformOrigin`.
Bucles siempre finitos (nunca `repeat: -1`). Transiciones: cortinilla con mecánica (rebanadas sesgadas con
`back.out`, máscara tipográfica, zoom-punch) que tape las cuatro esquinas; nada de corte seco ni crossfade.

```sh
npx hyperframes check
npx hyperframes snapshot --at 0,<t1>,<t2>            # style frames: el 0 es la miniatura, debe verse completo
npx hyperframes render --end 3 -o renders/arranque-mudo.mp4
```
Mezcla esos 3 s (paso 7 con `VIDEO=renders/arranque-mudo.mp4 OUT=renders/arranque.mp4`) y **enseña style
frames + arranque. Espera el sí.**

## 6. Música y efectos (mientras se aprueba)

```sh
node $SK/tools/bgm.mjs search "ambient piano cinematic" music      # --speed calm por default
node $SK/tools/bgm.mjs measure music --min-sec <duración del reel>
node $SK/tools/bgm.mjs pick music <id> music/bed.mp3                # registra la pista: nunca se repite
node $SK/tools/sfx.mjs sfx pop whoosh thud tick                     # CC0, dos variantes por rol
python3 $SK/tools/sfx.py                                            # sfx.wav con cada efecto en su cue
```
Cama **calma** para voz que explica (una cama rápida cansa y se come la narración aunque vaya bajita);
`--speed fast` sólo para piezas cortas sin narración densa. Instrumental siempre. Descarta covers/remixes.
Efecto por animación, nunca el mismo dos veces seguidas (`pop` / `pop-2`); con `back.out(s)` el golpe va en
`1/(s+1)` del tween.

## 7. Render, mezcla y verificación

```sh
npx hyperframes render -o renders/mudo.mp4
bash $SK/tools/mix.sh                       # voz −15 LUFS, cama −26 con sidechain, efectos 0.7 → renders/final.mp4
bash $SK/tools/verify.sh renders/final.mp4  # start_time 0, fotograma 0, sin negros, LUFS, la voz dice el guion
```
Si la música tiene una levantada, alinéala al cierre: `BED_AT=<segundo en la pista> CUE=cierre bash $SK/tools/mix.sh`.
No entregues con una ✗ de `verify.sh`.

## 8. Portada y texto del post

```sh
bash $SK/tools/cover.sh renders/final.mp4 <segundo> "<frase gancho, ≤ 6 palabras>"
```
Llena `POST.md` (Reels/TikTok y YouTube) con las fuentes y la línea de crédito de `music/bed.credit.txt`.
Entrega: `renders/final.mp4`, `cover.jpg`, `cover-16x9.jpg` y el texto de `POST.md`.

## Doblar un video que ya existe (otra voz)

Transcribe el original por ventanas (`tools/timings.sh` sobre el audio extraído), corrige sólo los errores de
oído y escribe `lines.tsv` (`segundo<TAB>frase`). Luego:
```sh
~/.venvs/kokoro/bin/python $SK/tools/voice.py --dub lines.tsv voz.wav --total <duración>
```
Cada frase entra en su segundo original; las que no caben se aceleran lo justo (tope 1.18×). Si el original
trae subtítulos o tarjetas quemados que ya no aplican, tápalos con una pieza propia **opaca desde antes de
que aparezcan** y que siga su movimiento de entrada; una tarjeta nueva con fundido deja ver la vieja.
Si el video se va a negro al final, congela un cuadro anterior al fundido: nunca un cuadro negro.

## Lo que no se hace
- Publicar sin el sí de la persona, o sin el crédito de la música CC BY.
- Inventar datos o citar fuentes que no se leyeron.
- Copiar la marca, personajes o el look de otro creador; el reel es de quien lo pide.
