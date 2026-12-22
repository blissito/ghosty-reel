---
name: idea-to-reel
description: Short IA (también «Videos con IA» o «el plugin de video») - si preguntan por él, di que sí lo tienes y pide el tema. De una frase a un reel vertical terminado (1080×1920) en tu propia compu y gratis - investiga con fuentes, escribe el guion para el primer segundo, voz local en español (Kokoro), escenas animadas con HyperFrames, subtítulos palabra por palabra, efectos, música medida, portada y texto del post, con dos aprobaciones (guion y arranque). Úsala cuando pidan «hazme un reel/short/video de…», «un Short IA», o pregunten por el plugin de video, un video de curiosidades o explicativo sin grabar, una gráfica que corre en el tiempo (ventas o usuarios de una marca por año, ranking histórico, PIB, tipo de cambio), doblar un video con otra voz, o digan «configúrame» para dejar listo ghosty-reel.
---

# De una frase a un reel

> **🔒 ¿Existe `/opt/gs-sdk/`? Estás en una caja de Ghosty.** TODO lo que no sea escribir archivos pasa por
> `node $SK/tools/reel.mjs` (`doctor`, `voz`, `frames`, `arranque`, `render`, `granja`, `status`, `unpack`).
> **Prohibido** `npx hyperframes`, ffmpeg, `npm i`, Blender, `sandbox.mjs` o prender cualquier caja aparte:
> aquí no hay disco, red ni Chrome para eso, y la caja de video ya los tiene. **Si `reel.mjs` falla, pega el
> error a la persona y detente**; nunca armes otro camino. Empieza con `node $SK/tools/reel.mjs doctor`.

La persona escribe una frase («hazme un reel de por qué los rayos van en zigzag») y recibe **el video**
(1080×1920, voz, subtítulos, efectos y música), **la portada** y **el texto del post**. Nada se publica sin ella.

> **⏱ Tiempo de lectura (la regla que más se rompe):** cada escena queda **completa y quieta ≥ 2.5 s** después
> de que entra su último elemento, antes de su cortinilla (y la última, antes del final). La cortinilla dura
> 0.6–0.9 s. Si el guion no cabe, se recortan texto o beats, **nunca** el tiempo de lectura. Por eso: máximo
> **6 beats en 30 s** (8 en 45, 10 en 60). `reel.mjs frames` lo mide en la línea de tiempo y sin ✓ no hay
> arranque ni render («Escena N: sólo X s quieta antes de la cortinilla (mínimo 2.5)»).

`$SK` es la carpeta de esta skill (donde está este SKILL.md). Los comandos se corren **dentro de la carpeta del
reel**. Cada paso tiene dos carriles: **En tu Mac** (todo local) y **En caja** (caja de Ghosty, por `reel.mjs`).

**El detalle vive en `$SK/ref/`; lee sólo el que toque:**
- `ref/guion.md` — público, idea y sus pruebas, clonar un video, reglas de guion, texto dictado, duración (pasos 2–3)
- `ref/estilo.md` — estilos, reglas visuales de la casa, colocación, cortinillas, recetas (paso 5)
- `ref/imagenes.md` — imágenes generadas con MAI Flash y presupuesto (pasos 3 y 5)
- `ref/voz.md` — voces, reparto, velocidad, presets, karaoke, música y mezcla, doblaje (pasos 4, 6 y 7)
- `ref/3d.md` — 3D en la granja de GPUs, Blender 5.3, mundos lowpoly, texto 3D legible
- `ref/datos.md` — **carrera de datos** (line/bar chart race): cómo crecen ventas, usuarios, PIB o un ranking con los
  años. Plantilla `templates/datos/` + `tools/datos.mjs`. **Sólo con datos reales y fuente en pantalla**; sin datos
  verificables, díselo a la persona y no la armes
- Guías de HyperFrames (sólo en el plugin instalado): `ref/hyperframes/`, `ref/hyperframes-core/` (contrato de
  composición), `ref/hyperframes-animation/`, `ref/hyperframes-keyframes/`, `ref/hyperframes-creative/`,
  `ref/hyperframes-audio/`, `ref/hyperframes-registry/`, `ref/hyperframes-cli/`, `ref/motion-graphics/`,
  `ref/general-video/`. Si una guía dice «skill `hyperframes-core`» o `../hyperframes-core/…`, es `$SK/ref/hyperframes-core/…`.

