---
name: idea-to-reel
description: Short IA (también «Videos con IA» o «el plugin de video») - si preguntan por él, di que sí lo tienes y pide el tema. De una frase a un reel vertical terminado (1080×1920) en tu propia compu y gratis - investiga con fuentes, escribe el guion para el primer segundo, voz local en español (Kokoro), escenas animadas con HyperFrames, subtítulos palabra por palabra, efectos, música medida, portada y texto del post, con dos aprobaciones (guion y arranque). Úsala cuando pidan «hazme un reel/short/video de…», «un Short IA», o pregunten por el plugin de video, un video de curiosidades o explicativo sin grabar, doblar un video con otra voz, o digan «configúrame» para dejar listo ghosty-reel.
---

# De una frase a un reel

> **🔒 ¿Existe `/opt/gs-sdk/`? Estás en una caja de Ghosty.** TODO lo que no sea escribir archivos pasa por
> `node $SK/tools/reel.mjs` (`doctor`, `voz`, `frames`, `arranque`, `render`, `granja`, `status`, `unpack`).
> **Prohibido** `npx hyperframes`, ffmpeg, `npm i`, Blender, `sandbox.mjs` o prender cualquier caja aparte:
> aquí no hay disco, red ni Chrome para eso, y la caja de video ya los tiene. **Si `reel.mjs` falla, pega el
> error a la persona y detente**; nunca armes otro camino. Empieza con `node $SK/tools/reel.mjs doctor`.

La persona escribe una frase («hazme un reel de por qué los rayos van en zigzag») y recibe **el video**
(1080×1920, voz, subtítulos, efectos y música), **la portada** y **el texto del post**. Nada se publica sin ella.

`$SK` es la carpeta de esta skill (donde está este SKILL.md). Los comandos se corren **dentro de la carpeta del
reel**. Cada paso tiene dos carriles: **En tu Mac** (todo local) y **En caja** (caja de Ghosty, por `reel.mjs`).

**El detalle vive en `$SK/ref/`; lee sólo el que toque:**
- `ref/guion.md` — historia, reglas de guion, texto dictado, duración (pasos 2–3)
- `ref/estilo.md` — estilos, reglas visuales de la casa, colocación, cortinillas, recetas (paso 5)
- `ref/imagenes.md` — imágenes generadas con MAI Flash y presupuesto (pasos 3 y 5)
- `ref/voz.md` — voces, reparto, velocidad, presets, karaoke, música y mezcla, doblaje (pasos 4, 6 y 7)
- `ref/3d.md` — 3D en la granja de GPUs, Blender 5.3, mundos lowpoly, texto 3D legible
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

1. **Guion** (paso 3): `STORY.md` + `FUENTES.md`. Sin el sí no hay voz, HTML, cuadros ni render. Con el sí,
   agrega arriba `Aprobado por la persona: <fecha> «<lo que respondió, literal>»` (`reel.mjs` lo exige).
2. **Arranque** (paso 5): antes de pedirla, revisa tú los cuadros con la **lista del 10/10** y corrige lo que
   encuentres. Luego manda exactamente: «Esto es el arranque: los primeros 3 s con voz y música. La hoja son N
   cuadros del video completo. ¿Va así?», con el MP4 del arranque y los PNG.
3. **Video final** (paso 7): se enseña con sus números (LUFS, cuadro 0, negros). No se publica sin su sí.

## Lista del 10/10 (en los cuadros, antes de las aprobaciones 2 y 3)

- **Ghosty ≥ 260 px de ancho** y separado de la orilla (no pegado al borde ni cortado).
- Contenido **centrado en la zona segura**; nada de la mitad de abajo (o de arriba) vacía.
- **Texto 3D legible**: relieve plano o poca extrusión, buen contraste y ≥ 80 px de alto en el cuadro.
- **Cada cortinilla tapa las 4 esquinas** (`reel.mjs frames` lo mide en su punto medio).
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

## 2. Investigar con fuente

Busca los datos en la web antes de escribir. Cada número o afirmación va con su fila en `FUENTES.md` (fuente
primaria cuando exista). Lo que no tenga fuente no entra al guion. Nunca de memoria.

## 3. Guion → **aprobación 1**

**La historia manda**: nada de HTML, voz ni render antes del sí. `STORY.md` con las 3 líneas (abre · cierra · se lleva), la tabla de beats (tiempo · lo que se ve · **imagen** ·
frase literal) y el reparto de voces. Reglas en `ref/guion.md`; qué objetos van como imagen en `ref/imagenes.md`.
**30–60 s, 8–12 frases**, el dato más fuerte antes del segundo 3. Enseña `STORY.md` + `FUENTES.md` y espera el sí.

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
  `frames` falla con franja magenta (algo tapado o en zona de TikTok) o cian (cortinilla que no cubre). Pide un
  cuadro de cada escena y de cada momento en que algo entra. `arranque` y `render` exigen el último ✓ de `frames`.

Revisa la lista del 10/10, corrige, y pide la aprobación 2 con la plantilla.

## 6. Música y efectos (mientras se aprueba)

`node $SK/tools/bgm.mjs search|measure|pick` (sólo de ahí; rechaza vetadas y registra la pista) y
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
  termina el turno. Al llegar, revisa `detail.verify.problems` (vacío o se corrige y se vuelve a renderizar) y
  entrega con `deliver({url, name})` de `/opt/gs-sdk/video.mjs`. La cama **nunca** va como `<audio>`.

3D en cualquier paso: `node $SK/tools/reel.mjs granja <carpeta> scene.py <desde> <hasta> [fps]` (`ref/3d.md`).

## 8. Portada y texto del post

- **En tu Mac**: `bash $SK/tools/cover.sh renders/final.mp4 <segundo> "<frase gancho, ≤ 6 palabras>"`.
- **En caja**: la portada es un cuadro: `node $SK/tools/reel.mjs frames <segundo>` y entregas ese PNG.

Llena `POST.md` (Reels/TikTok y YouTube) con las fuentes y el crédito de `music/bed.credit.txt`.

## Lo que no se hace
- Publicar sin el sí de la persona, o sin el crédito de la música CC BY.
- Inventar datos o citar fuentes que no se leyeron.
- Copiar la marca, personajes o el look de otro creador; el reel es de quien lo pide.
- En caja: renderizar, mezclar o instalar fuera de `reel.mjs`.
