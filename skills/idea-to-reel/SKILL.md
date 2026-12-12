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
**Guías de HyperFrames: viven DENTRO de esta skill, en `$SK/ref/`** (no son skills sueltas). Cuando una guía
diga «skill `hyperframes-core`», «/hyperframes-core» o `../hyperframes-core/…`, lee `$SK/ref/hyperframes-core/…`:
- contrato de composición y render → `$SK/ref/hyperframes/SKILL.md` y `$SK/ref/hyperframes-core/SKILL.md`
- animación (reglas, blueprints, GSAP/Lottie/Three) → `$SK/ref/hyperframes-animation/SKILL.md`
- keyframes, zooms, cámara → `$SK/ref/hyperframes-keyframes/SKILL.md`
- dirección de arte, paleta, tipografía → `$SK/ref/hyperframes-creative/SKILL.md`
- audio dentro de la composición → `$SK/ref/hyperframes-audio/SKILL.md`
- bloques listos (transiciones, títulos, charts) → `$SK/ref/hyperframes-registry/SKILL.md`
- CLI (check, snapshot, render) → `$SK/ref/hyperframes-cli/SKILL.md`
- piezas cortas de puro motion → `$SK/ref/motion-graphics/SKILL.md`; piezas largas → `$SK/ref/general-video/SKILL.md`
Léelas sólo cuando las necesites. Recetas de animación: `motion-lab` y `motion-anything` (ver abajo).
**Antes de escribir un efecto a mano, busca la receta.**


## Estilo: lo elige la persona

Antes del guion pregunta (o propón) el estilo del catálogo `$SK/templates/estilos/ESTILOS.md` (muro de celulares,
pasos con voz, sello de cómic, palabra a palabra…) y anótalo en `STORY.md` como `Estilo: <id>`. **El estilo de
la casa (`casa`) es sólo para contenido de FixterGeek o Ghosty**: a nadie más le impongas nuestra paleta, el
fondo animado, la ilustración plana ni a Ghosty. Lo que sigue marcado «(estilo casa)» vale sólo con
`Estilo: casa`; lo demás es calidad y vale siempre.

## Reglas de la casa (no dependen de que alguien las pida)

- **(estilo casa) Fondo animado todo el video**: deriva lenta, patrón o formas suaves que se mueven de principio a fin, con
  GSAP dentro de la timeline (seek-safe), en bucle **finito**: nunca `repeat: -1` ni `requestAnimationFrame`.
  `verify.sh` lo comprueba (diferencia de píxeles en una zona sólo de fondo entre 1 s y 8 s; `BG_BOX=w:h:x:y`
  si la esquina superior izquierda no es fondo). Nunca fondo negro plano.
- **(estilo casa) Ilustración plana**: rellenos sólidos, formas redondeadas, borde fino y sombra suave. Sin gradiente; glow sólo como acento, sin abusar;
  sin grano, nada de neo-brutalismo (contorno negro grueso, sombra dura desplazada).
- **Música sólo con `$SK/tools/bgm.mjs`** (o la skill `musica-cc`): ambos leen `musica-cc/scripts/vetadas.json` y
  `usadas.json`. Vetadas: «Little Tomcat», «Make Believe» de VITNE, «spaceman girly hips» y nada de rock. Antes de
  mezclar: `node <musica-cc>/scripts/check-pista.mjs music/<pista>.mp3` (✗ = elige otra). Nunca una pista que no
  salió de ahí.
- **La música entra suave** (fade de 1.2 s). En seco, con el golpe en el cuadro 0, sólo si el guion lo pide
  (`BED_IN=0`). Si la persona dice otra cosa en el chat, manda lo que diga.
- **Mezcla sólo con `$SK/tools/mix.sh`**, también sin voz (sin `score.gen.json` pasa a modo sin voz): voz −15 LUFS,
  cama **−26 LUFS** con `sidechaincompress` cuya llave es la voz sola, SFX al 0.7, ganancia fija medida con
  `ebur128` + `alimiter`, nunca `loudnorm` al final, `apad=whole_dur` en cada entrada, nunca `-shortest`.
- **No puedes oír: mide.** `verify.sh` da LUFS y RMS por ventana (arranque, CTA con `CTA=t0:dur`, cola) y, con
  `script.json`, transcribe la mezcla final con `npx hyperframes transcribe <wav> --engine parakeet --json` (sin
  `-l` ni `-m`) para comprobar que la voz se entiende sobre la cama. En la entrega di «medido, no oído» y los números.