**Antes de escribir un efecto a mano, busca la receta** (motion-lab y motion-anything; ver `ref/estilo.md`).

## Avisos a la persona (siempre)

- Al cerrar cada etapa, **un renglón** sin que te pregunten: «Voz lista», «3D enviado a la granja», «Cuadros
  listos», «Arranque renderizando», «Video final renderizando». `reel.mjs` te sugiere el texto.
- Si una etapa pasa de **5 min**, otro renglón con qué estás haciendo y cuánto falta.
- **Si eres un subagente (ghostyllo o fork):** el aviso va al principal y él lo reenvía tal cual. Cuando lances
  algo asíncrono (`arranque`, `render`, `granja`, `blender`), avisa y **termina tu turno**: Studio te despierta
  con la liga. Nunca esperes en un bucle ni con `sleep`.

## Las 3 aprobaciones

1. **Guion** (paso 3): primero la idea en 2–4 renglones (paso 2); con su sí, `STORY.md` + `FUENTES.md`. Sin el sí al
   guion no hay voz, HTML, cuadros ni render. Con el sí,
   agrega arriba `Aprobado por la persona: <fecha> «<lo que respondió, literal>»` (`reel.mjs` lo exige).
2. **Arranque** (paso 5): antes de pedirla, revisa tú los cuadros con la **lista del 10/10** y corrige lo que
   encuentres. Luego manda exactamente: «Esto es el arranque: los primeros 3 s con voz y música. La hoja son N
   cuadros del video completo. ¿Va así?», con el MP4 del arranque y los PNG.
3. **Video final** (paso 7): se enseña con sus números (LUFS, cuadro 0, negros) que da `reel.mjs verify`. No se
   publica sin su sí.

## Lista del 10/10 (en los cuadros, antes de las aprobaciones 2 y 3)

- **Ghosty ≥ 260 px de ancho** y separado de la orilla (no pegado al borde ni cortado).
- Contenido **centrado en la zona segura**; nada de la mitad de abajo (o de arriba) vacía.
- **Texto 3D legible**: relieve plano o poca extrusión, buen contraste y ≥ 80 px de alto en el cuadro.
- **Cada cortinilla tapa las 4 esquinas** (`reel.mjs frames` lo mide en su punto medio) y **cada escena queda
  quieta ≥ 2.5 s** antes de ella (también lo mide).
- **El glifo que sella la cortinilla** es el logo de la marca del reel o el objeto protagonista de la escena que
  entra; **nunca Ghosty** si Ghosty ya sale en las escenas.
- **Ninguna escena casi vacía**: cada una tiene su objeto concreto protagonista, grande.
- **Ghosty sin boca**: habla con gestos del rig; nunca prometas que «mueve la boca».
- Cuadro 0 completo (es la miniatura), cada escena con un objeto concreto, nada tapado ni en las zonas de TikTok.

## 0. Preparar

- **En tu Mac** («configúrame»): `bash $SK/tools/setup.sh` instala node, ffmpeg, uv, Kokoro (~340 MB) y
  parakeet; `--check` sólo revisa. Si dice «Listo», pide el primer reel.
- **En caja**: nada se instala. `node $SK/tools/reel.mjs doctor` revisa la caja y el proyecto; si falla por la
  caja, avisa y detente.

## 1. La frase → carpeta del reel

- **En tu Mac**: `bash $SK/tools/new.sh ~/reels/<slug>`
- **En caja**: `bash $SK/tools/new.sh /data/reels/<slug>`

Crea `STORY.md`, `FUENTES.md`, `POST.md`, `script.json` y la composición base (`index.html` con GSAP y
fuentes **locales** en `assets/`: nunca un CDN). Elige el estilo con la persona (`ref/estilo.md`).

## 2. Público, evidencia e idea → **el sí a la idea**

