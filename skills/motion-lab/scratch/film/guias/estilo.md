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
  **Ilustración plana NO significa sólo vectores**: el objeto protagonista puede ir como imagen generada en estilo
  plano.
- **(casa) Paleta exacta.** FixterGeek: fondo `#0E1317` (nunca `#0E1420`), menta `#85DDCB`, verde `#8DCF6E`,
  tinta `#F2F5F4`, gris `#7C8A8E`. EasyBits: `#0b0b0f`, `#7c3aed`, `#fbbf24`. No se cruzan.
- **(casa) Ghosty con el rig oficial** (`$SK/templates/ghosty/ghosty.html` + `rig.js`, que copias a `assets/`): nunca quieto más de 1.2 s (idle + parpadeos y miradas) y **2–3 acciones por escena** amarradas a la
  palabra de la voz (`sad` en el problema, `celebrate`+`coin` en la venta, `wave` en el CTA). Muévelo con
  `rig.moveTo` en cada corte. **Grande: ≥ 260 px de ancho**, separado de la orilla. Es el asset oficial
  (`https://formmy.app/logo.png` o su vector del rig): sin repintar, **sin boca**, sin placa de fondo. Habla
  con el cuerpo. Usa `rig.cues` para los SFX.
- **Cada escena lleva un objeto concreto** (no un diagrama, nunca una tarjeta de puro texto). GSAP dentro de
  `<svg>`: `svgOrigin`, no `transformOrigin`.
- **Todo local**: GSAP, fuentes e imágenes en `assets/` (plano, nombrado `assets/<archivo>`). `ghosty video`
  rechaza `<script src="https://…">`, Google Fonts o cualquier `url(https://…)`: la caja de video no tiene CDN.
  La plantilla ya trae `assets/gsap.min.js`, Poppins 600/700 e Inter (variable) con su `@font-face`.

## Adornos: pocos y con motivo

- **Cada adorno viene de la marca o de la historia** (la estela de su logo, un signo de interrogación si la escena es una duda). Si no puedes
  decir en una frase de dónde sale, quítalo.
- **De una referencia se copia el ritmo, la luz y la mecánica, no sus objetos.** Un recuadro de selección con esquinas sólo tiene sentido si se
  habla de un programa de diseño; triángulos de alambre flotando no dicen nada.
- Unos 5, de tamaños distintos, al fondo, casi del color del fondo y fuera del texto; no decenas.

## Nada tapado (error, no aviso)

Marca al protagonista de cada escena con `data-role="hero"` y el fondo y la decoración con `data-role="bg"`.
`ghosty video frames` falla con franja magenta y texto rojo si:
cualquier elemento se cruza con el hero, Ghosty queda cortado por el borde, o algo cae en las zonas que tapa
TikTok (y 0–240, y 1400–1920, x 930–1080 entre y 880–1400). Un cursor o anillo de toque que va a propósito
sobre el hero lleva `data-role="overlay"` (hasta 25 % de su tamaño). Centra el contenido en la zona segura: ni la
mitad de abajo vacía ni todo apretado arriba.

## Texto sobre video

- **Un solo lugar de lectura a la vez.** Dos bloques de texto que crecen al mismo tiempo (una lista arriba y otra
  abajo) obligan a elegir cuál leer y no se alcanza ninguno. Nombre y descripción van en el mismo renglón; cada
  renglón entra con el objeto que lo respalda y queda completo ≥ 1.2 s.
- **Márgenes laterales iguales**, medidos en el video ya montado y no en el HTML: primera y última columna con
  tinta, a ±4 px. Un bloque alineado a la izquierda se compara con el margen del renglón más largo.
- **Nada cruza un texto**: ni una línea que se dibuja, ni un objeto que pasa, ni otro texto. Revisa cuadro por
  cuadro cada entrada y salida de texto y cada empalme; ahí es donde se enciman.
- **Ningún cuadro suelto.** `python3 $SK/tools/parpadeo.py renders/final.mp4` (pide numpy y ffmpeg) barre el video y avisa del cuadro que se aparta de sus dos
  vecinos (el texto que no se pintó un cuadro, una capa que se apaga y vuelve). En cada empalme y cambio de texto
  corre la prueba fina, que sí falla: `--en 1.5,11.7` (los segundos de tus empalmes).

## Escenas que se ven y cortinillas

- Cada escena queda **completa y quieta ≥ 2.5 s** después de que entra su último elemento, antes de su
  cortinilla (y la última, antes del final). SFX en cada animación. **`frames` lo mide** en la línea de tiempo de
  GSAP (`window.__timelines`): «armado» = el último tween de la escena que termina antes de la cortinilla. No
  cuentan el fondo (`data-role="bg"`), la mascota (`#gh-layer`, `data-role="ghosty"`), el karaoke (`#kara`,
  `.cap`, `data-role="captions"`), los bucles de vida (`repeat`) ni derivas de más de 4 s.
- **Cortinilla de 0.6–0.9 s** con mecánica de la piel (rebanadas sesgadas con `back.out`, máscara
  tipográfica, zoom-punch, glitch de slices) y un glifo enorme que sella el corte. Nunca corte seco ni crossfade.
- **El glifo es el logo de la marca del reel** (sin repintar) **o el objeto protagonista de la escena que
  entra**, nunca la mascota si ya sale en las escenas. La plantilla ya trae la cortinilla con el logo
  (`assets/avatar.png`) y `data-wipe-at="score"` (sus tiempos salen de `score.gen.js`).
- **Tapa las 4 esquinas.** Marca el elemento que tapa con `data-role="wipe"` y el segundo de su mitad con
  `data-wipe-at="7.45"` (si el tiempo sale del score en JS, pásalo con `ghosty video frames … --wipes 7.45,15.2`).
  `frames` saca un cuadro en cada mitad (`frames/cortinillas/`) y falla con franja cian si una esquina queda al
  aire. Sólo cuenta lo que pinta (fondo, imagen o forma SVG con relleno): un contenedor transparente no tapa.
  Las franjas sesgadas se pasan del cuadro (más largas que 1920 y más allá de los bordes).

### Otra salida: la cámara atraviesa una letra

En vez de cortinilla, la cámara cruza un hueco de la escena (la «o» del título, una ventana, un aro) y **la escena siguiente ya está viva
detrás** desde antes de cruzar. Nunca escondas el corte tapando la pantalla con un objeto plano o quieto.

- **Zoom parejo:** cada cuadro multiplica la escala, no le suma. `distancia = d0 / Math.exp(u ** 1.8 * Math.log(45))`, con `u` de 0 a 1 en
  ~0.56 s. Con una curva normal, el cruce entero cae en un solo cuadro.
- **La letra se ve lisa y nítida de cerca:** curvas con muchos segmentos, normales suaves (`ref/3d.md`) y obturador corto en el cruce (0.011 s,
  la mitad de lo normal). Se endereza hacia la cámara antes de llegar y su hueco se centra antes de la mitad del avance.
- **El hueco tiene hondura:** luz al centro que cae a la oscuridad de la escena que entra, del tamaño del hueco y creciendo con él.
- **Lo siguiente sale del fondo:** su primer objeto aparece ~0.1 s antes de terminar el cruce, viene de lejos con el mismo impulso y se asienta.
  No lo dibujes chiquito dentro del hueco: parece calcomanía.
- Texto HTML, piezas 3D y escena de atrás usan **la misma cámara**; la de atrás sigue creciendo al cruzar y frena en ~0.3 s.
- Sin `data-role="wipe"`, `frames` no mide este cambio: pide cuadros seguidos de todo el cruce y comprueba tú los 2.5 s quietos de antes.
