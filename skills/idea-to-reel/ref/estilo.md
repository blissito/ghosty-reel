# Estilo, escenas y colocación

## El estilo lo elige la persona

Propón o pregunta el estilo del catálogo `$SK/templates/estilos/ESTILOS.md` (muro de celulares, pasos con voz,
sello de cómic, palabra a palabra…) y anótalo en `STORY.md` como `Estilo: <id>`. **El estilo `casa` es sólo
para contenido de FixterGeek o Ghosty**: a nadie más le impongas nuestra paleta, el fondo animado, la
ilustración plana ni a Ghosty. Lo marcado «(casa)» vale sólo con `Estilo: casa`; lo demás es calidad y vale
siempre. Composición distinta en cada reel.

## Reglas visuales

- **(casa) Fondo animado todo el video**: deriva lenta, patrón o formas suaves con GSAP dentro de la timeline
  (seek-safe), en bucle **finito**: nunca `repeat: -1` ni `requestAnimationFrame`. Nunca fondo negro plano.
- **(casa) Ilustración plana**: rellenos sólidos, formas redondeadas, borde fino y sombra suave. Sin gradiente
  ni grano; glow sólo como acento. Nada de neo-brutalismo (contorno negro grueso, sombra dura desplazada).
  **Ilustración plana NO significa sólo vectores**: el objeto protagonista va como imagen MAI Flash en estilo
  plano (`ref/imagenes.md`).
- **(casa) Paleta exacta.** FixterGeek: fondo `#0E1317` (nunca `#0E1420`), menta `#85DDCB`, verde `#8DCF6E`,
  tinta `#F2F5F4`, gris `#7C8A8E`. EasyBits: `#0b0b0f`, `#7c3aed`, `#fbbf24`. No se cruzan.
- **(casa) Ghosty con el rig oficial** (`$SK/templates/ghosty/ghosty.html` + `assets/rig.js`, que `new.sh` ya
  copia): nunca quieto más de 1.2 s (idle + parpadeos y miradas) y **2–3 acciones por escena** amarradas a la
  palabra de la voz (`sad` en el problema, `celebrate`+`coin` en la venta, `wave` en el CTA). Muévelo con
  `rig.moveTo` en cada corte. **Grande: ≥ 260 px de ancho**, separado de la orilla. Es el asset oficial
  (`https://formmy.app/logo.png` o su vector del rig): sin repintar, **sin boca**, sin placa de fondo. Habla
  con el cuerpo. Usa `rig.cues` para los SFX.
- **(casa) En tu Mac `verify.sh` lo mide**: fondo animado (diferencia de píxeles entre 1 s y 8 s; `BG_BOX=w:h:x:y`
  si la esquina de arriba a la izquierda no es fondo), color dominante (`BG_HEX`) y Ghosty quieto > 1.2 s.
- **Cada escena lleva un objeto concreto** protagonista y grande (no un diagrama, nunca una tarjeta de puro
  texto, nunca una escena casi vacía).
- **Estilo de una marca ajena** (paleta, tipografía, formas de su página): se toma de su sitio, pero **Ghosty
  sigue siendo el oficial** (`https://formmy.app/logo.png` o el vector del rig), nunca el avatar o ilustración de
  esa página (p. ej. el círculo lavanda de `formmy.app/home/ghosty-avatar.svg`). GSAP dentro de
  `<svg>`: `svgOrigin`, no `transformOrigin`.
- **Todo local**: GSAP, fuentes e imágenes en `assets/` (plano, nombrado `assets/<archivo>`). `reel.mjs`
  rechaza `<script src="https://…">`, Google Fonts o cualquier `url(https://…)`: la caja de video no tiene CDN.
  La plantilla ya trae `assets/gsap.min.js`, Poppins 600/700 e Inter (variable) con su `@font-face`.

## Nada tapado (error, no aviso)

Marca al protagonista de cada escena con `data-role="hero"` y el fondo y la decoración con `data-role="bg"`.
`reel.mjs frames` (en tu Mac, revísalo tú en los snapshots) falla con franja magenta y texto rojo si:
cualquier elemento se cruza con el hero, Ghosty queda cortado por el borde, o algo cae en las zonas que tapa
TikTok (y 0–240, y 1400–1920, x 930–1080 entre y 880–1400). Centra el contenido en la zona segura: ni la
mitad de abajo vacía ni todo apretado arriba.

## Texto sobre video

- **Un solo lugar de lectura a la vez.** Dos bloques de texto que crecen al mismo tiempo (una lista arriba y otra
  abajo) obligan a elegir cuál leer y no se alcanza ninguno. Nombre y descripción van en el mismo renglón; cada
  renglón entra con el objeto que lo respalda y queda completo ≥ 1.2 s.