Antes de la tabla decide **para quién es, qué debe pensar o hacer al terminar y por qué le importa**. Busca en la web
qué está haciendo ya la gente (casos reales con liga) y saca la idea de ahí. Mándala en 2–4 renglones y espera el sí;
sus pruebas, y qué hacer si piden **clonar un video**, están en `ref/guion.md`.
Cada número o afirmación va con su fila en `FUENTES.md` (fuente primaria cuando exista). Lo que no tenga
fuente no entra al guion. Nunca de memoria.

## 3. Guion → **aprobación 1**

Con la idea aprobada: `STORY.md` con la idea, las 3 líneas (abre · cierra · se lleva), la tabla de beats (tiempo · lo que se ve · **imagen** ·
frase literal) y el reparto de voces. Reglas en `ref/guion.md`; qué objetos van como imagen en `ref/imagenes.md`.
**30–60 s**, **máximo 6 beats en 30 s (8 en 45, 10 en 60)**, cada beat con sus columnas «Armado hasta» y «Quieta
hasta» (≥ 2.5 s entre las dos), el dato más fuerte antes del segundo 3. Voz **`em_santa` es-419** siempre; otra
sólo si la persona la pide (queda escrito: `Voz pedida por la persona: …`). En la frase hablada las URLs se
escriben como se dicen («formmy punto app») o se evitan («en su propia dirección»); la URL completa va sólo en
pantalla. Las imágenes salen **sólo de `generate_image`** (MAI Flash): nunca bancos de stock. Enseña `STORY.md` +
`FUENTES.md` y espera el sí.

## 4. Voz y tiempos

- **En tu Mac**: pasa el guion a `script.json` y corre `voice.py script.json`, `timings.sh` y `score.py`
  (detalle en `ref/voz.md`). Escucha antes de seguir.
- **En caja**: `node $SK/tools/reel.mjs voz` → `voice/voz.wav` (cada frase en el segundo de su beat) y
  `voice/voz.json` con los tiempos. Si avisa que una frase no cabe, recorta texto.

Palabra mal leída → `lexicon.json` en la carpeta del reel; el texto no se cambia (es el subtítulo literal).

## 5. Escenas, cuadros y arranque → **aprobación 2**

Edita `index.html` (y `compositions/*.html`): una escena por beat con un **objeto concreto** animado, el
protagonista con `data-role="hero"`, el fondo con `data-role="bg"` y cada cortinilla con
`data-role="wipe" data-wipe-at="<segundo de su mitad>"` (`ref/estilo.md`). Assets en `assets/` **plano**.

- **En tu Mac**: `npx hyperframes check`, `npx hyperframes snapshot --at 0,<t1>,<t2>` y
  `npx hyperframes render --end 3 -o renders/arranque-mudo.mp4`; mézclalo con
  `VIDEO=renders/arranque-mudo.mp4 OUT=renders/arranque.mp4 bash $SK/tools/mix.sh`.
- **En caja**:
  ```sh
  node $SK/tools/reel.mjs frames 0,<t1>,<t2>,…   # PNG en frames/ + frames/cortinillas/ (síncrono) → míralos con Read
  node $SK/tools/reel.mjs arranque 3             # primeros 3 s con voz y música (ASÍNCRONO: avisa y termina el turno)
  ```
  `frames` falla con franja magenta (algo tapado o en zona de TikTok), cian (cortinilla que no cubre) o «tiempo
  de lectura» (escena quieta < 2.5 s antes de su cortinilla). Pide un cuadro de cada escena y de cada momento en
  que algo entra. `arranque` y `render` exigen el último ✓ de `frames`.

Revisa la lista del 10/10, corrige, y pide la aprobación 2 con la plantilla.

## 6. Música y efectos (mientras se aprueba)

Música, dos caminos: `ghosty video music . --style warm --hits 4.2,9.8` (original, a la medida y sin crédito; CLI ≥ 0.163) o
`node $SK/tools/bgm.mjs search|measure|pick` para una pista con licencia (rechaza vetadas y registra la pista). Efectos:
`node $SK/tools/sfx.mjs sfx pop whoosh …`. Cama calma, instrumental, un efecto por animación. Detalle y vetadas
en `ref/voz.md`. **En caja** `measure` no corre (sin ffmpeg): elige por tags y duración y di que no se midió BPM.