- **(estilo casa) Paleta exacta por marca.** FixterGeek: fondo `#0E1317` (nunca `#0E1420`), menta `#85DDCB`, verde `#8DCF6E`,
  tinta `#F2F5F4`, gris `#7C8A8E`. `verify.sh` mide el color dominante (`BG_HEX`) y `caja.mjs` rechaza `#0E1420`.
- **(estilo casa) Ghosty siempre con el rig oficial** (`$SK/templates/ghosty/ghosty.html` + `rig.js`, el de los shorts aprobados):
  nunca quieto más de 1.2 s (idle todo el video + parpadeos y miradas) y **2–3 acciones del rig por escena**
  amarradas a la palabra de la voz (`sad` en el problema, `celebrate`+`coin` en la venta, `wave` en el CTA).
  `verify.sh` sigue su silueta en el MP4 y falla con un tramo quieto > 1.2 s. Usa `rig.cues` para los SFX.
- **Nada tapado (error, no aviso).** Marca al protagonista de cada escena con `data-role="hero"` y el fondo y la
  decoración con `data-role="bg"`. `caja.mjs frames` falla (franja magenta + texto rojo en el PNG) si: cualquier
  elemento se cruza con el hero (pastillas, textos, UI 2D sobre un objeto 3D), Ghosty queda cortado por el borde, o
  algo cae en las zonas que tapa TikTok (y 0–240, y 1400–1920, x 930–1080 entre y 880–1400). `render` exige que la
  última vista previa del MISMO proyecto haya salido ✓ (`.frames-ok`): pide frames de cada escena y de cada momento
  en que algo entra. Mueve a Ghosty con `rig.moveTo` en cada corte.
- **Escenas que se ven**: cada una queda completa y quieta ≥ 2.5 s antes de su cortinilla (0.6–0.9 s, mecánica de
  la piel que tapa las 4 esquinas). Un short de verdad dura 55–65 s con ≥ 3 escenas. SFX en cada animación.
- **Ghosty** es el asset oficial `https://formmy.app/logo.png` (o su vector dentro del rig): sin repintar, sin boca, sin placa de fondo. Personas
  y productos con foto generada (skill `image-studio`), nunca personas ilustradas.
- **Imágenes generadas para subir la calidad (no siempre, pero sí cuando un objeto se ve pobre en SVG)**: el
  objeto protagonista de una escena, íconos ricos, props, portadas o miniaturas (un calendario, un celular con su app,
  un carrusel, un producto) se piden con la tool `generate_image` en su `stage` por default (`sketch` = MAI Image Flash,
  rápido y barato; nunca `final`), con un prompt en el estilo de la piel (en casa: ilustración plana, rellenos sólidos,
  formas redondeadas, borde fino, sombra suave, sin gradiente ni grano, paleta de la marca) y luego `remove_background`
  para el PNG con alfa. El PNG se anima igual que un SVG (pop, flote, parallax, máscara) con GSAP/CSS. Lo simple y
  geométrico (flechas, checks, barras, subrayados) sigue en SVG. Nunca se genera a Ghosty ni los logos: van oficiales.
  **Presupuesto por reel: $1–2 MXN** (a 1K cada imagen con su fondo quitado cuesta ≈ $0.20 MXN → 4–8 imágenes;
  usa 1K salvo que el objeto llene la pantalla). Subir hasta **$5 MXN** sólo si una escena de verdad lo necesita, y
  se anota el porqué en `STORY.md`; nunca como costumbre. Pensadas desde el guion (anótalas en `STORY.md`). **Una sola dirección de arte**: la primera imagen marca el
  estilo y todas las demás se piden con `style_urls: [<esa imagen>]` para que el reel no se vea parchado.
- **La historia manda (primordial)**: antes de cualquier HTML va `STORY.md`. Lleva:
  - las 3 líneas: frase de apertura, frase de cierre y qué se lleva el espectador;
  - el guion por beat: tiempo, lo que se ve y la frase literal;
  - el reparto de voces.

  Se la enseñas a la persona y esperas su aprobación: sin ella no hay `/frames` ni render. Reglas de guion:
  - abre con una pregunta directa sobre la situación real del espectador; prohibido «Tu X ya hace Y. Ahora Z»;
  - cierre circular, donde la imagen de apertura vuelve transformada;
  - frases concretas que se entienden solas;
  - nunca cierres en contra de la marca;
  - el clímax va en el orden real del proceso;
  - CTA con verbo, URL y fecha (por defecto «Crea tu propio Agente de IA en ghosty.studio»).

  Un minuto cuenta una historia completa, no es un demo de efectos.