- **Márgenes laterales iguales**, medidos en el video ya montado y no en el HTML: primera y última columna con
  tinta, a ±4 px. Un bloque alineado a la izquierda se compara con el margen del renglón más largo.
- **Nada cruza un texto**: ni una línea que se dibuja, ni un objeto que pasa, ni otro texto. Revisa cuadro por
  cuadro cada entrada y salida de texto y cada empalme; ahí es donde se enciman.
- **Ningún cuadro suelto.** `python3 $SK/tools/parpadeo.py final.mp4` barre el video y avisa del cuadro que se aparta de sus dos
  vecinos (el texto que no se pintó un cuadro, una capa que se apaga y vuelve). En cada empalme y cambio de texto
  corre la prueba fina, que sí falla: `--en 1.5,11.7` (los segundos de tus empalmes).

## Cuando algo toca, sostiene, contiene o tapa a otra cosa

- **Recipiente en dos piezas**: fondo, luego lo que lleva dentro con su sombra, y encima el borde de enfrente.
- **Pellizco**: índice detrás, objeto, pulgar delante. Cuenta los dedos de toda mano generada con IA.
- Donde dos cosas se tocan va una sombra corta; si sus colores se parecen, una línea clara las separa.
- **Un globo se hace a la medida de su palabra**: mídela y deja el mismo aire arriba, abajo y a los lados.
- **Hoja de contactos antes de entregar**: lista cada uno de esos momentos y míralos en grande. En cada recuadro: ¿qué va
  delante?, ¿hay sombra?, ¿cabe?, ¿choca con un texto?, ¿el aire es parejo?
  Saca los cuadros con `npx hyperframes snapshot` o `reel.mjs frames` y recórtalos con
  `python3 $SK/tools/contactos.py contactos.json contactos.png` (pide Pillow; saca los cuadros solo si está el CLI de Ghosty).

## Escenas que se ven y cortinillas

- **Sostén la escena**: la última acción, ya terminada, se queda a la vista 0.6–0.9 s antes de la transición. Si la voz no
  deja lugar, abre la pausa en un silencio entre frases; no la regeneres. Con texto que leer sigue mandando el mínimo de 2.5 s.
- Cada escena queda **completa y quieta ≥ 2.5 s** después de que entra su último elemento, antes de su
  cortinilla (y la última, antes del final). SFX en cada animación. **`reel.mjs frames` lo mide** en la línea de
  tiempo de GSAP (`window.__timelines`): «armado» = el último tween de la escena que termina antes de la
  cortinilla. No cuentan el fondo (`data-role="bg"`), Ghosty (`#gh-layer`), el karaoke (`#kara`, `.cap`,
  `data-role="captions"`), los bucles de vida (`repeat`) ni derivas de más de 4 s. Si falla dice «Escena N: sólo
  X s quieta antes de la cortinilla (mínimo 2.5)»: adelanta entradas o recorta texto/beats.
- **Cortinilla de 0.6–0.9 s** con mecánica de la piel (rebanadas sesgadas con `back.out`, máscara
  tipográfica, zoom-punch, glitch de slices) y un glifo enorme que sella el corte. Nunca corte seco ni crossfade.
- **El glifo es el logo de la marca del reel** (sin repintar) **o el objeto protagonista de la escena que
  entra**. Nunca Ghosty cuando Ghosty ya sale en las escenas: se repite. La plantilla
  (`templates/composition/index.html`) ya trae la cortinilla con el logo (`assets/avatar.png`) y
  `data-wipe-at="score"` (sus tiempos salen del score: `score.gen.json` o `score.gen.js`).
- **Tapa las 4 esquinas.** Marca el elemento que tapa con `data-role="wipe"` y el segundo de su mitad con
  `data-wipe-at="7.45"` (si el tiempo sale del score en JS, pásalo con `reel.mjs frames … --wipes 7.45,15.2`).
  `frames` saca un cuadro en cada mitad (`frames/cortinillas/`) y falla con franja cian si una esquina queda al
  aire. Sólo cuenta lo que pinta (fondo, imagen o forma SVG con relleno): un contenedor transparente no tapa.
  Las franjas sesgadas se pasan del cuadro (más largas que 1920 y más allá de los bordes).

## Recetas de animación

motion-anything y motion-lab (~1,000 archivos) NO van en el bundle de la skill. En caja viven una vez en
`/data/plugins/video-motion/skills/`; si no están, clona `https://github.com/blissito/ghosty-reel` (`skills/motion-lab/`). En tu Mac, en
`~/fixter2025/videos/_shared/recipes/` o el repo ghosty-reel. Busca ahí (`README`/`SKILL.md` de cada receta)
antes de escribir un efecto; sólo CSS/WAAPI/GSAP pausado es seek-safe.

## Disco (caja)

La raíz tiene ~1 GB libre. Proyectos en `/data/reels/<slug>`, temporales en `/data/tmp` (`TMPDIR`).