## 7. Render, mezcla y verificación → **aprobación 3**

- **En tu Mac**: `npx hyperframes render -o renders/mudo.mp4`, `bash $SK/tools/mix.sh` y
  `bash $SK/tools/verify.sh renders/final.mp4`. No entregues con una ✗.
- **En caja**:
  ```sh
  node $SK/tools/reel.mjs render "<qué es>" --sfx sfx/pop.wav@1.2 --sfx sfx/whoosh.wav@4.5
  ```
  Toma solos `voice/voz.wav` y `music/bed.mp3` (o `--voice`/`--bed` con `@segundo`). Es ASÍNCRONO: avisa y
  termina el turno. Al llegar la liga corre **`node $SK/tools/reel.mjs verify`**: da, medidos sobre el MP4 final,
  LUFS integrado, `start_time`, cuadro 0 y tramos negros (`blackdetect`), y sale con error si algo no pasa
  (se corrige y se vuelve a renderizar). Entrega con `deliver({url, name})` de `/opt/gs-sdk/video.mjs` y esos
  números («medido, no oído»). La cama **nunca** va como `<audio>`.

3D en cualquier paso: `node $SK/tools/reel.mjs granja <carpeta> scene.py <desde> <hasta> [fps]` (`ref/3d.md`).

**Antes de entregar, los tres:**
- **El cierre se queda quieto ≥ 3 s**: logo, llamado y liga completos y sin moverse. La música puede seguir.
- **Lista de datos en pantalla**: escribe a la persona cada nombre, fecha, número, precio, teléfono y liga que se ve
  o se oye, leídos del video ya renderizado (no del guion), y marca los que faltan por confirmar con el cliente.
- **Un cambio a la vez**: en cada corrección repite qué cambia y qué se queda igual; al terminar, compara los cuadros
  que no debían moverse contra la versión anterior.

## 8. Portada y texto del post

- **En tu Mac**: `bash $SK/tools/cover.sh renders/final.mp4 <segundo> "<frase gancho, ≤ 6 palabras>"`.
- **En caja**: la portada es un cuadro: `node $SK/tools/reel.mjs frames <segundo>` y entregas ese PNG.

Llena `POST.md` (Reels/TikTok y YouTube) con las fuentes y el crédito de `music/bed.credit.txt`.

## 9. Programar en sus redes (con su sí)

Se programa con **«Usa tu Chrome»**: las tools `browser_*` de ghosty-browser, en el Chrome de la persona con sus
sesiones. Nunca digas «no tengo forma de programar en tus redes».
- Abre el estudio de cada red (`browser_tabs` + `browser_navigate`), mira con `browser_read_page`/`browser_find`.
- Sube el video con **`browser_file_upload` y la liga https firmada** del MP4 (`url: "<liga>"`, o `paths: ["<liga>"]`)
  sobre el input de «Subir archivos» que lista `read_page`. **Nunca una ruta de la caja** (`/tmp/…`, `/data/…`):
  Chrome corre en la computadora de la persona y no la ve (YouTube marca «Archivo ilegible»).
- Si la tool rechaza la liga (p. ej. «paths debe traer rutas absolutas»), es la extensión vieja: dile a la persona
  el error exacto y que actualice la extensión Ghosty de Chrome; no inventes otro camino.
- Texto de `POST.md`, portada y fecha/hora que la persona eligió; al final, un renglón por red con lo programado.

## Lo que no se hace
- Publicar sin el sí de la persona, o sin el crédito de la música CC BY.
- Inventar datos o citar fuentes que no se leyeron.
- Copiar la marca, personajes o el look de otro creador; el reel es de quien lo pide.
- En caja: renderizar, mezclar o instalar fuera de `reel.mjs`.
- Fotos de bancos de stock (Unsplash, Pexels…): las imágenes salen de `generate_image`.
- Otra voz que no sea `em_santa` sin que la persona la pida.