- **Narración, pieza central**:
  - Español: `em_santa` (Kokoro) en `es-419`, nunca `es`, que sale castellana; con el léxico de la casa y speed 1.0.
  - Inglés: voces Kokoro en inglés.
  - En una caja de Ghosty la voz se pide al servicio `kokoro-svc` del mesh (SDK `voice()`); no se instala Kokoro en la caja.
  - La voz entra a la mezcla como `mix.voice`. El karaoke sale de transcribir la mezcla final.
- **Personajes**:
  - **Nunca la misma voz en dos personajes**: en `STORY.md` va el reparto personaje → voz → preset, y `verify` lo comprueba.
  - Para diferenciarlos hay presets de tono y distorsión: pitch, formantes, velocidad, EQ, distorsión o bitcrush suave y reverb corta, con nombre (p. ej. «duende»).
  - Los personajes que hablan llevan **visemas** sincronizados con los tiempos de la mezcla final.
  - **Ghosty no tiene boca**: habla con el cuerpo, con su rig.
- **Ghosty siempre vivo**:
  - Usa su rig oficial, con 2–3 acciones por escena, y nunca se queda quieto más de 1.2 s (`verify` mide la diferencia de píxeles en su zona).
  - Su colocación se calcula para que no tape al protagonista, caras, pantallas ni texto.
- **Paleta exacta de la marca**:
  - FixterGeek: fondo `#0E1317`, nunca uno aproximado.
  - EasyBits: `#0b0b0f`, `#7c3aed`, `#fbbf24`.
  - No se cruzan.
- **Lectura**: cada escena se queda completa y quieta al menos 2.5 s antes de la cortinilla, que dura 0.6–0.9 s.
- **Recetas de animación** (motion-anything, motion-lab: ~1,000 archivos) NO van en el bundle de skills (se
  re-siembran en cada conversación y no alcanzan a copiarse). Viven una vez por caja en
  `/data/plugins/video-motion/skills/`; si no están, instálalas con `bash $SK/tools/recetas.sh`. Antes de escribir
  un efecto a mano, busca ahí (`README`/`SKILL.md` de cada receta); sólo CSS/WAAPI/GSAP pausado es seek-safe.
- **Disco**: la raíz tiene ~1 GB libre. Proyectos, temporales y cachés van en `/data` (`TMPDIR=/data/tmp`;
  Kokoro con `KOKORO_VENV=/data/venvs/kokoro KOKORO_CACHE=/data/cache/tts`).

## Fase 0 · Historia (obligatoria, antes de cualquier HTML)

La historia es el producto; los efectos la sirven. **Nada de HTML, voz, /frames ni render antes de que la persona
apruebe `STORY.md`** (`caja.mjs` lo rechaza y `verify.sh` compara la voz del MP4 con sus frases literales).
1. **Flyer primero** si hay marca o evento: una pieza fija que decide paleta, objetos y tono; el video lo reusa.
2. `STORY.md` (plantilla en `$SK/templates/STORY.md`):
   - **3 líneas:** frase con la que abre · frase con la que cierra · qué se lleva el espectador sobre la marca.
   - **Guion por beat** en tabla: tiempo · lo que se ve (objeto concreto) · frase literal (voz y subtítulo).
3. Reglas de guion:
   - abre con una **pregunta directa al espectador sobre su situación real**; prohibido «Tu X ya hace Y. Ahora Z»
     y «¿Y si tu X…?»;
   - **cierre circular**: la imagen de apertura vuelve transformada;
   - frases **concretas** que se entienden solas, sin pronombres que apunten a otra frase;
   - **clímax en el orden real** del proceso (p. ej. pago → «cerró una venta»);
   - nunca cerrar contra la marca;
   - CTA con verbo, URL y fecha si aplica; por defecto «Crea tu propio Agente de IA en ghosty.studio».
4. **Diálogo dictado o texto literal** («que diga exactamente…», un anuncio con su copy): la voz se respeta
   palabra por palabra, pero **no es permiso para saltarse la estructura**. Igual propones, alrededor de su texto:
   - una **pregunta de gancho** al espectador antes de su diálogo (o pide permiso para abrir con ella);
   - un **cierre circular** (la imagen de apertura vuelve transformada);
   - una **tarjeta final con marca y CTA dicho y escrito**: verbo + WhatsApp o URL (y logo si lo hay).
   Sin esos datos (nombre de la marca, logo, WhatsApp o URL) **no renderizas**: pregunta concretamente
   «¿Cuál es tu WhatsApp o tu página para el cierre? ¿Tienes logo?». Un «sí» a «¿pongo marca?» significa
   pedir esos datos, nunca «cierre sin marca». **Nunca «sin marca» por default**: sólo si la persona lo pide
   con esas palabras, y queda escrito en `STORY.md`.
   Si piden algo de 10–15 s, dilo como **excepción explícita aprobada** («queda de 12 s en vez de 55–65 s, ¿va?»)
   y anótala en `STORY.md`; nunca como default. Aun corto: nada de cola sin voz > 1.5 s, karaoke de color y CTA.
5. Enseña `STORY.md` y **espera el sí**. Con el sí, agrega arriba la línea
   `Aprobado por la persona: <fecha> «<lo que respondió, literal>»`. Sin esa línea no se pasa de aquí.

## Voces: narración, reparto y presets

- **Narración** (STORY.md aprobado): `node $SK/tools/caja.mjs voz` sintetiza cada frase literal del guion por beat
  con `kokoro-svc` (em_santa, `es-419`, léxico de la casa, speed 1.0) y la pone en el segundo de su beat en una sola
  pista `voice/voz.wav` (+ `voice/voz.json` con tiempos). Avisa si una frase no cabe en su beat: se recorta texto.
  Va a la mezcla con `render … --voice voice/voz.wav@0`. En código: `voice(text, {voice, lang, out})` de
  `/opt/gs-sdk/voice.mjs`. Voz por beat: columna «Voz» en la tabla (`am_michael en-us` para un beat en inglés).
- **Voces Kokoro**: español `em_santa` (casa), `em_alex`, `ef_dora`; inglés `af_heart`, `af_bella`, `am_michael`,
  `am_adam` (en-us) y `bf_emma`, `bm_george` (en-gb).
- **Reparto en STORY.md** (tabla `Personaje | Voz | Preset | Nota`): nunca la misma voz+preset en dos personajes;
  `verify.sh` lo comprueba. Ghosty no tiene voz ni boca: habla con el rig.
- **Velocidad de la voz**: em_santa a speed 1.0 da ≈3.2 palabras/s; para el ritmo de un explicador viral
  (≈3.5/s) usa **1.15**: medido el 11-dic-2026, Parakeet la transcribe completa. Más de 1.3 ya se atropella.
- **Presets** (`bash $SK/tools/voice-preset.sh <preset> in.wav out.wav`, antes de mezclar):

| Preset | Qué hace | Para |
|---|---|---|
| `natural` | nada | narrador |
| `duende` | +6 semitonos (tono y formantes), highpass 160 Hz | duendes, ayudantes chiquitos |
| `ardilla` | +9 semitonos | caricatura, animalito |
| `gigante` | −5 semitonos, más grave y lento | gigante, jefe, monstruo amable |
| `abuelo` | 8 % más lento con vibrato suave | abuelo, sabio |
| `radio` | banda 300–3400 Hz + bitcrush leve | locutor, anuncio viejo |
| `telefono` | banda 450–3000 Hz + bitcrush | llamada, nota de voz del cliente |
| `robot` | bitcrush 8 bits + eco metálico de 6 ms | bot, máquina |
| `cueva` | reverb corta (eco 70/140 ms) | lugar grande, recuerdo |
| `rapido` | 12 % más rápido | personaje nervioso |

  En una caja de Ghosty no hay ffmpeg: los presets todavía no corren ahí (pendiente en la mezcla de video-svc);
  mientras, usa voces distintas por personaje.
- **Visemas**: un personaje que habla mueve la boca con los tiempos por palabra de la mezcla final
  (`npx hyperframes transcribe … --engine parakeet --json`). El karaoke sale de esa misma transcripción.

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

Edita `index.html`: una `.scene` por escena con la ilustración animada de un **objeto concreto** (SVG, o PNG
generado con MAI Flash cuando el objeto lo pide: ver «Imágenes generadas» arriba)
(nunca una tarjeta de puro texto), animada en sus `T.<cue>`. Con otro estilo, sigue su ficha en
`$SK/templates/estilos/ESTILOS.md`. Con `Estilo: casa`: estilo plano: rellenos sólidos, esquinas
redondeadas, borde fino, sombra suave. Prohibido: gradientes, grano, glow de base (sólo como acento, sin abusar), fondo negro plano, contorno grueso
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
